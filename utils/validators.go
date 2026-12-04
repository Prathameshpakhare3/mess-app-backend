package utils

import (
	"fmt"
	"regexp"
	"strings"
	"time"
	"unicode"
)

var (
	emailRegex = regexp.MustCompile(`^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$`)
	phoneRegex = regexp.MustCompile(`^[6-9]\d{9}$`)
)

func NormalizePhone(phone string) (string, error) {
	p := strings.TrimSpace(phone)
	p = strings.ReplaceAll(p, " ", "")
	p = strings.ReplaceAll(p, "-", "")
	if strings.HasPrefix(p, "+91") {
		p = p[3:]
	} else if strings.HasPrefix(p, "91") && len(p) == 12 {
		p = p[2:]
	}
	if !phoneRegex.MatchString(p) {
		return "", fmt.Errorf("phone must be a valid 10-digit Indian mobile number (starts with 6-9)")
	}
	return p, nil
}

func ValidateEmail(email string) error {
	e := strings.TrimSpace(strings.ToLower(email))
	if e == "" {
		return fmt.Errorf("email is required")
	}
	if len(e) > 254 {
		return fmt.Errorf("email is too long")
	}
	if !emailRegex.MatchString(e) {
		return fmt.Errorf("email format is invalid")
	}
	return nil
}

func ValidatePassword(password string) error {
	if len(password) < 8 {
		return fmt.Errorf("password must be at least 8 characters")
	}
	if len(password) > 72 {
		return fmt.Errorf("password must be at most 72 characters")
	}
	var upper, lower, digit bool
	for _, r := range password {
		switch {
		case unicode.IsUpper(r):
			upper = true
		case unicode.IsLower(r):
			lower = true
		case unicode.IsDigit(r):
			digit = true
		}
	}
	if !upper || !lower || !digit {
		return fmt.Errorf("password must include at least one uppercase letter, one lowercase letter, and one digit")
	}
	return nil
}

func ValidateMealType(meal string) error {
	switch meal {
	case "lunch", "dinner":
		return nil
	default:
		return fmt.Errorf("meal_type must be lunch or dinner")
	}
}

func ValidateOrderStatus(status string) error {
	switch status {
	case "placed", "confirmed", "out_for_delivery", "delivered", "cancelled":
		return nil
	default:
		return fmt.Errorf("status must be one of: placed, confirmed, out_for_delivery, delivered, cancelled")
	}
}

func ValidateMenuCategory(cat string) error {
	switch cat {
	case "lunch", "dinner", "both", "":
		return nil
	default:
		return fmt.Errorf("category must be lunch, dinner, or both")
	}
}

func StartOfLocalDay() time.Time {
	location, err := time.LoadLocation("Asia/Kolkata")
	if err != nil {
		location = time.FixedZone("IST", 5*60*60+30*60)
	}
	now := time.Now().In(location)
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, location)
}
