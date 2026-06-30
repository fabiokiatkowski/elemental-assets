package handlers

import (
	"net/http"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type AssetHandler struct{ DB *gorm.DB }

func (h *AssetHandler) List(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var assets []models.Asset
	q := h.DB.Where("company_id = ?", companyID)
	if t := c.Query("type"); t != "" {
		q = q.Where("type = ?", t)
	}
	if s := c.Query("status"); s != "" {
		q = q.Where("status = ?", s)
	}
	q.Find(&assets)
	c.JSON(http.StatusOK, assets)
}

func (h *AssetHandler) Get(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var asset models.Asset
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&asset).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, asset)
}

func (h *AssetHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var asset models.Asset
	if err := c.ShouldBindJSON(&asset); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	asset.CompanyID = companyID
	if err := h.DB.Create(&asset).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, asset)
}

func (h *AssetHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var asset models.Asset
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&asset).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.ShouldBindJSON(&asset)
	asset.CompanyID = companyID
	h.DB.Save(&asset)
	c.JSON(http.StatusOK, asset)
}

func (h *AssetHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).Delete(&models.Asset{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *AssetHandler) AddHours(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var asset models.Asset
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&asset).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	var req struct {
		Hours float64 `json:"hours" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	asset.TotalHours += req.Hours
	h.DB.Save(&asset)
	c.JSON(http.StatusOK, asset)
}
