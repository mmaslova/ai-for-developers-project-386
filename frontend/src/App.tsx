import { Navigate, Route, Routes } from "react-router-dom";

import { AppLayout } from "@/components/layout/app-layout";
import { BookPage } from "@/pages/book-page";
import { BookingsPage } from "@/pages/bookings-page";
import { HomePage } from "@/pages/home-page";
import { OwnerPage } from "@/pages/owner-page";

function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-2 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold">Страница не найдена</h1>
      <p className="text-muted-foreground">Проверьте адрес или вернитесь на главную.</p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="owner" element={<OwnerPage />} />
        <Route path="book" element={<BookPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
