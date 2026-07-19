"use client";

import { useLanguage } from "@/lib/language-context";
import { Globe2 } from "lucide-react";

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <Globe2 className="h-4 w-4" />
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as "en" | "vi")}
        className="rounded-lg border border-white/10 bg-white/[0.045] px-3 py-2 text-sm text-white outline-none transition-colors hover:border-white/20 focus:border-mint/55"
      >
        <option value="vi">Tiếng Việt</option>
        <option value="en">English</option>
      </select>
    </div>
  );
}
