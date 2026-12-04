package services

import (
	"context"
	"fmt"
	"mime/multipart"
	"path/filepath"
	"strings"
	"time"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
)

func UploadToCloudinary(ctx context.Context, cld *cloudinary.Cloudinary, file multipart.File, filename, folder string) (string, error) {
	if cld == nil {
		return "", fmt.Errorf("cloudinary is not configured")
	}
	ext := strings.ToLower(filepath.Ext(filename))
	allowed := map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true}
	if !allowed[ext] {
		return "", fmt.Errorf("allowed image types: jpg, jpeg, png, webp, gif")
	}
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	publicID := fmt.Sprintf("%s_%d", strings.TrimSuffix(filepath.Base(filename), ext), time.Now().UnixNano())
	overwrite := false
	unique := true
	res, err := cld.Upload.Upload(ctx, file, uploader.UploadParams{
		Folder:         folder,
		PublicID:       publicID,
		Overwrite:      &overwrite,
		ResourceType:   "image",
		UniqueFilename: &unique,
	})
	if err != nil {
		return "", err
	}
	return res.SecureURL, nil
}
