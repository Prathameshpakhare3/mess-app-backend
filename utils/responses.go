package utils

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"
)

func JSONError(c *gin.Context, code int, msg string) {
	c.AbortWithStatusJSON(code, gin.H{"error": msg})
}

func HandleDBError(c *gin.Context, err error, conflictMsg string) bool {
	if err == nil {
		return false
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		JSONError(c, http.StatusNotFound, "record not found")
		return true
	}
	if IsUniqueViolation(err) {
		if conflictMsg == "" {
			conflictMsg = "duplicate record"
		}
		JSONError(c, http.StatusConflict, conflictMsg)
		return true
	}
	JSONError(c, http.StatusInternalServerError, "something went wrong")
	return true
}

func IsUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return true
	}
	l := strings.ToLower(err.Error())
	return strings.Contains(l, "duplicate") || strings.Contains(l, "unique")
}
