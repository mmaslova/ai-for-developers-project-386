import { useEffect, useRef, useState } from "react";

import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { MeetingType, SlotAvailability } from "@/types";

function formatTime(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  }).format(new Date(value));
}

function formatDayLabel(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utcDate);
}

export function BookPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [typesError, setTypesError] = useState<string | null>(null);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [availability, setAvailability] = useState<SlotAvailability | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const slotsRequestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadingTypes(true);
      setTypesError(null);
      try {
        const types = await api.listMeetingTypes();
        if (cancelled) return;
        setMeetingTypes(types);
      } catch (err) {
        if (cancelled) return;
        setTypesError(err instanceof Error ? err.message : "Не удалось загрузить типы встреч");
      } finally {
        if (!cancelled) setLoadingTypes(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadSlots(meetingTypeId: string) {
    const requestId = slotsRequestRef.current + 1;
    slotsRequestRef.current = requestId;
    setLoadingSlots(true);
    setSlotsError(null);
    try {
      const data = await api.getMeetingTypeSlots(meetingTypeId);
      if (slotsRequestRef.current !== requestId) return;
      setAvailability(data);
      const firstAvailableDay = data.days.find((day) =>
        day.slots.some((slot) => slot.status === "available"),
      );
      setSelectedDate(firstAvailableDay?.date ?? data.days[0]?.date ?? null);
    } catch (err) {
      if (slotsRequestRef.current !== requestId) return;
      setAvailability(null);
      setSelectedDate(null);
      setSlotsError(err instanceof Error ? err.message : "Не удалось загрузить слоты");
    } finally {
      if (slotsRequestRef.current === requestId) setLoadingSlots(false);
    }
  }

  function handleSelectType(meetingTypeId: string) {
    setSelectedTypeId(meetingTypeId);
    setAvailability(null);
    setSelectedDate(null);
    setSlotsError(null);
    void loadSlots(meetingTypeId);
  }

  const selectedDay =
    availability?.days.find((day) => day.date === selectedDate) ?? availability?.days[0] ?? null;

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Запись на звонок</h1>
        <p className="text-muted-foreground">
          Выберите подходящий тип встречи. Регистрация не требуется.
        </p>
      </div>

      <section className="space-y-3" aria-labelledby="meeting-type-heading">
        <h2 id="meeting-type-heading" className="text-lg font-semibold">
          1. Выберите тип встречи
        </h2>
        {loadingTypes ? (
          <p role="status" className="text-sm text-muted-foreground">
            Загрузка типов встреч...
          </p>
        ) : typesError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {typesError}
          </div>
        ) : meetingTypes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Пока нет доступных типов встреч. Сначала владелец должен создать тип встречи.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {meetingTypes.map((meetingType) => {
              const isSelected = meetingType.id === selectedTypeId;
              return (
                <li key={meetingType.id}>
                  <button
                    type="button"
                    className="h-full w-full text-left"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectType(meetingType.id)}
                  >
                    <Card
                      className={
                        isSelected
                          ? "h-full cursor-pointer border-primary ring-2 ring-primary/30"
                          : "h-full cursor-pointer transition-colors hover:border-primary/50"
                      }
                    >
                      <CardHeader>
                        <CardTitle>
                          <h3 className="text-base font-semibold">{meetingType.name}</h3>
                        </CardTitle>
                        <CardDescription>{meetingType.durationMinutes} мин</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{meetingType.description}</p>
                      </CardContent>
                    </Card>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {selectedTypeId ? (
        <section className="space-y-3" aria-labelledby="slots-heading">
          <h2 id="slots-heading" className="text-lg font-semibold">
            2. Выберите день и время
          </h2>
          {loadingSlots ? (
            <p role="status" className="text-sm text-muted-foreground">
              Загрузка слотов...
            </p>
          ) : slotsError ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {slotsError}
            </div>
          ) : availability ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {availability.days.map((day) => {
                  const isSelected = day.date === selectedDay?.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      aria-label={`${day.date}: ${formatDayLabel(day.date)}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedDate(day.date)}
                      className={
                        isSelected
                          ? "rounded-md border border-primary bg-primary/10 px-3 py-2 text-sm font-medium"
                          : "rounded-md border px-3 py-2 text-sm transition-colors hover:border-primary/50"
                      }
                    >
                      <span className="block">{formatDayLabel(day.date)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {day.slots.length > 0 ? `${day.slots.length} слотов` : "нет слотов"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedDay ? (
                <div className="space-y-3">
                  <h3 className="text-base font-medium">
                    Слоты на {formatDayLabel(selectedDay.date)}
                  </h3>
                  {selectedDay.slots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">На этот день нет слотов.</p>
                  ) : (
                    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {selectedDay.slots.map((slot) => {
                        const booked = slot.status === "booked";
                        return (
                          <li key={slot.startAt}>
                            <button
                              type="button"
                              disabled={booked}
                              aria-label={`${formatTime(slot.startAt)}–${formatTime(slot.endAt)}${booked ? ", занято" : ""}`}
                              className={
                                booked
                                  ? "w-full cursor-not-allowed rounded-md border px-3 py-2 text-sm text-muted-foreground line-through opacity-60"
                                  : "w-full rounded-md border px-3 py-2 text-sm transition-colors hover:border-primary hover:bg-primary/5"
                              }
                            >
                              {formatTime(slot.startAt)}–{formatTime(slot.endAt)}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Выберите тип встречи, чтобы увидеть доступные слоты.
        </p>
      )}
    </PageContainer>
  );
}
