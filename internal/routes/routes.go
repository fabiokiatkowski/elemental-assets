package routes

import (
	"github.com/fabiokiatkowski/elemental-assets/internal/handlers"
	"github.com/fabiokiatkowski/elemental-assets/internal/middleware"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func Setup(db *gorm.DB) *gin.Engine {
	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: false,
	}))

	auth := &handlers.AuthHandler{DB: db}
	users := &handlers.UserHandler{DB: db}
	assets := &handlers.AssetHandler{DB: db}
	reservations := &handlers.ReservationHandler{DB: db}
	maintenance := &handlers.MaintenanceHandler{DB: db}
	dashboard := &handlers.DashboardHandler{DB: db}
	pilots := &handlers.PilotHandler{DB: db}
	flightLogs := &handlers.FlightLogHandler{DB: db}

	api := r.Group("/api")

	// Public
	api.POST("/auth/register", auth.Register)
	api.POST("/auth/login", auth.Login)

	// Protected
	protected := api.Group("/")
	protected.Use(middleware.Auth())
	{
		protected.GET("/auth/me", auth.Me)
		protected.GET("/dashboard/stats", dashboard.Stats)

		// Users
		protected.GET("/users", users.List)
		protected.POST("/users", middleware.RequireRole("admin", "responsible"), users.Create)
		protected.PUT("/users/:id", middleware.RequireRole("admin"), users.Update)
		protected.DELETE("/users/:id", middleware.RequireRole("admin"), users.Delete)
		protected.GET("/responsibles", users.GetResponsibles)

		// Assets
		protected.GET("/assets", assets.List)
		protected.GET("/assets/:id", assets.Get)
		protected.POST("/assets", middleware.RequireRole("admin"), assets.Create)
		protected.PUT("/assets/:id", middleware.RequireRole("admin"), assets.Update)
		protected.DELETE("/assets/:id", middleware.RequireRole("admin"), assets.Delete)
		protected.POST("/assets/:id/hours", middleware.RequireRole("admin"), assets.AddHours)

		// Reservations
		protected.GET("/reservations", reservations.List)
		protected.GET("/reservations/:id", reservations.Get)
		protected.POST("/reservations", reservations.Create)
		protected.PUT("/reservations/:id", reservations.Update)
		protected.DELETE("/reservations/:id", middleware.RequireRole("admin", "responsible"), reservations.Delete)
		protected.GET("/reservations/:id/items", reservations.ListItems)
		protected.POST("/reservations/:id/items", reservations.AddItem)
		protected.DELETE("/reservations/:id/items/:itemId", reservations.DeleteItem)

		// Maintenance
		protected.GET("/maintenance", maintenance.List)
		protected.GET("/maintenance/:id", maintenance.Get)
		protected.POST("/maintenance", middleware.RequireRole("admin"), maintenance.Create)
		protected.PUT("/maintenance/:id", middleware.RequireRole("admin"), maintenance.Update)
		protected.DELETE("/maintenance/:id", middleware.RequireRole("admin"), maintenance.Delete)
		protected.GET("/maintenance/alerts", maintenance.Alerts)

		// Pilots
		protected.GET("/pilots", pilots.List)
		protected.GET("/pilots/:id", pilots.Get)
		protected.POST("/pilots", middleware.RequireRole("admin", "responsible"), pilots.Create)
		protected.PUT("/pilots/:id", middleware.RequireRole("admin", "responsible"), pilots.Update)
		protected.DELETE("/pilots/:id", middleware.RequireRole("admin"), pilots.Delete)

		// Flight Logs
		protected.GET("/flight-logs", flightLogs.List)
		protected.GET("/flight-logs/:id", flightLogs.Get)
		protected.POST("/flight-logs", flightLogs.Create)
		protected.PUT("/flight-logs/:id", flightLogs.Update)
		protected.POST("/flight-logs/:id/submit", flightLogs.Submit)
		protected.DELETE("/flight-logs/:id", flightLogs.Delete)
	}

	return r
}
