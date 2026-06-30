package handlers

import (
	"fmt"
	"net/http"
	"time"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type FlightLogHandler struct{ DB *gorm.DB }

func (h *FlightLogHandler) List(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var logs []models.FlightLog
	q := h.DB.Joins("JOIN assets ON assets.id = flight_logs.asset_id").
		Where("assets.company_id = ?", companyID).
		Preload("Asset").Preload("Pilot")
	if id := c.Query("asset_id"); id != "" {
		q = q.Where("flight_logs.asset_id = ?", id)
	}
	if id := c.Query("pilot_id"); id != "" {
		q = q.Where("flight_logs.pilot_id = ?", id)
	}
	if id := c.Query("reservation_id"); id != "" {
		q = q.Where("flight_logs.reservation_id = ?", id)
	}
	q.Order("flight_logs.created_at desc").Find(&logs)
	c.JSON(http.StatusOK, logs)
}

func (h *FlightLogHandler) Get(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var log models.FlightLog
	err := h.DB.Joins("JOIN assets ON assets.id = flight_logs.asset_id").
		Where("flight_logs.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		Preload("Asset").Preload("Pilot").Preload("Reservation").
		First(&log).Error
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, log)
}

func (h *FlightLogHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var log models.FlightLog
	if err := c.ShouldBindJSON(&log); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate asset belongs to company
	var asset models.Asset
	if err := h.DB.Where("id = ? AND company_id = ?", log.AssetID, companyID).First(&asset).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "asset not found"})
		return
	}

	log.CompanyID = companyID
	log.FlightHours = log.HobbsEnd - log.HobbsStart
	if log.FlightHours < 0 {
		log.FlightHours = 0
	}

	if err := h.DB.Create(&log).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.DB.Preload("Asset").Preload("Pilot").First(&log, log.ID)
	c.JSON(http.StatusCreated, log)
}

func (h *FlightLogHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var log models.FlightLog
	if err := h.DB.Joins("JOIN assets ON assets.id = flight_logs.asset_id").
		Where("flight_logs.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		First(&log).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	if log.Status == "submitted" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot edit a submitted log"})
		return
	}
	c.ShouldBindJSON(&log)
	log.FlightHours = log.HobbsEnd - log.HobbsStart
	if log.FlightHours < 0 {
		log.FlightHours = 0
	}
	h.DB.Save(&log)
	h.DB.Preload("Asset").Preload("Pilot").First(&log, log.ID)
	c.JSON(http.StatusOK, log)
}

// Submit finalizes the flight log and updates asset counters + auto maintenance
func (h *FlightLogHandler) Submit(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var log models.FlightLog
	if err := h.DB.Joins("JOIN assets ON assets.id = flight_logs.asset_id").
		Where("flight_logs.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		Preload("Asset").Preload("Pilot").
		First(&log).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	if log.Status == "submitted" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "already submitted"})
		return
	}

	// Recalculate hours
	log.FlightHours = log.HobbsEnd - log.HobbsStart
	if log.FlightHours < 0 {
		log.FlightHours = 0
	}
	log.Status = "submitted"

	// Update asset total hours and cycles
	asset := log.Asset
	prevHours := asset.TotalHours
	prevCycles := asset.TotalCycles
	asset.TotalHours += log.FlightHours
	asset.TotalCycles += log.Landings + log.EngineStarts
	h.DB.Save(asset)

	// Update pilot total hours
	h.DB.Model(&models.Pilot{}).Where("id = ?", log.PilotID).
		UpdateColumn("total_hours", gorm.Expr("total_hours + ?", log.FlightHours))

	// Update reservation status to completed if linked
	if log.ReservationID != nil {
		h.DB.Model(&models.Reservation{}).Where("id = ?", *log.ReservationID).
			Update("status", "completed")
	}

	h.DB.Save(&log)

	// Auto-generate maintenance if thresholds crossed
	var maintenanceCreated []string
	if asset.MaintenanceIntervalHours > 0 {
		prevInterval := int(prevHours / asset.MaintenanceIntervalHours)
		newInterval := int(asset.TotalHours / asset.MaintenanceIntervalHours)
		if newInterval > prevInterval {
			maint := models.Maintenance{
				AssetID:         asset.ID,
				Type:            "preventive",
				Description:     fmt.Sprintf("Revisão programada %.0fh — gerada automaticamente pelo diário de bordo", asset.TotalHours),
				ScheduledAt:     time.Now().Add(72 * time.Hour),
				HoursAtSchedule: asset.TotalHours,
				Status:          "scheduled",
				Notes:           fmt.Sprintf("Gerada após atingir intervalo de %.0fh. Anomalias: %s. Observações de manutenção: %s", asset.MaintenanceIntervalHours, log.Anomalies, log.MaintenanceNotes),
			}
			h.DB.Create(&maint)
			maintenanceCreated = append(maintenanceCreated, fmt.Sprintf("por horas (%.1fh)", asset.TotalHours))
		}
	}
	if asset.MaintenanceIntervalCycles > 0 {
		prevInterval := prevCycles / asset.MaintenanceIntervalCycles
		newInterval := asset.TotalCycles / asset.MaintenanceIntervalCycles
		if newInterval > prevInterval {
			maint := models.Maintenance{
				AssetID:         asset.ID,
				Type:            "preventive",
				Description:     fmt.Sprintf("Revisão programada %d ciclos — gerada automaticamente pelo diário de bordo", asset.TotalCycles),
				ScheduledAt:     time.Now().Add(72 * time.Hour),
				HoursAtSchedule: asset.TotalHours,
				Status:          "scheduled",
				Notes:           fmt.Sprintf("Gerada após atingir intervalo de %d ciclos. Anomalias: %s", asset.MaintenanceIntervalCycles, log.Anomalies),
			}
			h.DB.Create(&maint)
			maintenanceCreated = append(maintenanceCreated, fmt.Sprintf("por ciclos (%d)", asset.TotalCycles))
		}
	}

	// If anomalies or critical conditions detected, create corrective maintenance
	if log.Anomalies != "" || log.EngineVibration == "anormal" || log.HydraulicLevel == "crítico" || log.OilPressure == "alta" || log.OilPressure == "baixa" {
		maint := models.Maintenance{
			AssetID:         asset.ID,
			Type:            "corrective",
			Description:     "Manutenção corretiva — anomalia detectada no diário de bordo",
			ScheduledAt:     time.Now().Add(24 * time.Hour),
			HoursAtSchedule: asset.TotalHours,
			Status:          "scheduled",
			Notes:           buildAnomalyNote(log),
		}
		h.DB.Create(&maint)
		maintenanceCreated = append(maintenanceCreated, "corretiva por anomalia")
	}

	c.JSON(http.StatusOK, gin.H{
		"log":                  log,
		"asset":                asset,
		"maintenance_created":  maintenanceCreated,
	})
}

func (h *FlightLogHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var log models.FlightLog
	if err := h.DB.Joins("JOIN assets ON assets.id = flight_logs.asset_id").
		Where("flight_logs.id = ? AND assets.company_id = ?", c.Param("id"), companyID).
		First(&log).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	if log.Status == "submitted" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot delete a submitted log"})
		return
	}
	h.DB.Delete(&log)
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func buildAnomalyNote(log models.FlightLog) string {
	note := ""
	if log.Anomalies != "" {
		note += "Anomalias: " + log.Anomalies + ". "
	}
	if log.EngineVibration == "anormal" {
		note += "Vibração do motor anormal. "
	}
	if log.HydraulicLevel == "crítico" {
		note += "Nível hidráulico crítico. "
	}
	if log.OilPressure != "" && log.OilPressure != "normal" {
		note += "Pressão do óleo: " + log.OilPressure + ". "
	}
	if log.MaintenanceNotes != "" {
		note += "Obs. piloto: " + log.MaintenanceNotes
	}
	return note
}
