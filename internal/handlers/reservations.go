package handlers

import (
	"net/http"
	"time"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ReservationHandler struct{ DB *gorm.DB }

func (h *ReservationHandler) List(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var reservations []models.Reservation
	q := h.DB.Where("reservations.company_id = ?", companyID).
		Preload("Asset").Preload("User").Preload("Pilot").Preload("Items")

	if from := c.Query("from"); from != "" {
		t, _ := time.Parse(time.RFC3339, from)
		q = q.Where("end_datetime >= ?", t)
	}
	if to := c.Query("to"); to != "" {
		t, _ := time.Parse(time.RFC3339, to)
		q = q.Where("start_datetime <= ?", t)
	}
	if assetID := c.Query("asset_id"); assetID != "" {
		q = q.Where("reservations.asset_id = ?", assetID)
	}
	if status := c.Query("status"); status != "" {
		q = q.Where("reservations.status = ?", status)
	}

	q.Order("start_datetime asc").Find(&reservations)
	loadResponsibles(h.DB, reservations)
	c.JSON(http.StatusOK, reservations)
}

func (h *ReservationHandler) Get(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var r models.Reservation
	err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).
		Preload("Asset").Preload("User").Preload("Pilot").Preload("Items").
		First(&r).Error
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	loadResponsibles(h.DB, []models.Reservation{r})
	c.JSON(http.StatusOK, r)
}

func (h *ReservationHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var r models.Reservation
	if err := c.ShouldBindJSON(&r); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	r.CompanyID = companyID

	// If no user specified, the responsible is the user
	if r.UserID == 0 {
		r.UserID = r.ResponsibleID
	}

	// Check for conflicts
	var conflict models.Reservation
	if h.DB.Where(
		"asset_id = ? AND status NOT IN ('cancelled') AND start_datetime < ? AND end_datetime > ?",
		r.AssetID, r.EndDatetime, r.StartDatetime,
	).First(&conflict).Error == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "asset already reserved for this period"})
		return
	}

	// Calculate usage hours
	r.UsageHours = r.EndDatetime.Sub(r.StartDatetime).Hours()

	if err := h.DB.Create(&r).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.DB.Preload("Asset").Preload("User").Preload("Items").First(&r, r.ID)
	loadResponsibles(h.DB, []models.Reservation{r})
	c.JSON(http.StatusCreated, r)
}

func (h *ReservationHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var r models.Reservation
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&r).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}

	var req models.Reservation
	c.ShouldBindJSON(&req)

	// Update only provided fields
	if !req.StartDatetime.IsZero() {
		r.StartDatetime = req.StartDatetime
	}
	if !req.EndDatetime.IsZero() {
		r.EndDatetime = req.EndDatetime
	}
	if req.AssetID != 0 {
		r.AssetID = req.AssetID
	}
	if req.ResponsibleID != 0 {
		r.ResponsibleID = req.ResponsibleID
	}
	if req.UserID != 0 {
		r.UserID = req.UserID
	}
	if req.DepartureLocation != "" {
		r.DepartureLocation = req.DepartureLocation
	}
	if req.Destination != "" {
		r.Destination = req.Destination
	}
	if req.Status != "" {
		r.Status = req.Status
		// When completing, add hours to asset
		if req.Status == "completed" {
			h.DB.Model(&models.Asset{}).Where("id = ?", r.AssetID).
				UpdateColumn("total_hours", gorm.Expr("total_hours + ?", r.UsageHours))
		}
	}
	if req.Notes != "" {
		r.Notes = req.Notes
	}
	r.UsageHours = r.EndDatetime.Sub(r.StartDatetime).Hours()

	h.DB.Save(&r)
	h.DB.Preload("Asset").Preload("User").Preload("Items").First(&r, r.ID)
	loadResponsibles(h.DB, []models.Reservation{r})
	c.JSON(http.StatusOK, r)
}

func (h *ReservationHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).Delete(&models.Reservation{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// Items
func (h *ReservationHandler) ListItems(c *gin.Context) {
	var items []models.ReservationItem
	h.DB.Where("reservation_id = ?", c.Param("id")).Find(&items)
	c.JSON(http.StatusOK, items)
}

func (h *ReservationHandler) AddItem(c *gin.Context) {
	var item models.ReservationItem
	if err := c.ShouldBindJSON(&item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	reservationID := c.Param("id")
	h.DB.Raw("SELECT id FROM reservations WHERE id = ?", reservationID).Scan(&item.ReservationID)
	if item.ReservationID == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "reservation not found"})
		return
	}
	h.DB.Create(&item)
	c.JSON(http.StatusCreated, item)
}

func (h *ReservationHandler) DeleteItem(c *gin.Context) {
	h.DB.Where("id = ? AND reservation_id = ?", c.Param("itemId"), c.Param("id")).Delete(&models.ReservationItem{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}
