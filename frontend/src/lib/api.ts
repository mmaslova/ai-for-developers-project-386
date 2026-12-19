import type {
  Booking,
  CreateBookingRequest,
  CreateMeetingTypeRequest,
  Health,
  MeetingType,
} from "@/types";

const API_BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const api = {
  getHealth: () => request<Health>("/health"),

  listMeetingTypes: () => request<MeetingType[]>("/meeting-types"),

  createMeetingType: (payload: CreateMeetingTypeRequest) =>
    request<MeetingType>("/meeting-types", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listBookings: () => request<Booking[]>("/bookings"),

  createBooking: (payload: CreateBookingRequest) =>
    request<Booking>("/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
