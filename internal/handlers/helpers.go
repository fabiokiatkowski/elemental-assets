package handlers

import (
	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"gorm.io/gorm"
)

// loadResponsibles fixes a GORM limitation where two *User associations on
// the same struct share the same preload result when both IDs are equal.
func loadResponsibles(db *gorm.DB, reservations []models.Reservation) {
	if len(reservations) == 0 {
		return
	}
	ids := make([]uint, 0, len(reservations))
	seen := map[uint]bool{}
	for _, r := range reservations {
		if !seen[r.ResponsibleID] {
			ids = append(ids, r.ResponsibleID)
			seen[r.ResponsibleID] = true
		}
	}
	var users []models.User
	db.Where("id IN ?", ids).Find(&users)
	userMap := map[uint]models.User{}
	for _, u := range users {
		userMap[u.ID] = u
	}
	for i := range reservations {
		if u, ok := userMap[reservations[i].ResponsibleID]; ok {
			u := u
			reservations[i].Responsible = &u
		}
	}
}
