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

// LicenseType: PPL, CPL, ATPL, PLA (piloto de linha aérea), PCH (helicóptero)
type Pilot struct {
	ID            uint      `json:"id" gorm:"primaryKey"`
	CompanyID     uint      `json:"company_id" gorm:"not null"`
	Name          string    `json:"name" gorm:"not null"`
	Email         string    `json:"email"`
	Phone         string    `json:"phone"`
	LicenseNumber string    `json:"license_number"`
	LicenseType   string    `json:"license_type"`
	LicenseExpiry time.Time `json:"license_expiry"`
	TotalHours    float64   `json:"total_hours" gorm:"default:0"`
	Active        bool      `json:"active" gorm:"default:true"`
	Notes         string    `json:"notes"`
	CreatedAt     time.Time `json:"created_at"`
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
	TotalCycles  int     `json:"total_cycles" gorm:"default:0"` // pousos/partidas
	Status       string  `json:"status" gorm:"default:active"`
	Notes        string  `json:"notes"`
	CreatedAt    time.Time `json:"created_at"`

	MaintenanceIntervalHours  float64 `json:"maintenance_interval_hours" gorm:"default:100"`
	MaintenanceIntervalCycles int     `json:"maintenance_interval_cycles" gorm:"default:0"`
}

// Status: pending, confirmed, completed, cancelled
type Reservation struct {
	ID                uint      `json:"id" gorm:"primaryKey"`
	CompanyID         uint      `json:"company_id" gorm:"not null"`
	AssetID           uint      `json:"asset_id" gorm:"not null"`
	ResponsibleID     uint      `json:"responsible_id" gorm:"not null"`
	UserID            uint      `json:"user_id"`
	PilotID           *uint     `json:"pilot_id,omitempty"`
	StartDatetime     time.Time `json:"start_datetime" gorm:"not null"`
	EndDatetime       time.Time `json:"end_datetime" gorm:"not null"`
	DepartureLocation string    `json:"departure_location"`
	Destination       string    `json:"destination"`
	UsageHours        float64   `json:"usage_hours"`
	Status            string    `json:"status" gorm:"default:pending"`
	Notes             string    `json:"notes"`
	CreatedAt         time.Time `json:"created_at"`

	Asset       *Asset  `json:"asset,omitempty" gorm:"foreignKey:AssetID;references:ID"`
	Responsible *User   `json:"responsible,omitempty" gorm:"foreignKey:ResponsibleID;references:ID"`
	User        *User   `json:"user,omitempty" gorm:"foreignKey:UserID;references:ID"`
	Pilot       *Pilot  `json:"pilot,omitempty" gorm:"foreignKey:PilotID;references:ID"`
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

// Status: draft, submitted
type FlightLog struct {
	ID            uint   `json:"id" gorm:"primaryKey"`
	CompanyID     uint   `json:"company_id" gorm:"not null"`
	AssetID       uint   `json:"asset_id" gorm:"not null"`
	PilotID       uint   `json:"pilot_id" gorm:"not null"`
	ReservationID *uint  `json:"reservation_id,omitempty"`

	// Horímetro (Hobbs)
	HobbsStart float64 `json:"hobbs_start"`
	HobbsEnd   float64 `json:"hobbs_end"`
	FlightHours float64 `json:"flight_hours"` // calculado: HobbsEnd - HobbsStart

	// Ciclos
	Landings     int `json:"landings"`      // pousos
	EngineStarts int `json:"engine_starts"` // partidas de motor

	// Consumíveis
	FuelConsumed float64 `json:"fuel_consumed"` // litros
	OilConsumed  float64 `json:"oil_consumed"`  // litros

	// Condições
	DepartureWeather string `json:"departure_weather"` // VMC, IMC, noturno
	ArrivalWeather   string `json:"arrival_weather"`

	// Manutenção
	Anomalies        string `json:"anomalies"`         // anomalias observadas
	MaintenanceNotes string `json:"maintenance_notes"` // observações p/ manutenção
	EngineVibration  string `json:"engine_vibration"`  // normal, elevada, anormal
	HydraulicLevel   string `json:"hydraulic_level"`   // normal, baixo, crítico
	OilPressure      string `json:"oil_pressure"`      // normal, baixa, alta

	Status    string    `json:"status" gorm:"default:draft"`
	Notes     string    `json:"notes"`
	CreatedAt time.Time `json:"created_at"`

	Asset       *Asset       `json:"asset,omitempty" gorm:"foreignKey:AssetID"`
	Pilot       *Pilot       `json:"pilot,omitempty" gorm:"foreignKey:PilotID"`
	Reservation *Reservation `json:"reservation,omitempty" gorm:"foreignKey:ReservationID"`
}
