package services

import (
	"context"
	"crypto/rand"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

var (
	OTPTTL   = 10 * time.Minute
	Purposes = map[string]bool{
		"admin_register": true,
		"user_register":  true,
	}
)

func OTPKey(purpose, phone string) string {
	return fmt.Sprintf("otp:%s:%s", purpose, phone)
}

func GenerateOTP() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()+100000), nil
}

func StoreOTP(ctx context.Context, rdb *redis.Client, purpose, phone, otp string) error {
	return rdb.Set(ctx, OTPKey(purpose, phone), otp, OTPTTL).Err()
}

func VerifyOTP(ctx context.Context, rdb *redis.Client, purpose, phone, otp string) error {
	key := OTPKey(purpose, phone)
	stored, err := rdb.Get(ctx, key).Result()
	if err == redis.Nil {
		return fmt.Errorf("OTP expired or not found")
	}
	if err != nil {
		return fmt.Errorf("could not verify OTP")
	}
	if strings.TrimSpace(otp) != stored {
		return fmt.Errorf("invalid OTP")
	}
	return nil
}

func ConsumeOTP(ctx context.Context, rdb *redis.Client, purpose, phone, otp string) error {
	key := OTPKey(purpose, phone)
	script := redis.NewScript(`
		local stored = redis.call("GET", KEYS[1])
		if not stored then return 0 end
		if stored ~= ARGV[1] then return -1 end
		redis.call("DEL", KEYS[1])
		return 1
	`)
	result, err := script.Run(ctx, rdb, []string{key}, strings.TrimSpace(otp)).Int()
	if err != nil {
		return fmt.Errorf("could not verify OTP")
	}
	if result == 0 {
		return fmt.Errorf("OTP expired or not found")
	}
	if result == -1 {
		return fmt.Errorf("invalid OTP")
	}
	return nil
}
