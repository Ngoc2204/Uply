"use client";

import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { useLanguage } from "@/lib/language-context";

export default function RegisterPage() {
  const { lang } = useLanguage();

  return (
    <AuthShell
      title={lang === "en" ? "Create your workspace." : "Tạo workspace của bạn."}
      copy={
        lang === "en"
          ? "Set up a secure account now. Then you can add your first website from the dashboard."
          : "Thiết lập tài khoản bảo mật ngay bây giờ. Sau đó bạn có thể thêm website đầu tiên từ dashboard."
      }
    >
      <AuthForm mode="register" />
    </AuthShell>
  );
}
