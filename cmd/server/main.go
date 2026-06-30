package main

import (
	"log"

	"github.com/fabiokiatkowski/elemental-assets/internal/models"
	"github.com/fabiokiatkowski/elemental-assets/internal/routes"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func main() {
	db, err := gorm.Open(sqlite.Open("elemental.db"), &gorm.Config{})
	if err != nil {
		log.Fatal("failed to connect to database:", err)
	}

	if err := db.AutoMigrate(
		&models.Company{},
		&models.User{},
		&models.Pilot{},
		&models.Asset{},
		&models.Reservation{},
		&models.ReservationItem{},
		&models.Maintenance{},
		&models.FlightLog{},
	); err != nil {
		log.Fatal("failed to migrate:", err)
	}

	r := routes.Setup(db)
	log.Println("Server running on :8080")
	log.Fatal(r.Run(":8080"))
}
