package services

import (
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"mess-backend/utils"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func GenerateToken(id uint, role string, secret []byte) (string, error) {
	claims := jwt.MapClaims{
		"id":   id,
		"role": role,
		"exp":  time.Now().Add(72 * time.Hour).Unix(),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(secret)
}

func AuthMiddleware(secret []byte, role string) gin.HandlerFunc {
	return func(c *gin.Context) {
		tokenStr := strings.TrimSpace(c.GetHeader("Authorization"))
		if strings.HasPrefix(strings.ToLower(tokenStr), "bearer ") {
			tokenStr = strings.TrimSpace(tokenStr[7:])
		}
		if tokenStr == "" {
			utils.JSONError(c, http.StatusUnauthorized, "missing authorization token")
			return
		}
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
			if t.Method != jwt.SigningMethodHS256 {
				return nil, fmt.Errorf("unexpected signing method")
			}
			return secret, nil
		})
		if err != nil || !token.Valid {
			utils.JSONError(c, http.StatusUnauthorized, "invalid or expired token")
			return
		}
		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			utils.JSONError(c, http.StatusUnauthorized, "invalid token claims")
			return
		}
		if role != "" && claims["role"] != role {
			utils.JSONError(c, http.StatusForbidden, "forbidden")
			return
		}
		idFloat, ok := claims["id"].(float64)
		if !ok || idFloat <= 0 || idFloat > float64(math.MaxUint32) || math.Trunc(idFloat) != idFloat {
			utils.JSONError(c, http.StatusUnauthorized, "invalid token subject")
			return
		}
		c.Set("user_id", uint(idFloat))
		c.Set("role", claims["role"])
		c.Next()
	}
}
