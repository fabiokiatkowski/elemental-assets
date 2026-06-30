package handlers

import (
	"net/http"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type UserHandler struct{ DB *gorm.DB }

func (h *UserHandler) List(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var users []models.User
	q := h.DB.Where("company_id = ?", companyID)
	if role := c.Query("role"); role != "" {
		q = q.Where("role = ?", role)
	}
	if respID := c.Query("responsible_id"); respID != "" {
		q = q.Where("responsible_id = ?", respID)
	}
	q.Preload("Responsible").Find(&users)
	c.JSON(http.StatusOK, users)
}

func (h *UserHandler) Create(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var req struct {
		Name          string `json:"name" binding:"required"`
		Email         string `json:"email" binding:"required,email"`
		Password      string `json:"password" binding:"required,min=6"`
		Role          string `json:"role"`
		ResponsibleID *uint  `json:"responsible_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Role == "" {
		req.Role = "user"
	}
	hash, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	user := models.User{
		CompanyID:     companyID,
		Name:          req.Name,
		Email:         req.Email,
		PasswordHash:  string(hash),
		Role:          req.Role,
		ResponsibleID: req.ResponsibleID,
		Active:        true,
	}
	if err := h.DB.Create(&user).Error; err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "email already in use"})
		return
	}
	c.JSON(http.StatusCreated, user)
}

func (h *UserHandler) Update(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var user models.User
	if err := h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	var req struct {
		Name          string `json:"name"`
		Role          string `json:"role"`
		ResponsibleID *uint  `json:"responsible_id"`
		Active        *bool  `json:"active"`
		Password      string `json:"password"`
	}
	c.ShouldBindJSON(&req)
	if req.Name != "" {
		user.Name = req.Name
	}
	if req.Role != "" {
		user.Role = req.Role
	}
	if req.ResponsibleID != nil {
		user.ResponsibleID = req.ResponsibleID
	}
	if req.Active != nil {
		user.Active = *req.Active
	}
	if req.Password != "" {
		hash, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		user.PasswordHash = string(hash)
	}
	h.DB.Save(&user)
	c.JSON(http.StatusOK, user)
}

func (h *UserHandler) Delete(c *gin.Context) {
	companyID := c.GetUint("company_id")
	h.DB.Where("id = ? AND company_id = ?", c.Param("id"), companyID).Delete(&models.User{})
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *UserHandler) GetResponsibles(c *gin.Context) {
	companyID := c.GetUint("company_id")
	var users []models.User
	h.DB.Where("company_id = ? AND role IN ?", companyID, []string{"responsible", "admin"}).Preload("Members").Find(&users)
	c.JSON(http.StatusOK, users)
}
