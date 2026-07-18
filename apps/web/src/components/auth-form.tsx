"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";

type AuthMode = "login" | "register";

function getErrorMessage(value: unknown) {
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message: unknown }).message;
    return Array.isArray(message) ? message[0] : String(message);
  }
  return "Something went wrong. Please try again.";
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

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
      const result = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) {
        throw new Error(getErrorMessage(result));
      }
      window.location.assign("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isRegister && (
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-white/65">
            Your name
          </span>
          <input
            name="displayName"
            autoComplete="name"
            minLength={2}
            maxLength={50}
            required
            placeholder="Alex Morgan"
            className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
          />
        </label>
      )}
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/65">
          Email address
        </span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          required
          placeholder="you@example.com"
          className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/65">
          Password
        </span>
        <span className="relative block">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            required
            placeholder={isRegister ? "At least 8 characters" : "Your password"}
            className="w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3.5 pr-12 text-white outline-none transition-colors placeholder:text-white/22 focus:border-mint/55"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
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
            Please wait
          </>
        ) : (
          <>
            {isRegister ? "Create account" : "Log in"}
            <ArrowRight size={17} />
          </>
        )}
      </button>

      <p className="pt-2 text-center text-sm text-white/40">
        {isRegister ? "Already have an account?" : "New to Uply?"}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-white underline decoration-white/25 underline-offset-4 hover:decoration-white"
        >
          {isRegister ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
