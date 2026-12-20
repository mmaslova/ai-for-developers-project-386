package api

import (
	"encoding/json"
	"net/http"
	"sync"
)

type Server struct {
	mu           sync.Mutex
	meetingTypes []MeetingType
}

func NewServer() *Server {
	return &Server{
		meetingTypes: make([]MeetingType, 0),
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code ErrorCode, message string) {
	writeJSON(w, status, ErrorResponse{
		Error: ErrorDetail{
			Code:    code,
			Message: message,
		},
	})
}

func writeInternalError(w http.ResponseWriter) {
	writeError(w, http.StatusInternalServerError, InternalError, "Внутренняя ошибка сервера.")
}

func readJSON(r *http.Request, dst any) error {
	defer func() { _ = r.Body.Close() }()
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	return dec.Decode(dst)
}

func (s *Server) GetHealth(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, Health{Status: "ok"})
}

func (s *Server) ListMeetingTypes(w http.ResponseWriter, _ *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()

	out := make([]MeetingType, len(s.meetingTypes))
	copy(out, s.meetingTypes)
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) CreateMeetingType(w http.ResponseWriter, r *http.Request) {
	var req CreateMeetingTypeRequest
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, ValidationError, "Некорректный JSON в теле запроса.")
		return
	}

	s.mu.Lock()
	mt := MeetingType(req)
	s.meetingTypes = append(s.meetingTypes, mt)
	s.mu.Unlock()

	writeJSON(w, http.StatusCreated, mt)
}

func (s *Server) GetMeetingTypeSlots(w http.ResponseWriter, _ *http.Request, _ string) {
	writeInternalError(w)
}

func (s *Server) CreateBooking(w http.ResponseWriter, _ *http.Request) {
	writeInternalError(w)
}

func (s *Server) ListOwnerBookings(w http.ResponseWriter, _ *http.Request) {
	writeInternalError(w)
}
