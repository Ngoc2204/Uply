"use client";

import Link from "next/link";
import { Activity, Check } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

export function AuthShell({
  children,
  title,
  copy,
}: {
  children: React.ReactNode;
  title: string;
  copy: string;
}) {
  const { lang } = useLanguage();

  const benefits =
    lang === "en"
      ? [
          "Private workspace created automatically",
          "Secure HttpOnly session cookies",
          "Next step: add your first monitor",
        ]
      : [
          "Workspace riêng tư được tạo tự động",
          "Cookie phiên HttpOnly an toàn",
          "Bước tiếp theo là thêm monitor đầu tiên",
        ];

  return (
    <main className="grid min-h-screen w-full max-w-full overflow-x-hidden bg-ink text-cloud lg:grid-cols-[.92fr_1.08fr]">
      <section className="relative hidden overflow-hidden border-r border-white/8 p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(159,255,200,.13),transparent_36%)]" />
        <Link
          href="/"
          className="relative flex w-fit items-center gap-2 font-bold tracking-[-0.03em] text-white"
        >
          <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
            <Activity size={16} />
          </span>
          Uply
        </Link>
        <div className="relative max-w-xl">
          <p className="text-sm font-medium text-mint">
            {lang === "en" ? "Start with clarity" : "Bắt đầu thật rõ ràng"}
          </p>
          <h1 className="mt-5 text-[clamp(3.5rem,6vw,6.7rem)] font-bold leading-[.9] tracking-[-0.065em] text-white">
            {lang === "en"
              ? "Know which services run. Know which ones fail."
              : "Biết dịch vụ nào đang hoạt động. Biết dịch vụ nào đang lỗi."}
          </h1>
          <div className="mt-9 space-y-3">
            {benefits.map((benefit) => (
              <p
                key={benefit}
                className="flex items-center gap-3 text-sm text-white/50"
              >
                <span className="grid size-6 place-items-center rounded-full bg-mint/10 text-mint">
                  <Check size={13} />
                </span>
                {benefit}
              </p>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/25">
          {lang === "en" ? "Uply Monitoring Platform" : "Nền tảng giám sát Uply"}
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-12 flex w-fit items-center gap-2 font-bold text-white lg:hidden"
          >
            <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
              <Activity size={16} />
            </span>
            Uply
          </Link>
          <p className="text-sm font-medium text-mint">
            {lang === "en" ? "Welcome to Uply" : "Chào mừng đến với Uply"}
          </p>
          <h2 className="mt-3 text-4xl font-bold tracking-[-0.045em] text-white sm:text-5xl">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/45">{copy}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
