export type Lang = "vi" | "en";

export function normalizeLang(value: string | null | undefined): Lang {
  return value === "en" ? "en" : "vi";
}

export function withLang(path: string, lang: Lang): string {
  return `${path}?lang=${lang}`;
}
