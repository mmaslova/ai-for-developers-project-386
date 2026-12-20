package api

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"sync"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/mmaslova/ai-for-developers-project-386/internal/domain"
)

type Server struct {
	mu           sync.Mutex
	meetingTypes []domain.MeetingType
	bookings     []domain.Booking
	now          func() time.Time
}

// Option configures a Server.
type Option func(*Server)

// WithClock overrides the server clock (used by tests).
func WithClock(clock func() time.Time) Option {
	return func(s *Server) {
		s.now = clock
	}
}

func NewServer(opts ...Option) *Server {
	s := &Server{
		meetingTypes: make([]domain.MeetingType, 0),
		bookings:     make([]domain.Booking, 0),
		now:          time.Now,
	}
	for _, opt := range opts {
		opt(s)
	}
	return s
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

func (s *Server) findMeetingType(id string) (domain.MeetingType, bool) {
	for _, mt := range s.meetingTypes {
		if mt.ID == id {
			return mt, true
		}
	}
	return domain.MeetingType{}, false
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

func (s *Server) GetMeetingTypeSlots(w http.ResponseWriter, _ *http.Request, meetingTypeId string) {
	s.mu.Lock()
	mt, ok := s.findMeetingType(meetingTypeId)
	if !ok {
		s.mu.Unlock()
		writeError(w, http.StatusNotFound, MeetingTypeNotFound, "Тип встречи не найден.", nil)
		return
	}
	now := s.now()
	bookings := make([]domain.Booking, len(s.bookings))
	copy(bookings, s.bookings)
	s.mu.Unlock()

	days := domain.Availability(now, mt, bookings)
	dates := domain.BookingWindowDates(now)
	windowStart := dates[0]
	windowEnd := dates[len(dates)-1]

	respDays := make([]DaySlots, len(days))
	for i, day := range days {
		slots := make([]Slot, len(day.Slots))
		for j, slot := range day.Slots {
			status := Available
			if slot.Booked {
				status = Booked
			}
			slots[j] = Slot{
				StartAt: domain.ToMoscow(slot.StartAt),
				EndAt:   domain.ToMoscow(slot.EndAt),
				Status:  status,
			}
		}
		respDays[i] = DaySlots{
			Date:  openapi_types.Date{Time: day.Date},
			Slots: slots,
		}
	}

	writeJSON(w, http.StatusOK, SlotAvailability{
		MeetingTypeId: mt.ID,
		WindowStart:   openapi_types.Date{Time: windowStart},
		WindowEnd:     openapi_types.Date{Time: windowEnd},
		Timezone:      EuropeMoscow,
		Days:          respDays,
	})
}

func (s *Server) CreateBooking(w http.ResponseWriter, _ *http.Request) {
	writeInternalError(w)
}

func (s *Server) ListOwnerBookings(w http.ResponseWriter, _ *http.Request) {
	writeInternalError(w)
}
