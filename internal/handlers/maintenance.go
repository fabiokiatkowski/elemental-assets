package handlers

import (
	"net/http"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type MaintenanceHandler struct{ DB *gorm.DB }

func (h *MaintenanceHandler) List(c *gin.Context) {
	var items []models.Maintenance
	q := h.DB.Joins("JOIN assets ON assets.id = maintenances.asset_id").
		Where("assets.company_id = ?", c.GetUint("company_id")).
		Preload("Asset")
	if s := c.Query("status"); s != "" {
		q = q.Where("maintenances.status = ?", s)
	}
	if id := c.Query("asset_id"); id != "" {
		q = q.Where("maintenances.asset_id = ?", id)
	}
	q.Order("scheduled_at asc").Find(&items)
	c.JSON(http.StatusOK, items)
}

func (h *MaintenanceHandler) Get(c *gin.Context) {
	var m models.Maintenance
	err := h.DB.Joins("JOIN assets ON assets.id = maintenances.asset_id").
		Where("maintenances.id = ? AND assets.company_id = ?", c.Param("id"), c.GetUint("company_id")).
		Preload("Asset").First(&m).Error
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, m)
}

func (h *MaintenanceHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var m models.Maintenance
	if err := c.ShouldBindJSON(&m); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// Verify asset belongs to company
	var asset models.Asset
	if err := h.DB.Where("id = ? AND company_id = ?", m.AssetID, companyID).First(&asset).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "asset not found"})
		return
	}
	m.HoursAtSchedule = asset.TotalHours
	h.DB.Create(&m)
	h.DB.Preload("Asset").First(&m, m.ID)
	c.JSON(http.StatusCreated, m)
}

func (h *MaintenanceHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var m models.Maintenance
	if err := h.DB.Joins("JOIN assets ON assets.id = maintenances.asset_id").
		Where("maintenances.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		First(&m).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.ShouldBindJSON(&m)
	h.DB.Save(&m)
	h.DB.Preload("Asset").First(&m, m.ID)
	c.JSON(http.StatusOK, m)
}

func (h *MaintenanceHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	h.DB.Joins("JOIN assets ON assets.id = maintenances.asset_id").
		Where("maintenances.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		Delete(&models.Maintenance{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *MaintenanceHandler) Alerts(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var assets []models.Asset
	h.DB.Where("company_id = ? AND status = 'active'", companyID).Find(&assets)

	type Alert struct {
		Asset      models.Asset `json:"asset"`
		HoursUntil float64      `json:"hours_until_maintenance"`
		Overdue    bool         `json:"overdue"`
	}
	var alerts []Alert
	for _, a := range assets {
		if a.MaintenanceIntervalHours == 0 {
			continue
		}
		// Find last completed maintenance
		var lastMaint models.Maintenance
		h.DB.Where("asset_id = ? AND status = 'completed'", a.ID).
			Order("scheduled_at desc").First(&lastMaint)

		baseHours := lastMaint.HoursAtSchedule
		hoursUntil := (baseHours + a.MaintenanceIntervalHours) - a.TotalHours
		alerts = append(alerts, Alert{
			Asset:      a,
			HoursUntil: hoursUntil,
			Overdue:    hoursUntil <= 0,
		})
	}
	c.JSON(http.StatusOK, alerts)
}
