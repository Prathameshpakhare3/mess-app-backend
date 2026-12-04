package controllers

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"mess-backend/config"
	"mess-backend/models"
	"mess-backend/services"
	"mess-backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type AdminController struct {
	App *config.App
}

func NewAdminController(app *config.App) *AdminController {
	return &AdminController{App: app}
}

func parseUintParam(c *gin.Context, name string) (uint, bool) {
	id, err := strconv.ParseUint(c.Param(name), 10, 64)
	if err != nil || id == 0 {
		utils.JSONError(c, http.StatusBadRequest, "invalid id")
		return 0, false
	}
	return uint(id), true
}

func (a *AdminController) UpdateMessProfile(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	var input struct {
		MessName string `json:"mess_name"`
		LogoURL  string `json:"logo_url"`
		IsOpen   *bool  `json:"is_open"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	updates := map[string]interface{}{}
	if input.MessName != "" {
		messName := strings.TrimSpace(input.MessName)
		if messName == "" {
			utils.JSONError(c, http.StatusBadRequest, "mess_name cannot be empty")
			return
		}
		updates["mess_name"] = messName
	}
	if input.LogoURL != "" {
		updates["logo_url"] = input.LogoURL
	}
	if input.IsOpen != nil {
		updates["is_open"] = *input.IsOpen
	}
	if len(updates) == 0 {
		utils.JSONError(c, http.StatusBadRequest, "no fields to update")
		return
	}
	if err := a.App.DB.Model(&models.Admin{}).Where("id = ?", adminID).Updates(updates).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not update profile")
		return
	}
	var admin models.Admin
	if err := a.App.DB.First(&admin, adminID).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	c.JSON(http.StatusOK, admin)
}

func (a *AdminController) UploadLogo(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	fileHeader, err := c.FormFile("image")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "image file is required (form field: image)")
		return
	}
	file, err := fileHeader.Open()
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not read file")
		return
	}
	defer file.Close()
	url, err := services.UploadToCloudinary(c.Request.Context(), a.App.Cloud, file, fileHeader.Filename, "messmate/logos")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if err := a.App.DB.Model(&models.Admin{}).Where("id = ?", adminID).Update("logo_url", url).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not save logo URL")
		return
	}
	c.JSON(http.StatusOK, gin.H{"logo_url": url})
}

func (a *AdminController) UploadMenuItemImage(c *gin.Context) {
	fileHeader, err := c.FormFile("image")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "image file is required (form field: image)")
		return
	}
	file, err := fileHeader.Open()
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not read file")
		return
	}
	defer file.Close()
	url, err := services.UploadToCloudinary(c.Request.Context(), a.App.Cloud, file, fileHeader.Filename, "messmate/menu")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	c.JSON(http.StatusOK, gin.H{"image_url": url})
}

func (a *AdminController) CreateMenuItem(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	var input struct {
		Name        string  `json:"name" binding:"required"`
		Description string  `json:"description"`
		Price       float64 `json:"price" binding:"required"`
		ImageURL    string  `json:"image_url"`
		Category    string  `json:"category"`
		IsAvailable *bool   `json:"is_available"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if input.Price <= 0 {
		utils.JSONError(c, http.StatusBadRequest, "price must be greater than 0")
		return
	}
	name := strings.TrimSpace(input.Name)
	if name == "" {
		utils.JSONError(c, http.StatusBadRequest, "name is required")
		return
	}
	cat := input.Category
	if cat == "" {
		cat = "both"
	}
	if err := utils.ValidateMenuCategory(cat); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	avail := true
	if input.IsAvailable != nil {
		avail = *input.IsAvailable
	}
	item := models.MenuItem{
		AdminID: adminID, Name: name,
		Description: input.Description, Price: input.Price,
		ImageURL: input.ImageURL, Category: cat, IsAvailable: avail,
	}
	if err := a.App.DB.Create(&item).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not create menu item")
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (a *AdminController) GetMenuItems(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	var items []models.MenuItem
	if err := a.App.DB.Where("admin_id = ?", adminID).Order("created_at desc").Find(&items).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not load menu items")
		return
	}
	c.JSON(http.StatusOK, items)
}

func (a *AdminController) GetMenuItem(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	id, ok := parseUintParam(c, "id")
	if !ok {
		return
	}
	var item models.MenuItem
	if err := a.App.DB.Where("id = ? AND admin_id = ?", id, adminID).First(&item).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	c.JSON(http.StatusOK, item)
}

func (a *AdminController) UpdateMenuItem(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	id, ok := parseUintParam(c, "id")
	if !ok {
		return
	}
	var item models.MenuItem
	if err := a.App.DB.Where("id = ? AND admin_id = ?", id, adminID).First(&item).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	var input struct {
		Name        *string  `json:"name"`
		Description *string  `json:"description"`
		Price       *float64 `json:"price"`
		ImageURL    *string  `json:"image_url"`
		Category    *string  `json:"category"`
		IsAvailable *bool    `json:"is_available"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	updates := map[string]interface{}{}
	if input.Name != nil {
		name := strings.TrimSpace(*input.Name)
		if name == "" {
			utils.JSONError(c, http.StatusBadRequest, "name cannot be empty")
			return
		}
		updates["name"] = name
	}
	if input.Description != nil {
		updates["description"] = *input.Description
	}
	if input.Price != nil {
		if *input.Price <= 0 {
			utils.JSONError(c, http.StatusBadRequest, "price must be greater than 0")
			return
		}
		updates["price"] = *input.Price
	}
	if input.ImageURL != nil {
		updates["image_url"] = *input.ImageURL
	}
	if input.Category != nil {
		if err := utils.ValidateMenuCategory(*input.Category); err != nil {
			utils.JSONError(c, http.StatusBadRequest, err.Error())
			return
		}
		updates["category"] = *input.Category
	}
	if input.IsAvailable != nil {
		updates["is_available"] = *input.IsAvailable
	}
	if len(updates) == 0 {
		utils.JSONError(c, http.StatusBadRequest, "no fields to update")
		return
	}
	if err := a.App.DB.Model(&item).Updates(updates).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not update menu item")
		return
	}
	a.App.DB.First(&item, id)
	c.JSON(http.StatusOK, item)
}

func (a *AdminController) DeleteMenuItem(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	id, ok := parseUintParam(c, "id")
	if !ok {
		return
	}
	var item models.MenuItem
	if err := a.App.DB.Where("id = ? AND admin_id = ?", id, adminID).First(&item).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	err := a.App.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("menu_item_id = ?", id).Delete(&models.DailyMenu{}).Error; err != nil {
			return err
		}
		if err := tx.Where("id = ? AND admin_id = ?", id, adminID).Delete(&models.MenuItem{}).Error; err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not delete menu item")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "menu item deleted", "id": id})
}

func (a *AdminController) SetDailyMenu(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	var input struct {
		MenuItemIDs []uint `json:"menu_item_ids" binding:"required"`
		MealType    string `json:"meal_type" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if err := utils.ValidateMealType(input.MealType); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if len(input.MenuItemIDs) == 0 {
		utils.JSONError(c, http.StatusBadRequest, "menu_item_ids must contain at least one item")
		return
	}
	seen := make(map[uint]bool, len(input.MenuItemIDs))
	for _, mid := range input.MenuItemIDs {
		if mid == 0 {
			utils.JSONError(c, http.StatusBadRequest, "invalid menu item id")
			return
		}
		if seen[mid] {
			utils.JSONError(c, http.StatusBadRequest, "menu_item_ids must not contain duplicates")
			return
		}
		seen[mid] = true
		var mi models.MenuItem
		if err := a.App.DB.Where("id = ? AND admin_id = ?", mid, adminID).First(&mi).Error; err != nil {
			utils.JSONError(c, http.StatusBadRequest, fmt.Sprintf("menu item %d not found in your catalogue", mid))
			return
		}
	}
	today := utils.StartOfLocalDay()
	err := a.App.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("admin_id = ? AND date = ? AND meal_type = ?", adminID, today, input.MealType).
			Delete(&models.DailyMenu{}).Error; err != nil {
			return err
		}
		for _, menuItemID := range input.MenuItemIDs {
			if err := tx.Create(&models.DailyMenu{
				AdminID: adminID, MenuItemID: menuItemID,
				Date: today, MealType: input.MealType, IsActive: true,
			}).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not publish daily menu")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "today's menu published", "meal_type": input.MealType})
}

func (a *AdminController) GetAdminOrders(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	var orders []models.Order
	if err := a.App.DB.Where("admin_id = ?", adminID).
		Preload("User").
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

func (a *AdminController) GetAdminOrder(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	id, ok := parseUintParam(c, "id")
	if !ok {
		return
	}
	var order models.Order
	if err := a.App.DB.Where("id = ? AND admin_id = ?", id, adminID).
		Preload("User").
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Preload("MenuItem")
		}).
		First(&order).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	c.JSON(http.StatusOK, order)
}

func (a *AdminController) UpdateOrderStatus(c *gin.Context) {
	adminID := c.MustGet("user_id").(uint)
	orderID, ok := parseUintParam(c, "id")
	if !ok {
		return
	}
	var input struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	status := strings.TrimSpace(input.Status)
	if err := utils.ValidateOrderStatus(status); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	var order models.Order
	if err := a.App.DB.Where("id = ? AND admin_id = ?", orderID, adminID).First(&order).Error; err != nil {
		utils.HandleDBError(c, err, "")
		return
	}
	if err := a.App.DB.Model(&order).Update("status", status).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not update order status")
		return
	}
	order.Status = status
	if err := a.App.DB.Where("id = ?", order.ID).
		Preload("User").
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Preload("MenuItem")
		}).
		First(&order).Error; err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not load updated order")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "order status updated", "order": order})
}
