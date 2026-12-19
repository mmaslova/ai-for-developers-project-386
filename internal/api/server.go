package api

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

type Server struct {
	mu           sync.Mutex
	meetingTypes []MeetingType
	bookings     []Booking
	nextID       int
}

func NewServer() *Server {
	return &Server{
		meetingTypes: make([]MeetingType, 0),
		bookings:     make([]Booking, 0),
	}
}

func (s *Server) newID(prefix string) string {
	s.nextID++
	return prefix + "-" + time.Now().UTC().Format("20060102150405") + "-" + itoa(s.nextID)
}

func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		buf[i] = '-'
	}
	return string(buf[i:])
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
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
		http.Error(w, "invalid JSON body: "+err.Error(), http.StatusBadRequest)
		return
	}
	if req.Name == "" || req.Description == "" || req.DurationMinutes < 1 {
		http.Error(w, "name, description and durationMinutes (>=1) are required", http.StatusBadRequest)
		return
	}

	s.mu.Lock()
	mt := MeetingType{
		Id:              s.newID("mt"),
		Name:            req.Name,
		Description:     req.Description,
		DurationMinutes: req.DurationMinutes,
	}
	s.meetingTypes = append(s.meetingTypes, mt)
	s.mu.Unlock()

	writeJSON(w, http.StatusCreated, mt)
}

func (s *Server) ListBookings(w http.ResponseWriter, _ *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Booking, len(s.bookings))
	copy(out, s.bookings)
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) CreateBooking(w http.ResponseWriter, r *http.Request) {
	var req CreateBookingRequest
	if err := readJSON(r, &req); err != nil {
		http.Error(w, "invalid JSON body: "+err.Error(), http.StatusBadRequest)
		return
	}
	if req.MeetingTypeId == "" || req.GuestName == "" || req.StartAt.IsZero() {
		http.Error(w, "meetingTypeId, guestName and startAt are required", http.StatusBadRequest)
		return
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	var duration int
	found := false
	for _, mt := range s.meetingTypes {
		if mt.Id == req.MeetingTypeId {
			duration = mt.DurationMinutes
			found = true
			break
		}
	}
	if !found {
		http.Error(w, "meeting type not found", http.StatusBadRequest)
		return
	}

	start := req.StartAt
	end := start.Add(time.Duration(duration) * time.Minute)
	for _, b := range s.bookings {
		if intervalsOverlap(start, end, b.StartAt, b.EndAt) {
			http.Error(w, "time slot is already booked", http.StatusConflict)
			return
		}
	}

	booking := Booking{
		Id:            s.newID("bk"),
		MeetingTypeId: req.MeetingTypeId,
		GuestName:     req.GuestName,
		StartAt:       start,
		EndAt:         end,
	}
	s.bookings = append(s.bookings, booking)
	writeJSON(w, http.StatusCreated, booking)
}

func intervalsOverlap(aStart, aEnd, bStart, bEnd time.Time) bool {
	return aStart.Before(bEnd) && bStart.Before(aEnd)
}
