package main

import (
	"log"
	"net/http"
	"os"

	"github.com/mmaslova/ai-for-developers-project-386/internal/api"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	server := api.NewServer()
	mux := http.NewServeMux()
	h := api.HandlerFromMux(server, mux)

	addr := ":" + port
	log.Printf("listening on %s", addr)
	if err := http.ListenAndServe(addr, h); err != nil {
		log.Fatal(err)
	}
}
