import { Link } from "react-router-dom";

import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <PageContainer className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-10 text-center shadow-[0_14px_40px_rgba(30,64,175,0.08)]">
        <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-orange-600 text-2xl font-extrabold tracking-tight text-white shadow-sm">
          404
        </span>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900">
          Страница не найдена
        </h1>
        <p className="mt-2 text-sm text-slate-500">Проверьте адрес или вернитесь на главную.</p>
        <Button
          asChild
          className="mt-6 h-11 rounded-full bg-orange-500 px-6 text-white shadow-sm hover:bg-orange-600"
        >
          <Link to="/">На главную</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
