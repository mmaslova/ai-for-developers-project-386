import { Link } from "react-router-dom";

import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <PageContainer className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl border border-white/95 bg-white/95 px-6 py-12 text-center shadow-[0_14px_40px_rgba(30,64,175,0.08)] backdrop-blur-sm sm:px-10">
        <span className="mx-auto grid size-[92px] place-items-center rounded-full bg-gradient-to-br from-[#ffedd5] to-[#dbeafe] text-4xl font-extrabold tracking-tight text-[#ea580c] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8)]">
          404
        </span>
        <h1 className="mt-5 text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-[#172033]">
          Страница не найдена
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">
          Кажется, этой страницы нет. Вернитесь на главную — там можно выбрать тип встречи и
          записаться.
        </p>
        <Button asChild className="mt-5">
          <Link to="/">На главную</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
