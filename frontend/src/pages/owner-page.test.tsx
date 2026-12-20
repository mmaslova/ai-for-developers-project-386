import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

function renderOwnerPage() {
  return render(
    <MemoryRouter initialEntries={["/owner"]}>
      <App />
    </MemoryRouter>,
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Страница владельца", () => {
  it("отправляет id и обновляет список после успешного создания", async () => {
    let created = false;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/owner/bookings")) {
        return Promise.resolve(jsonResponse([]));
      }
      if (url.endsWith("/api/meeting-types") && init?.method === "POST") {
        const payload = JSON.parse(String(init.body)) as Record<string, unknown>;
        expect(payload).toEqual({
          id: "intro-call",
          name: "Знакомство",
          description: "Короткий звонок",
          durationMinutes: 30,
        });
        created = true;
        return Promise.resolve(
          jsonResponse(
            {
              id: "intro-call",
              name: "Знакомство",
              description: "Короткий звонок",
              durationMinutes: 30,
            },
            201,
          ),
        );
      }
      if (url.endsWith("/api/meeting-types")) {
        return Promise.resolve(
          jsonResponse(
            created
              ? [
                  {
                    id: "intro-call",
                    name: "Знакомство",
                    description: "Короткий звонок",
                    durationMinutes: 30,
                  },
                ]
              : [],
          ),
        );
      }
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderOwnerPage();

    expect(await screen.findByText("Пока нет типов встреч.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Идентификатор"), {
      target: { value: "intro-call" },
    });
    fireEvent.change(screen.getByLabelText("Название"), {
      target: { value: "Знакомство" },
    });
    fireEvent.change(screen.getByLabelText("Описание"), {
      target: { value: "Короткий звонок" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    expect(await screen.findByText(/intro-call/)).toBeInTheDocument();
    expect(screen.getByText("Знакомство")).toBeInTheDocument();
    expect(screen.queryByText("Пока нет типов встреч.")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Идентификатор")).toHaveValue("");
    expect(screen.queryByRole("button", { name: /редакт|удал/i })).not.toBeInTheDocument();
  });

  it("показывает ошибки валидации сервера под соответствующими полями", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/owner/bookings")) {
        return Promise.resolve(jsonResponse([]));
      }
      if (url.endsWith("/api/meeting-types") && init?.method === "POST") {
        return Promise.resolve(
          jsonResponse(
            {
              error: {
                code: "validation_error",
                message: "Проверьте заполнение полей.",
                fieldErrors: {
                  id: "Идентификатор: латинские буквы, цифры, «-» или «_».",
                  name: "Укажите название типа встречи.",
                  description: "Укажите описание типа встречи.",
                  durationMinutes: "Длительность должна быть не больше 540 минут.",
                },
              },
            },
            400,
          ),
        );
      }
      if (url.endsWith("/api/meeting-types")) {
        return Promise.resolve(jsonResponse([]));
      }
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderOwnerPage();
    expect(await screen.findByText("Пока нет типов встреч.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Идентификатор"), { target: { value: "bad id" } });
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Имя" } });
    fireEvent.change(screen.getByLabelText("Описание"), { target: { value: "Описание" } });
    fireEvent.change(screen.getByLabelText("Длительность (минуты)"), {
      target: { value: "541" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    expect(
      await screen.findByText("Идентификатор: латинские буквы, цифры, «-» или «_»."),
    ).toBeInTheDocument();
    expect(screen.getByText("Укажите название типа встречи.")).toBeInTheDocument();
    expect(screen.getByText("Укажите описание типа встречи.")).toBeInTheDocument();
    expect(screen.getByText("Длительность должна быть не больше 540 минут.")).toBeInTheDocument();
    expect(screen.getByLabelText("Идентификатор")).toHaveAttribute("aria-invalid", "true");
  });

  it("показывает ошибку дубликата id под полем id", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/owner/bookings")) {
        return Promise.resolve(jsonResponse([]));
      }
      if (url.endsWith("/api/meeting-types") && init?.method === "POST") {
        return Promise.resolve(
          jsonResponse(
            {
              error: {
                code: "meeting_type_exists",
                message: "Тип встречи с таким идентификатором уже существует.",
                fieldErrors: { id: "Такой идентификатор уже занят." },
              },
            },
            409,
          ),
        );
      }
      if (url.endsWith("/api/meeting-types")) {
        return Promise.resolve(jsonResponse([]));
      }
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderOwnerPage();
    expect(await screen.findByText("Пока нет типов встреч.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Идентификатор"), {
      target: { value: "intro-call" },
    });
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Имя" } });
    fireEvent.change(screen.getByLabelText("Описание"), { target: { value: "Описание" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    await waitFor(() => {
      expect(screen.getByText("Такой идентификатор уже занят.")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Тип встречи с таким идентификатором уже существует."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Идентификатор")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Пока нет типов встреч.")).toBeInTheDocument();
  });
});
