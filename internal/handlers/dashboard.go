package handlers

import (
	"net/http"
	"time"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type DashboardHandler struct{ DB *gorm.DB }

func (h *DashboardHandler) Stats(c *gin.Context) {
	companyID := c.GetUint("company_id")
	now := time.Now()

	var totalAssets, activeAssets, maintenanceAssets int64
	h.DB.Model(&models.Asset{}).Where("company_id = ?", companyID).Count(&totalAssets)
	h.DB.Model(&models.Asset{}).Where("company_id = ? AND status = 'active'", companyID).Count(&activeAssets)
	h.DB.Model(&models.Asset{}).Where("company_id = ? AND status = 'maintenance'", companyID).Count(&maintenanceAssets)

	var upcomingReservations, activeReservations int64
	h.DB.Model(&models.Reservation{}).
		Where("company_id = ? AND start_datetime > ? AND status NOT IN ('cancelled')", companyID, now).
		Count(&upcomingReservations)
	h.DB.Model(&models.Reservation{}).
		Where("company_id = ? AND start_datetime <= ? AND end_datetime >= ? AND status NOT IN ('cancelled','completed')", companyID, now, now).
		Count(&activeReservations)

	var scheduledMaintenance int64
	h.DB.Model(&models.Maintenance{}).
		Joins("JOIN assets ON assets.id = maintenances.asset_id").
		Where("assets.company_id = ? AND maintenances.status = 'scheduled'", companyID).
		Count(&scheduledMaintenance)

	var nextReservations []models.Reservation
	h.DB.Where("company_id = ? AND start_datetime > ? AND status NOT IN ('cancelled')", companyID, now).
		Preload("Asset").Preload("User").Preload("Items").
		Order("start_datetime asc").Limit(5).Find(&nextReservations)
	loadResponsibles(h.DB, nextReservations)

	c.JSON(http.StatusOK, gin.H{
		"assets": gin.H{
			"total":       totalAssets,
			"active":      activeAssets,
			"maintenance": maintenanceAssets,
		},
		"reservations": gin.H{
			"upcoming": upcomingReservations,
			"active":   activeReservations,
		},
		"maintenance_scheduled": scheduledMaintenance,
		"next_reservations":     nextReservations,
	})
}
