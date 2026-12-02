const fractions: Record<string, number> = {
  "¼": 1 / 4,
  "½": 1 / 2,
  "¾": 3 / 4,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 1 / 8,
  "⅜": 3 / 8,
  "⅝": 5 / 8,
  "⅞": 7 / 8,
};

export function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  const last = trimmed.slice(-1);
  if (Object.hasOwn(fractions, last)) {
    const whole = trimmed.slice(0, -1).trim().normalize("NFKC");
    if (!/^\d*$/.test(whole)) return null;
    const result = Number(whole) + fractions[last];
    return Number.isFinite(result) ? result : null;
  }
  const normalized = trimmed.normalize("NFKC").replaceAll("⁄", "/");
  if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
    const result = Number(normalized);
    return Number.isFinite(result) ? result : null;
  }
  const match = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(normalized);
  if (!match || Number(match[3]) === 0) return null;
  const result = Number(match[1] ?? 0) + Number(match[2]) / Number(match[3]);
  return Number.isFinite(result) ? result : null;
}

export function scaleAmount(
  value: string,
  multiplier: number,
  lang: "en" | "zh-CN" = "en",
): string {
  const number = parseAmount(value);
  if (number === null || multiplier === 1) return value;
  const result = number * multiplier;
  if (!Number.isFinite(result)) return value;
  return new Intl.NumberFormat(lang, {
    useGrouping: false,
    maximumSignificantDigits: 8,
  }).format(result);
}
