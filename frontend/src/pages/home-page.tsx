import { ArrowRight, CalendarClock, Clock3, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    title: "Типы встреч",
    description: "Владелец задаёт название, описание и длительность встречи.",
    icon: Clock3,
  },
  {
    title: "Публичная запись",
    description: "Гость выбирает тип встречи и свободный слот без регистрации.",
    icon: CalendarClock,
  },
  {
    title: "Без пересечений",
    description: "Одно и то же время нельзя занять дважды, даже разными типами встреч.",
    icon: ShieldCheck,
  },
];

export function HomePage() {
  return (
    <div className="space-y-10">
      <section className="space-y-4 py-4">
        <p className="text-sm font-medium text-muted-foreground">Сервис бронирования звонков</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Публикуйте доступное время и принимайте записи на звонки
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Каркас приложения: владелец создаёт типы встреч, гость бронирует слот, а запись появляется
          в общем списке владельца.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/book">
              Записаться <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/owner">Страница владельца</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <feature.icon className="mb-2 size-5 text-muted-foreground" />
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Ограничения MVP</CardTitle>
          <CardDescription>Зафиксированы в спецификации проекта.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <ul className="list-disc space-y-2 pl-5">
            <li>Нет авторизации, личных кабинетов и интеграций с внешними календарями.</li>
            <li>Владелец один и задан заранее.</li>
            <li>Окно записи — 14 календарных дней, часы работы 09:00–18:00 (Москва).</li>
            <li>Данные хранятся в памяти процесса — перезапуск сбрасывает записи.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
