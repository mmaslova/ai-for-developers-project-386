export type MeetingType = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
};

export type Booking = {
  id: string;
  meetingTypeId: string;
  guestName: string;
  startAt: string;
  endAt: string;
};

export type CreateMeetingTypeRequest = {
  name: string;
  description: string;
  durationMinutes: number;
};

export type CreateBookingRequest = {
  meetingTypeId: string;
  guestName: string;
  startAt: string;
};

export type Health = {
  status: string;
};
