import { useEffect, useRef, useState } from "react";
import { CalendarPlus2, RefreshCw } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import type { MeetingType, OwnerBooking } from "@/types";

const emptyForm = {
  id: "",
  name: "",
  description: "",
  durationMinutes: "30",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Moscow",
  }).format(date);
}

export function OwnerPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [bookings, setBookings] = useState<OwnerBooking[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [typesError, setTypesError] = useState<string | null>(null);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const mountedRef = useRef(true);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    const serverField = field === "durationMinutes" ? "durationMinutes" : field;
    setFieldErrors((prev) => {
      if (!(serverField in prev)) return prev;
      const next = { ...prev };
      delete next[serverField];
      return next;
    });
  }

  async function fetchMeetingTypes() {
    try {
      const types = await api.listMeetingTypes();
      if (!mountedRef.current) return;
      setMeetingTypes(types);
    } catch (err) {
      if (!mountedRef.current) return;
      setTypesError(err instanceof Error ? err.message : "Не удалось загрузить типы встреч");
    } finally {
      if (mountedRef.current) setLoadingTypes(false);
    }
  }

  async function fetchBookings() {
    try {
      const upcoming = await api.listOwnerBookings();
      if (!mountedRef.current) return;
      setBookings(upcoming);
    } catch (err) {
      if (!mountedRef.current) return;
      setBookingsError(err instanceof Error ? err.message : "Не удалось загрузить записи");
    } finally {
      if (mountedRef.current) setLoadingBookings(false);
    }
  }

  function reloadMeetingTypes() {
    setLoadingTypes(true);
    setTypesError(null);
    void fetchMeetingTypes();
  }

  function reloadBookings() {
    setLoadingBookings(true);
    setBookingsError(null);
    void fetchBookings();
  }

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    async function loadTypes() {
      try {
        const types = await api.listMeetingTypes();
        if (cancelled || !mountedRef.current) return;
        setMeetingTypes(types);
      } catch (err) {
        if (cancelled || !mountedRef.current) return;
        setTypesError(err instanceof Error ? err.message : "Не удалось загрузить типы встреч");
      } finally {
        if (!cancelled && mountedRef.current) setLoadingTypes(false);
      }
    }

    async function loadBookingsOnce() {
      try {
        const upcoming = await api.listOwnerBookings();
        if (cancelled || !mountedRef.current) return;
        setBookings(upcoming);
      } catch (err) {
        if (cancelled || !mountedRef.current) return;
        setBookingsError(err instanceof Error ? err.message : "Не удалось загрузить записи");
      } finally {
        if (!cancelled && mountedRef.current) setLoadingBookings(false);
      }
    }

    void loadTypes();
    void loadBookingsOnce();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, []);

  async function handleCreateMeetingType(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await api.createMeetingType({
        id: form.id.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        durationMinutes: Number(form.durationMinutes),
      });
      setForm(emptyForm);
      setLoadingTypes(true);
      setTypesError(null);
      setLoadingBookings(true);
      setBookingsError(null);
      await Promise.all([fetchMeetingTypes(), fetchBookings()]);
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors ?? {});
      }
      setError(err instanceof Error ? err.message : "Не удалось создать тип встречи");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Владелец календаря</h1>
          <p className="text-muted-foreground">
            Создавайте типы встреч и просматривайте предстоящие записи.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            reloadMeetingTypes();
            reloadBookings();
          }}
          disabled={loadingTypes || loadingBookings}
        >
          <RefreshCw className="size-4" />
          Обновить
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Новый тип встречи</CardTitle>
            <CardDescription>Название, описание и длительность слота.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleCreateMeetingType}>
              <div className="space-y-2">
                <Label htmlFor="id">Идентификатор</Label>
                <Input
                  id="id"
                  value={form.id}
                  onChange={(e) => updateField("id", e.target.value)}
                  placeholder="intro-call"
                  aria-invalid={Boolean(fieldErrors.id)}
                  aria-describedby={fieldErrors.id ? "id-error" : undefined}
                  required
                />
                {fieldErrors.id ? (
                  <p id="id-error" className="text-sm text-destructive">
                    {fieldErrors.id}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Название</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Созвон на 30 минут"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "name-error" : undefined}
                  required
                />
                {fieldErrors.name ? (
                  <p id="name-error" className="text-sm text-destructive">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Коротко о формате встречи"
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? "description-error" : undefined}
                  required
                />
                {fieldErrors.description ? (
                  <p id="description-error" className="text-sm text-destructive">
                    {fieldErrors.description}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Длительность (минуты)</Label>
                <Input
                  id="duration"
                  type="number"
                  min={1}
                  value={form.durationMinutes}
                  onChange={(e) => updateField("durationMinutes", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.durationMinutes)}
                  aria-describedby={fieldErrors.durationMinutes ? "duration-error" : undefined}
                  required
                />
                {fieldErrors.durationMinutes ? (
                  <p id="duration-error" className="text-sm text-destructive">
                    {fieldErrors.durationMinutes}
                  </p>
                ) : null}
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                <CalendarPlus2 className="size-4" />
                {submitting ? "Создание..." : "Создать тип встречи"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Типы встреч</CardTitle>
              <CardDescription>Доступные варианты, которые видит гость.</CardDescription>
            </CardHeader>
            <CardContent>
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
                <p className="text-sm text-muted-foreground">Пока нет типов встреч.</p>
              ) : (
                <div className="space-y-3">
                  {meetingTypes.map((mt) => (
                    <div key={mt.id} className="rounded-lg border p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="font-medium">{mt.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {mt.durationMinutes} мин
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">id: {mt.id}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{mt.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Предстоящие записи</CardTitle>
              <CardDescription>
                Общий список встреч всех типов. Время указано по Москве.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingBookings ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Загрузка записей...
                </p>
              ) : bookingsError ? (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  {bookingsError}
                </div>
              ) : bookings.length === 0 ? (
                <p className="text-sm text-muted-foreground">Пока нет записей.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => (
                    <div key={booking.id} className="rounded-lg border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-medium">{booking.meetingTypeName}</div>
                        <div className="text-sm text-muted-foreground">
                          {booking.durationMinutes} мин
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Начало: {formatDateTime(booking.startAt)} (Москва)
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Окончание: {formatDateTime(booking.endAt)} (Москва)
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Создана: {formatDateTime(booking.createdAt)} (Москва)
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Гость: {booking.guestName} ({booking.guestEmail})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
