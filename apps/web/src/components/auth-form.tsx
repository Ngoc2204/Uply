"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

type AuthMode = "login" | "register";

type AuthResponse = {
  accessToken?: string;
  message?: string | string[];
};

function getErrorMessage(value: unknown, lang: "en" | "vi") {
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message: unknown }).message;
    return Array.isArray(message) ? message[0] : String(message);
  }
  return lang === "en"
    ? "An error occurred. Please try again."
    : "Đã có lỗi xảy ra. Vui lòng thử lại.";
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const { lang, t } = useLanguage();
  const isRegister = mode === "register";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Never leave credentials in the address bar or browser history if the
    // page was opened with a legacy query-string login link.
    if (window.location.search) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const form = new FormData(event.currentTarget);
    const payload = {
      ...(isRegister ? { displayName: form.get("displayName") } : {}),
      email: form.get("email"),
      password: form.get("password"),
    };

    try {
      const response = await fetch(`/api/v1/auth/${mode}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => null)) as AuthResponse | null;
      if (!response.ok) {
        throw new Error(getErrorMessage(result, lang));
      }
      if (result?.accessToken) {
        localStorage.setItem("uply_access_token", result.accessToken);
      }
      window.location.assign("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : getErrorMessage(null, lang),
      );
      setIsSubmitting(false);
    }
  }

  return (
    <form
      method="post"
      action={mode === "login" ? "/login" : "/register"}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      {isRegister && (
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-white/65">
            {t("auth.displayName")}
          </span>
          <input
            name="displayName"
            autoComplete="name"
            minLength={2}
            maxLength={50}
            required
            placeholder={t("auth.displayNamePlaceholder")}
            className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
          />
        </label>
      )}
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/65">
          {t("auth.email")}
        </span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          required
          placeholder={t("auth.emailPlaceholder")}
          className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/65">
          {t("auth.password")}
        </span>
        <span className="relative block">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            required
            placeholder={t("auth.passwordPlaceholder")}
            className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 pr-12 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={
              lang === "en"
                ? showPassword
                  ? "Hide password"
                  : "Show password"
                : showPassword
                  ? "Ẩn mật khẩu"
                  : "Hiện mật khẩu"
            }
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-white/35 transition-colors hover:bg-white/8 hover:text-white"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/8 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-mint px-5 py-3.5 font-bold text-ink transition-transform hover:scale-[1.01] disabled:cursor-wait disabled:opacity-65"
      >
        {isSubmitting ? (
          <>
            <LoaderCircle size={17} className="animate-spin" />
            {lang === "en" ? "Please wait" : "Vui lòng chờ"}
          </>
        ) : (
          <>
            {isRegister ? t("auth.register") : t("auth.login")}
            <ArrowRight size={17} />
          </>
        )}
      </button>

      <p className="pt-2 text-center text-sm text-white/40">
        {isRegister ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-white underline decoration-white/25 underline-offset-4 hover:decoration-white"
        >
          {isRegister ? t("auth.login") : t("auth.register")}
        </Link>
      </p>
    </form>
  );
}
