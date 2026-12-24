import { createHash, timingSafeEqual } from "node:crypto";

/** Generate only on the server: the browser's clock is not authoritative. */
export function muscatCodeAt(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Muscat",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => {
    const part = parts.find((part) => part.type === type);
    if (!part) throw new Error("Missing Muscat date part");
    return part.value;
  };
  return `hsn${value("year")}${value("month")}${value("day")}${Number(value("hour"))}${value("minute")}code`;
}

export function codeHash(code: string): string {
  return createHash("sha256").update(code, "utf8").digest("hex");
}

export function isCurrentMuscatCode(input: string, now: Date): boolean {
  return timingSafeEqual(
    createHash("sha256").update(input, "utf8").digest(),
    createHash("sha256").update(muscatCodeAt(now), "utf8").digest(),
  );
}