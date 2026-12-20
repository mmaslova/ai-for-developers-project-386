package api

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"sync"

	"github.com/mmaslova/ai-for-developers-project-386/internal/domain"
)

type Server struct {
	mu           sync.Mutex
	meetingTypes []domain.MeetingType
}

func NewServer() *Server {
	return &Server{
		meetingTypes: make([]domain.MeetingType, 0),
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code ErrorCode, message string, fieldErrors map[string]string) {
	detail := ErrorDetail{
		Code:    code,
		Message: message,
	}
	if len(fieldErrors) > 0 {
		detail.FieldErrors = &fieldErrors
	}
	writeJSON(w, status, ErrorResponse{Error: detail})
}

func writeInternalError(w http.ResponseWriter) {
	writeError(w, http.StatusInternalServerError, InternalError, "Внутренняя ошибка сервера.", nil)
}

func errorResponse(code ErrorCode, message string, fieldErrors map[string]string) ErrorResponse {
	detail := ErrorDetail{
		Code:    code,
		Message: message,
	}
	if len(fieldErrors) > 0 {
		detail.FieldErrors = &fieldErrors
	}
	return ErrorResponse{Error: detail}
}

func readJSON(r *http.Request, dst any) error {
	defer func() { _ = r.Body.Close() }()
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return err
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return errors.New("unexpected trailing data")
	}
	return nil
}

func meetingTypeFromDomain(mt domain.MeetingType) MeetingType {
	return MeetingType{
		Id:              mt.ID,
		Name:            mt.Name,
		Description:     mt.Description,
		DurationMinutes: int32(mt.DurationMinutes),
	}
}

func (s *Server) meetingTypeExists(id string) bool {
	for _, mt := range s.meetingTypes {
		if mt.ID == id {
			return true
		}
	}
	return false
}

func (s *Server) GetHealth(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, Health{Status: "ok"})
}

func (s *Server) ListMeetingTypes(w http.ResponseWriter, _ *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()

	out := make([]MeetingType, len(s.meetingTypes))
	for i, mt := range s.meetingTypes {
		out[i] = meetingTypeFromDomain(mt)
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) CreateMeetingType(w http.ResponseWriter, r *http.Request) {
	var req CreateMeetingTypeRequest
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, ValidationError, "Некорректный JSON в теле запроса.", nil)
		return
	}

	mt, fieldErrors := domain.ValidateMeetingType(domain.MeetingTypeInput{
		ID:              req.Id,
		Name:            req.Name,
		Description:     req.Description,
		DurationMinutes: int(req.DurationMinutes),
	})
	if len(fieldErrors) > 0 {
		writeError(w, http.StatusBadRequest, ValidationError, "Проверьте заполнение полей.", fieldErrors)
		return
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	if s.meetingTypeExists(mt.ID) {
		writeError(w, http.StatusConflict, MeetingTypeExists, "Тип встречи с таким идентификатором уже существует.", map[string]string{
			"id": "Тип встречи с таким идентификатором уже существует.",
		})
		return
	}

	s.meetingTypes = append(s.meetingTypes, mt)
	writeJSON(w, http.StatusCreated, meetingTypeFromDomain(mt))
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
