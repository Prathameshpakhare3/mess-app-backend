package controllers

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"mess-backend/config"
	"mess-backend/models"
	"mess-backend/services"
	"mess-backend/utils"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type AuthController struct {
	App *config.App
}

func NewAuthController(app *config.App) *AuthController {
	return &AuthController{App: app}
}

func (a *AuthController) SendOTP(c *gin.Context) {
	var input struct {
		Phone   string `json:"phone" binding:"required"`
		Purpose string `json:"purpose" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if !services.Purposes[input.Purpose] {
		utils.JSONError(c, http.StatusBadRequest, "purpose must be admin_register or user_register")
		return
	}
	phone, err := utils.NormalizePhone(input.Phone)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	otp, err := services.GenerateOTP()
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not generate OTP")
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 5*time.Second)
	defer cancel()
	if err := services.StoreOTP(ctx, a.App.Redis, input.Purpose, phone, otp); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not store OTP in Redis")
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "OTP stored in Redis",
		"phone":   phone,
		"purpose": input.Purpose,
		"ttl_sec": int(services.OTPTTL.Seconds()),
	})
}

func (a *AuthController) VerifyOTP(c *gin.Context) {
	var input struct {
		Phone   string `json:"phone" binding:"required"`
		Purpose string `json:"purpose" binding:"required"`
		OTP     string `json:"otp" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if !services.Purposes[input.Purpose] {
		utils.JSONError(c, http.StatusBadRequest, "purpose must be admin_register or user_register")
		return
	}
	phone, err := utils.NormalizePhone(input.Phone)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 5*time.Second)
	defer cancel()
	if err := services.VerifyOTP(ctx, a.App.Redis, input.Purpose, phone, input.OTP); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "OTP is valid", "phone": phone})
}

func (a *AuthController) AdminRegister(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required"`
		Email    string `json:"email" binding:"required"`
		Phone    string `json:"phone" binding:"required"`
		Password string `json:"password" binding:"required"`
		MessName string `json:"mess_name" binding:"required"`
		OTP      string `json:"otp" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	phone, err := utils.NormalizePhone(input.Phone)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	email := strings.TrimSpace(strings.ToLower(input.Email))
	if err := utils.ValidateEmail(email); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if err := utils.ValidatePassword(input.Password); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	name := strings.TrimSpace(input.Name)
	if name == "" {
		utils.JSONError(c, http.StatusBadRequest, "name is required")
		return
	}
	messName := strings.TrimSpace(input.MessName)
	if messName == "" {
		utils.JSONError(c, http.StatusBadRequest, "mess_name is required")
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 5*time.Second)
	defer cancel()
	if err := services.ConsumeOTP(ctx, a.App.Redis, "admin_register", phone, input.OTP); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not hash password")
		return
	}
	admin := models.Admin{
		Name: name, Email: email, Phone: phone,
		Password: string(hash), MessName: messName,
	}
	if err := a.App.DB.Create(&admin).Error; err != nil {
		if utils.IsUniqueViolation(err) {
			utils.JSONError(c, http.StatusConflict, "email or phone already registered")
			return
		}

		utils.JSONError(c, http.StatusInternalServerError, "registration failed")
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "admin registered successfully - please login", "admin": admin})
}

func (a *AuthController) AdminLogin(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	email := strings.TrimSpace(strings.ToLower(input.Email))
	if err := utils.ValidateEmail(email); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	var admin models.Admin
	if err := a.App.DB.Where("email = ?", email).First(&admin).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			utils.JSONError(c, http.StatusInternalServerError, "could not process login")
			return
		}
		utils.JSONError(c, http.StatusUnauthorized, "invalid email or password")
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(admin.Password), []byte(input.Password)); err != nil {
		utils.JSONError(c, http.StatusUnauthorized, "invalid email or password")
		return
	}
	token, err := services.GenerateToken(admin.ID, "admin", a.App.JWTSecret)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not issue token")
		return
	}
	c.JSON(http.StatusOK, gin.H{"token": token, "admin": admin})
}

func (a *AuthController) UserRegister(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required"`
		Phone    string `json:"phone" binding:"required"`
		Address  string `json:"address" binding:"required"`
		Password string `json:"password" binding:"required"`
		OTP      string `json:"otp" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	phone, err := utils.NormalizePhone(input.Phone)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if strings.TrimSpace(input.Address) == "" {
		utils.JSONError(c, http.StatusBadRequest, "address is required")
		return
	}
	name := strings.TrimSpace(input.Name)
	if name == "" {
		utils.JSONError(c, http.StatusBadRequest, "name is required")
		return
	}
	if err := utils.ValidatePassword(input.Password); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 5*time.Second)
	defer cancel()
	if err := services.ConsumeOTP(ctx, a.App.Redis, "user_register", phone, input.OTP); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not hash password")
		return
	}
	user := models.User{
		Name: name, Phone: phone,
		Address: strings.TrimSpace(input.Address), Password: string(hash),
	}
	if err := a.App.DB.Create(&user).Error; err != nil {
		if utils.IsUniqueViolation(err) {
			utils.JSONError(c, http.StatusConflict, "phone number already registered")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "registration failed")
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "user registered successfully - please login", "user": user})
}

func (a *AuthController) UserLogin(c *gin.Context) {
	var input struct {
		Phone    string `json:"phone" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	phone, err := utils.NormalizePhone(input.Phone)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	var user models.User
	if err := a.App.DB.Where("phone = ?", phone).First(&user).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			utils.JSONError(c, http.StatusInternalServerError, "could not process login")
			return
		}
		utils.JSONError(c, http.StatusUnauthorized, "invalid phone or password")
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.Password)); err != nil {
		utils.JSONError(c, http.StatusUnauthorized, "invalid phone or password")
		return
	}
	token, err := services.GenerateToken(user.ID, "user", a.App.JWTSecret)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "could not issue token")
		return
	}
	c.JSON(http.StatusOK, gin.H{"token": token, "user": user})
}
