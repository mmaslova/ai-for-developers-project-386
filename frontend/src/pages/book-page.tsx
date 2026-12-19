import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { Booking, MeetingType } from "@/types";

const emptyForm = {
  meetingTypeId: "",
  guestName: "",
  startAt: "",
};

function toIsoString(localDateTime: string) {
  return new Date(localDateTime).toISOString();
}

export function BookPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const types = await api.listMeetingTypes();
        setMeetingTypes(types);
        if (types.length > 0) {
          setForm((prev) => ({ ...prev, meetingTypeId: prev.meetingTypeId || types[0].id }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Не удалось загрузить типы встреч");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setCreatedBooking(null);
    try {
      const booking = await api.createBooking({
        meetingTypeId: form.meetingTypeId,
        guestName: form.guestName.trim(),
        startAt: toIsoString(form.startAt),
      });
      setCreatedBooking(booking);
      setForm((prev) => ({ ...prev, guestName: "", startAt: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось создать запись");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedType = meetingTypes.find((mt) => mt.id === form.meetingTypeId);

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Запись на звонок</h1>
        <p className="text-muted-foreground">
          Выберите тип встречи и укажите удобное время. Регистрация не требуется.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {createdBooking ? (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4" />
            Запись создана
          </div>
          <p className="mt-1 text-green-800">
            Время: {new Date(createdBooking.startAt).toLocaleString("ru-RU")} —{" "}
            {new Date(createdBooking.endAt).toLocaleString("ru-RU")}
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Новая запись</CardTitle>
            <CardDescription>
              Каркас формы бронирования. Проверка доступности слотов будет подключена к API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Загрузка типов встреч...</p>
            ) : meetingTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Пока нет доступных типов встреч. Сначала владелец должен создать тип встречи.
              </p>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="meetingType">Тип встречи</Label>
                  <select
                    id="meetingType"
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={form.meetingTypeId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, meetingTypeId: e.target.value }))
                    }
                    required
                  >
                    {meetingTypes.map((mt) => (
                      <option key={mt.id} value={mt.id}>
                        {mt.name} ({mt.durationMinutes} мин)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="guestName">Ваше имя</Label>
                  <Input
                    id="guestName"
                    value={form.guestName}
                    onChange={(e) => setForm((prev) => ({ ...prev, guestName: e.target.value }))}
                    placeholder="Иван Иванов"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="startAt">Дата и время начала</Label>
                  <Input
                    id="startAt"
                    type="datetime-local"
                    value={form.startAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, startAt: e.target.value }))}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Окно записи: ближайшие 14 дней, 09:00–18:00 (Москва). Слот длится столько,
                    сколько выбранный тип встречи.
                  </p>
                </div>

                <Button type="submit" disabled={submitting}>
                  {submitting ? "Отправка..." : "Записаться"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Выбранный тип</CardTitle>
            <CardDescription>Информация о встрече.</CardDescription>
          </CardHeader>
          <CardContent>
            {selectedType ? (
              <div className="space-y-3">
                <div>
                  <div className="font-medium">{selectedType.name}</div>
                  <div className="text-sm text-muted-foreground">
                    Длительность: {selectedType.durationMinutes} мин
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{selectedType.description}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Выберите тип встречи.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
