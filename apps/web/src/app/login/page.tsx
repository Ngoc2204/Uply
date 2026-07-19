"use client";

import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { useLanguage } from "@/lib/language-context";

export default function LoginPage() {
  const { lang } = useLanguage();

  return (
    <AuthShell
      title={
        lang === "en"
          ? "Sign in to your workspace."
          : "Đăng nhập vào workspace của bạn."
      }
      copy={
        lang === "en"
          ? "Continue your work and see the latest status of each monitor."
          : "Tiếp tục công việc và xem trạng thái mới nhất của từng monitor."
      }
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
