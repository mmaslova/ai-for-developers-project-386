import { useEffect, useState } from "react";

import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { MeetingType } from "@/types";

export function BookPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const types = await api.listMeetingTypes();
        if (cancelled) return;
        setMeetingTypes(types);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Не удалось загрузить типы встреч");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Запись на звонок</h1>
        <p className="text-muted-foreground">
          Выберите подходящий тип встречи. Регистрация не требуется.
        </p>
      </div>

      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Загрузка типов встреч...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : meetingTypes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Пока нет доступных типов встреч. Сначала владелец должен создать тип встречи.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {meetingTypes.map((meetingType) => (
            <li key={meetingType.id}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>
                    <h2 className="text-base font-semibold">{meetingType.name}</h2>
                  </CardTitle>
                  <CardDescription>{meetingType.durationMinutes} мин</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{meetingType.description}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
