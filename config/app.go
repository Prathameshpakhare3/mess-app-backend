package config

import (
	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/redis/go-redis/v9"
	"gorm.io/gorm"
)

type App struct {
	DB        *gorm.DB
	Redis     *redis.Client
	JWTSecret []byte
	Cloud     *cloudinary.Cloudinary
}
