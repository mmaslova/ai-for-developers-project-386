import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

function renderBookPage() {
  return render(
    <MemoryRouter initialEntries={["/book"]}>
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

describe("Страница записи", () => {
  it("загружает и показывает список типов встреч через SDK", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse([
        {
          id: "intro-call",
          name: "Созвон 30 минут",
          description: "Коротко обсудим задачу",
          durationMinutes: 30,
        },
        {
          id: "deep-dive",
          name: "Глубокий разбор",
          description: "Подробно разберём детали",
          durationMinutes: 90,
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderBookPage();

    expect(screen.getByRole("status")).toHaveTextContent("Загрузка типов встреч...");
    expect(await screen.findByText("Созвон 30 минут")).toBeInTheDocument();
    expect(screen.getByText("Коротко обсудим задачу")).toBeInTheDocument();
    expect(screen.getByText("30 мин")).toBeInTheDocument();
    expect(screen.getByText("Глубокий разбор")).toBeInTheDocument();
    expect(screen.getByText("Подробно разберём детали")).toBeInTheDocument();
    expect(screen.getByText("90 мин")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/meeting-types");
  });

  it("показывает пустое состояние, когда типов встреч нет", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    renderBookPage();

    expect(
      await screen.findByText(
        "Пока нет доступных типов встреч. Сначала владелец должен создать тип встречи.",
      ),
    ).toBeInTheDocument();
  });

  it("показывает ошибку загрузки из конверта ошибки API", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        jsonResponse(
          {
            error: {
              code: "internal_error",
              message: "Внутренняя ошибка сервера.",
            },
          },
          500,
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderBookPage();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Внутренняя ошибка сервера.");
    });
  });
});
