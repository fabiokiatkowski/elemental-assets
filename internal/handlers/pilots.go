package handlers

import (
	"net/http"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type PilotHandler struct{ DB *gorm.DB }

func (h *PilotHandler) List(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var pilots []models.Pilot
	q := h.DB.Where("company_id = ?", companyID)
	if active := c.Query("active"); active == "true" {
		q = q.Where("active = ?", true)
	}
	q.Order("name asc").Find(&pilots)
	c.JSON(http.StatusOK, pilots)
}

func (h *PilotHandler) Get(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var pilot models.Pilot
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&pilot).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, pilot)
}

func (h *PilotHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var pilot models.Pilot
	if err := c.ShouldBindJSON(&pilot); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	pilot.CompanyID = companyID
	pilot.Active = true
	if err := h.DB.Create(&pilot).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, pilot)
}

func (h *PilotHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var pilot models.Pilot
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&pilot).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	var req models.Pilot
	c.ShouldBindJSON(&req)
	if req.Name != "" {
		pilot.Name = req.Name
	}
	if req.Email != "" {
		pilot.Email = req.Email
	}
	if req.Phone != "" {
		pilot.Phone = req.Phone
	}
	if req.LicenseNumber != "" {
		pilot.LicenseNumber = req.LicenseNumber
	}
	if req.LicenseType != "" {
		pilot.LicenseType = req.LicenseType
	}
	if !req.LicenseExpiry.IsZero() {
		pilot.LicenseExpiry = req.LicenseExpiry
	}
	if req.Notes != "" {
		pilot.Notes = req.Notes
	}
	pilot.Active = req.Active
	h.DB.Save(&pilot)
	c.JSON(http.StatusOK, pilot)
}

func (h *PilotHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).Delete(&models.Pilot{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}
