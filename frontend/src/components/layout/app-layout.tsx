import { CalendarCheck2 } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";

import { cn } from "@/lib/utils";

const navItems = [
  { to: "/book", label: "Записаться" },
  { to: "/bookings", label: "Предстоящие записи" },
];

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CalendarCheck2 className="size-5 text-orange-500" />
            <span>Calendar</span>
          </Link>
          <nav className="flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm",
                    isActive
                      ? "bg-sky-50 text-slate-900"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Учебный проект: сервис бронирования звонков (Go + React).</span>
          <Link
            to="/owner"
            className="font-medium text-slate-600 underline-offset-4 hover:text-orange-600 hover:underline"
          >
            Для владельца
          </Link>
        </div>
      </footer>
    </div>
  );
}
