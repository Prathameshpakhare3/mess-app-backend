package routes

import (
	"mess-backend/config"
	"mess-backend/controllers"
	"mess-backend/services"

	"github.com/gin-gonic/gin"
)

func Register(r *gin.Engine, app *config.App) {
	auth := controllers.NewAuthController(app)
	admin := controllers.NewAdminController(app)
	public := controllers.NewPublicController(app)

	r.GET("/api/health", public.HealthCheck)
	r.POST("/api/otp/send", auth.SendOTP)
	r.POST("/api/otp/verify", auth.VerifyOTP)

	r.POST("/api/admin/register", auth.AdminRegister)
	r.POST("/api/admin/login", auth.AdminLogin)
	r.POST("/api/user/register", auth.UserRegister)
	r.POST("/api/user/login", auth.UserLogin)

	r.GET("/api/messes", public.GetMesses)
	r.GET("/api/messes/:admin_id", public.GetMess)
	r.GET("/api/menu/:admin_id", public.GetDailyMenu)

	adm := r.Group("/api/admin", services.AuthMiddleware(app.JWTSecret, "admin"))
	adm.PATCH("/profile", admin.UpdateMessProfile)
	adm.POST("/upload/logo", admin.UploadLogo)
	adm.POST("/upload/menu-image", admin.UploadMenuItemImage)
	adm.GET("/menu-items", admin.GetMenuItems)
	adm.GET("/menu-items/:id", admin.GetMenuItem)
	adm.POST("/menu-items", admin.CreateMenuItem)
	adm.PUT("/menu-items/:id", admin.UpdateMenuItem)
	adm.DELETE("/menu-items/:id", admin.DeleteMenuItem)
	adm.POST("/daily-menu", admin.SetDailyMenu)
	adm.GET("/orders", admin.GetAdminOrders)
	adm.GET("/orders/:id", admin.GetAdminOrder)
	adm.PATCH("/orders/:id/status", admin.UpdateOrderStatus)

	usr := r.Group("/api/user", services.AuthMiddleware(app.JWTSecret, "user"))
	usr.POST("/orders", public.PlaceOrder)
	usr.GET("/orders", public.GetUserOrders)
	usr.GET("/orders/:id", public.GetUserOrder)
}
