package controllers

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"mess-backend/config"
	"mess-backend/models"
	"mess-backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type PublicController struct {
	App *config.App
}

func NewPublicController(app *config.App) *PublicController {
	return &PublicController{App: app}
}

func (p *PublicController) HealthCheck(c *gin.Context) {
	sqlDB, err := p.App.DB.DB()
	status := "ok"
	code := http.StatusOK
	checks := gin.H{"database": "ok"}
	if err != nil || sqlDB.Ping() != nil {
		checks["database"] = "down"
		status = "degraded"
		code = http.StatusServiceUnavailable
	}
	ctx := c.Request.Context()
	if err := p.App.Redis.Ping(ctx).Err(); err != nil {
		checks["redis"] = "down"
		status = "degraded"
		code = http.StatusServiceUnavailable
	} else {
		checks["redis"] = "ok"
	}
	c.JSON(code, gin.H{"status": status, "checks": checks})
}

func (p *PublicController) GetMesses(c *gin.Context) {
	var admins []models.Admin
	if err := p.App.DB.Select("id, name, mess_name, logo_url, is_open").Find(&admins).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not load messes")
		return
	}
	c.JSON(http.StatusOK, admins)
}

func (p *PublicController) GetMess(c *gin.Context) {
	adminID, err := strconv.ParseUint(c.Param("admin_id"), 10, 64)
	if err != nil || adminID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "invalid admin id")
		return
	}
	var admin models.Admin
	if err := p.App.DB.Select("id, name, mess_name, logo_url, is_open").
		First(&admin, adminID).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	c.JSON(http.StatusOK, admin)
}

func (p *PublicController) GetDailyMenu(c *gin.Context) {
	adminID, err := strconv.ParseUint(c.Param("admin_id"), 10, 64)
	if err != nil || adminID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "invalid admin id")
		return
	}
	mealType := c.Query("meal_type")
	if err := utils.ValidateMealType(mealType); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	today := utils.StartOfLocalDay()
	var menus []models.DailyMenu
	if err := p.App.DB.Where(
		"admin_id = ? AND date = ? AND meal_type = ? AND is_active = true",
		adminID, today, mealType,
	).Preload("MenuItem", func(tx *gorm.DB) *gorm.DB {
		return tx.Where("is_available = ?", true)
	}).Find(&menus).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not load menu")
		return
	}
	c.JSON(http.StatusOK, menus)
}

func (p *PublicController) PlaceOrder(c *gin.Context) {
	userID := c.MustGet("user_id").(uint)
	var input struct {
		AdminID  uint   `json:"admin_id" binding:"required"`
		MealType string `json:"meal_type" binding:"required"`
		Notes    string `json:"notes"`
		Items    []struct {
			MenuItemID uint `json:"menu_item_id" binding:"required"`
			Quantity   int  `json:"quantity" binding:"required,min=1"`
		} `json:"items" binding:"required,min=1"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if err := utils.ValidateMealType(input.MealType); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	today := utils.StartOfLocalDay()
	order := models.Order{
		UserID: userID, AdminID: input.AdminID,
		MealType: input.MealType, Notes: input.Notes, Status: "placed",
	}
	var total float64
	err := p.App.DB.Transaction(func(tx *gorm.DB) error {
		var admin models.Admin
		if err := tx.First(&admin, input.AdminID).Error; err != nil {
			return fmt.Errorf("mess not found")
		}
		if !admin.IsOpen {
			return fmt.Errorf("mess closed")
		}
		for _, it := range input.Items {
			if it.MenuItemID == 0 {
				return fmt.Errorf("invalid item")
			}
			var dm models.DailyMenu
			if err := tx.Where(
				"admin_id = ? AND menu_item_id = ? AND date = ? AND meal_type = ? AND is_active = true",
				input.AdminID, it.MenuItemID, today, input.MealType,
			).Preload("MenuItem").First(&dm).Error; err != nil {
				return fmt.Errorf("item %d is not on today's %s menu", it.MenuItemID, input.MealType)
			}
			if !dm.MenuItem.IsAvailable {
				return fmt.Errorf("%s is not available", dm.MenuItem.Name)
			}
			total += dm.MenuItem.Price * float64(it.Quantity)
			order.Items = append(order.Items, models.OrderItem{
				MenuItemID: it.MenuItemID,
				Quantity:   it.Quantity,
				Price:      dm.MenuItem.Price,
			})
		}
		order.TotalAmt = total
		return tx.Create(&order).Error
	})
	if err != nil {
		message := err.Error()
		switch message {
		case "mess not found", "mess closed", "invalid item":
			utils.JSONError(c, http.StatusBadRequest, map[string]string{
				"mess not found": "mess not found",
				"mess closed":    "this mess is currently closed for orders",
				"invalid item":   "invalid menu item id",
			}[message])
			return
		default:
			if strings.HasPrefix(message, "item ") || strings.HasSuffix(message, "is not available") {
				utils.JSONError(c, http.StatusBadRequest, message)
				return
			}
		}
		utils.JSONError(c, http.StatusInternalServerError, "could not place order")
		return
	}
	if err := p.App.DB.Where("id = ?", order.ID).
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Preload("MenuItem")
		}).
		First(&order).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "order placed but could not load details")
		return
	}
	c.JSON(http.StatusCreated, order)
}

func (p *PublicController) GetUserOrders(c *gin.Context) {
	userID := c.MustGet("user_id").(uint)
	var orders []models.Order
	if err := p.App.DB.Where("user_id = ?", userID).
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Preload("MenuItem")
		}).
		Order("created_at desc").
		Find(&orders).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not load orders")
		return
	}
	c.JSON(http.StatusOK, orders)
}

func (p *PublicController) GetUserOrder(c *gin.Context) {
	userID := c.MustGet("user_id").(uint)
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		utils.JSONError(c, http.StatusBadRequest, "invalid order id")
		return
	}
	var order models.Order
	if err := p.App.DB.Where("id = ? AND user_id = ?", id, userID).
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Preload("MenuItem")
		}).
		First(&order).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	c.JSON(http.StatusOK, order)
}
