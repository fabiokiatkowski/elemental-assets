package models

import "time"

type Company struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Name      string    `json:"name" gorm:"not null"`
	Email     string    `json:"email" gorm:"uniqueIndex;not null"`
	CreatedAt time.Time `json:"created_at"`
}

// Role: admin, responsible, user
type User struct {
	ID            uint    `json:"id" gorm:"primaryKey"`
	CompanyID     uint    `json:"company_id" gorm:"not null"`
	Name          string  `json:"name" gorm:"not null"`
	Email         string  `json:"email" gorm:"uniqueIndex;not null"`
	PasswordHash  string  `json:"-"`
	Role          string  `json:"role" gorm:"default:user"`
	ResponsibleID *uint   `json:"responsible_id,omitempty"`
	Active        bool    `json:"active" gorm:"default:true"`
	CreatedAt     time.Time `json:"created_at"`

	Company     *Company `json:"company,omitempty" gorm:"foreignKey:CompanyID"`
	Responsible *User    `json:"responsible,omitempty" gorm:"foreignKey:ResponsibleID"`
	Members     []User   `json:"members,omitempty" gorm:"foreignKey:ResponsibleID"`
}

// Type: helicopter, plane, boat
// Status: active, maintenance, inactive
type Asset struct {
	ID           uint    `json:"id" gorm:"primaryKey"`
	CompanyID    uint    `json:"company_id" gorm:"not null"`
	Type         string  `json:"type" gorm:"not null"`
	Name         string  `json:"name" gorm:"not null"`
	Registration string  `json:"registration"`
	Model        string  `json:"model"`
	Year         int     `json:"year"`
	TotalHours   float64 `json:"total_hours" gorm:"default:0"`
	Status       string  `json:"status" gorm:"default:active"`
	Notes        string  `json:"notes"`
	CreatedAt    time.Time `json:"created_at"`

	// Maintenance threshold hours (e.g. every 100h)
	MaintenanceIntervalHours float64 `json:"maintenance_interval_hours" gorm:"default:100"`
}

// Status: pending, confirmed, completed, cancelled
type Reservation struct {
	ID                uint      `json:"id" gorm:"primaryKey"`
	CompanyID         uint      `json:"company_id" gorm:"not null"`
	AssetID           uint      `json:"asset_id" gorm:"not null"`
	ResponsibleID     uint      `json:"responsible_id" gorm:"not null"`
	UserID            uint      `json:"user_id" gorm:"not null"`
	StartDatetime     time.Time `json:"start_datetime" gorm:"not null"`
	EndDatetime       time.Time `json:"end_datetime" gorm:"not null"`
	DepartureLocation string    `json:"departure_location"`
	Destination       string    `json:"destination"`
	UsageHours        float64   `json:"usage_hours"`
	Status            string    `json:"status" gorm:"default:pending"`
	Notes             string    `json:"notes"`
	CreatedAt         time.Time `json:"created_at"`

	Asset       *Asset `json:"asset,omitempty" gorm:"foreignKey:AssetID"`
	Responsible *User  `json:"responsible,omitempty" gorm:"foreignKey:ResponsibleID"`
	User        *User  `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Items       []ReservationItem `json:"items,omitempty" gorm:"foreignKey:ReservationID"`
}

type ReservationItem struct {
	ID            uint    `json:"id" gorm:"primaryKey"`
	ReservationID uint    `json:"reservation_id" gorm:"not null"`
	Name          string  `json:"name" gorm:"not null"`
	Quantity      float64 `json:"quantity"`
	Unit          string  `json:"unit"`
	Notes         string  `json:"notes"`
}

// Type: preventive, corrective
// Status: scheduled, in_progress, completed, cancelled
type Maintenance struct {
	ID                   uint      `json:"id" gorm:"primaryKey"`
	AssetID              uint      `json:"asset_id" gorm:"not null"`
	Type                 string    `json:"type" gorm:"default:preventive"`
	Description          string    `json:"description"`
	ScheduledAt          time.Time `json:"scheduled_at"`
	HoursAtSchedule      float64   `json:"hours_at_schedule"`
	EstimatedDurationHrs float64   `json:"estimated_duration_hrs"`
	Status               string    `json:"status" gorm:"default:scheduled"`
	Notes                string    `json:"notes"`
	CreatedAt            time.Time `json:"created_at"`

	Asset *Asset `json:"asset,omitempty" gorm:"foreignKey:AssetID"`
}
