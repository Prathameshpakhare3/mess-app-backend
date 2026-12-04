package config

import (
	"fmt"
	"log"
	"net/url"
	"strings"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func BuildDSN() string {
	if url := GetEnv("DATABASE_URL", ""); url != "" {
		return url
	}

	return fmt.Sprintf(
		"host=%s user=%s password=%s dbname=%s port=%s sslmode=%s TimeZone=Asia/Kolkata",
		GetEnv("DB_HOST", "localhost"),
		GetEnv("DB_USER", ""),
		GetEnv("DB_PASSWORD", ""),
		GetEnv("DB_NAME", ""),
		GetEnv("DB_PORT", "5432"),
		GetEnv("DB_SSLMODE", "disable"),
	)
}

func InitDB() *gorm.DB {
	dsn := BuildDSN()
	log.Printf("Connecting PostgreSQL -> %s", maskPassword(dsn))
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		log.Fatalf("failed to connect database: %v", err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		log.Fatalf("failed to get sql.DB: %v", err)
	}
	sqlDB.SetMaxIdleConns(5)
	sqlDB.SetMaxOpenConns(25)
	sqlDB.SetConnMaxLifetime(5 * time.Minute)

	// if err := db.AutoMigrate(
	// 	&models.Admin{},
	// 	&models.User{},
	// 	&models.MenuItem{},
	// 	&models.DailyMenu{},
	// 	&models.Order{},
	// 	&models.OrderItem{},
	// ); err != nil {
	// 	log.Fatalf("automigrate failed: %v", err)
	// }
	return db
}

func maskPassword(dsn string) string {
	if strings.HasPrefix(dsn, "postgres://") || strings.HasPrefix(dsn, "postgresql://") {
		if u, err := url.Parse(dsn); err == nil && u.User != nil {
			u.User = url.UserPassword(u.User.Username(), "****")
			return u.String()
		}
	}
	result := ""
	inPassword := false
	for i := 0; i < len(dsn); i++ {
		if i+9 <= len(dsn) && dsn[i:i+9] == "password=" {
			result += "password=****"
			inPassword = true
			i += 8
			continue
		}
		if inPassword && dsn[i] == ' ' {
			inPassword = false
		}
		if !inPassword {
			result += string(dsn[i])
		}
	}
	return result
}
