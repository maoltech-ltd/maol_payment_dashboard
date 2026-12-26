export const count = (value: number) => value.toLocaleString("en-NG");

export function money(value: number, currency: string, compact = false): string {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      currencyDisplay: "narrowSymbol",
      ...(compact ? { notation: "compact", maximumFractionDigits: 1 } : {}),
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`; // not an ISO currency code
  }
}

export const percent = (value: number | null) => (value === null ? "–" : `${value}%`);
export const ms = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`);

export const dateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";

export function ago(value: string | null | undefined): string {
  if (!value) return "Never";
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
}

/** Bucket keys are the server's local wall-clock time, so they are formatted
 * from their parts rather than converted between time zones. */
export function bucketLabel(key: string, long = false): string {
  const [date, time] = key.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const label = new Date(year, month - 1, day).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(long ? { weekday: "short" } : {}) });
  return time ? (long ? `${label}, ${time}` : time) : label;
}

const NAMES: Record<string, string> = {
  paystack: "Paystack", monnify: "Monnify", flutterwave: "Flutterwave", internal: "Internal transfer", unknown: "Unknown",
  sms: "SMS", email: "Email", push: "Push", whatsapp: "WhatsApp", identity: "Identity check", file: "File upload",
  BulkSmsNigeria: "BulkSMS Nigeria", maol_payment: "maol_payment", maol_service: "maol_service",
};
export function label(key: string): string {
  if (NAMES[key]) return NAMES[key];
  if (/^[A-Z_ ]+$/.test(key)) return key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, " ");
  return key || "–";
}

/** ShareDrive's backend, and so its client id, is called "lapel". Payments from
 * before apps were tracked have no client id and are also ShareDrive's. */
export const appName = (clientId: string, name = clientId) => (clientId === "lapel" || !clientId ? "ShareDrive" : name);
