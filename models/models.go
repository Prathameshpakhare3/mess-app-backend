package models

import (
	"time"

	"gorm.io/gorm"
)

type Admin struct {
	gorm.Model
	Name     string `json:"name"`
	Email    string `json:"email" gorm:"uniqueIndex;not null"`
	Phone    string `json:"phone" gorm:"uniqueIndex;not null"`
	Password string `json:"-" gorm:"column:password_hash;not null"`
	MessName string `json:"mess_name" gorm:"not null"`
	LogoURL  string `json:"logo_url"`
	IsOpen   bool   `json:"is_open" gorm:"default:true"`
}

type User struct {
	gorm.Model
	Name     string `json:"name"`
	Phone    string `json:"phone" gorm:"uniqueIndex;not null"`
	Address  string `json:"address" gorm:"not null"`
	Password string `json:"-"`
}

type MenuItem struct {
	gorm.Model
	AdminID     uint    `json:"admin_id" gorm:"not null;index"`
	Name        string  `json:"name" gorm:"not null"`
	Description string  `json:"description"`
	Price       float64 `json:"price" gorm:"not null"`
	ImageURL    string  `json:"image_url"`
	Category    string  `json:"category" gorm:"not null;default:'both'"`
	IsAvailable bool    `json:"is_available" gorm:"default:true"`
}

type DailyMenu struct {
	gorm.Model
	AdminID    uint      `json:"admin_id" gorm:"not null;index"`
	MenuItemID uint      `json:"menu_item_id" gorm:"not null;index"`
	MenuItem   MenuItem  `json:"menu_item" gorm:"foreignKey:MenuItemID"`
	Date       time.Time `json:"date" gorm:"not null;index"`
	MealType   string    `json:"meal_type" gorm:"not null"`
	IsActive   bool      `json:"is_active" gorm:"default:true"`
}

type Order struct {
	gorm.Model
	UserID   uint        `json:"user_id" gorm:"not null;index"`
	User     User        `json:"user,omitempty" gorm:"foreignKey:UserID"`
	AdminID  uint        `json:"admin_id" gorm:"not null;index"`
	MealType string      `json:"meal_type" gorm:"not null"`
	Status   string      `json:"status" gorm:"not null;default:'placed'"`
	TotalAmt float64     `json:"total_amount" gorm:"column:total_amount;not null"`
	Items    []OrderItem `json:"items" gorm:"foreignKey:OrderID"`
	Notes    string      `json:"notes"`
}

type OrderItem struct {
	gorm.Model
	OrderID    uint     `json:"order_id" gorm:"not null;index"`
	MenuItemID uint     `json:"menu_item_id" gorm:"not null"`
	MenuItem   MenuItem `json:"menu_item" gorm:"foreignKey:MenuItemID"`
	Quantity   int      `json:"quantity" gorm:"not null;default:1"`
	Price      float64  `json:"price" gorm:"not null"`
}
