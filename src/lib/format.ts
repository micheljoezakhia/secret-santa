import type { Budget } from "./types";

export const CURRENCIES = ["EUR", "USD", "GBP", "LBP", "CAD", "AUD", "CHF", "AED", "SAR", "INR"] as const;

export function formatBudget(b: Budget | null | undefined): string | null {
  if (!b) return null;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: b.currency, maximumFractionDigits: 0 }).format(b.amount);
  } catch {
    return `${b.amount} ${b.currency}`;
  }
}

/** Splits pasted text ("Yara, Karim\nNour") into clean names. */
export function splitNames(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((s) => s.slice(0, 40));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "?";
  const second = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + second).toUpperCase();
}
