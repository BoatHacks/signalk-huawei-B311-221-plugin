// Ship time, per the Signal K visuals guideline: the boat's local time with no
// zone text when environment.time.timezoneOffset is known, otherwise UTC with a
// trailing "Z". The browser's own timezone is never used.

export const TIMEZONE_OFFSET_URL =
  "/signalk/v1/api/vessels/self/environment/time/timezoneOffset";

/**
 * The offset is "(-)hhmm", as a string or a number, positive east of
 * Greenwich. Returns minutes, or null when missing or not a valid offset.
 */
export function parseTimezoneOffset(data) {
  const value =
    data !== null && typeof data === "object" ? data.value : (data ?? null);
  if (typeof value !== "string" && typeof value !== "number") return null;
  const m = /^\s*([+-])?(\d{1,4})\s*$/.exec(String(value));
  if (!m) return null;
  const n = Number(m[2]);
  const minutes = Math.floor(n / 100) * 60 + (n % 100);
  if (n % 100 > 59 || minutes > 14 * 60) return null;
  return m[1] === "-" && minutes !== 0 ? -minutes : minutes;
}

function parts(ms, offsetMinutes) {
  const known = typeof offsetMinutes === "number";
  const iso = new Date(ms + (known ? offsetMinutes * 60_000 : 0)).toISOString();
  return {
    date: iso.slice(0, 10),
    time: iso.slice(11, 19),
    zone: known ? "" : "Z",
  };
}

/** "HH:MM:SS", or "HH:MM:SSZ" when the ship's offset is unknown. */
export function formatClock(ms, offsetMinutes) {
  const p = parts(ms, offsetMinutes);
  return `${p.time}${p.zone}`;
}

/** "YYYY-MM-DD HH:MM" (plus "Z" for UTC), or "" for an unreadable time. */
export function formatDateTime(timestamp, offsetMinutes) {
  const ms = Date.parse(timestamp ?? "");
  if (Number.isNaN(ms)) return "";
  const p = parts(ms, offsetMinutes);
  return `${p.date} ${p.time.slice(0, 5)}${p.zone}`;
}

/**
 * The offset in minutes, null when the server has none, or undefined when it
 * could not be asked (keep the last known value).
 */
export async function fetchTimezoneOffset(
  fetchFn = (...a) => globalThis.fetch(...a),
) {
  try {
    const res = await fetchFn(TIMEZONE_OFFSET_URL, { credentials: "include" });
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    return parseTimezoneOffset(await res.json());
  } catch {
    return undefined;
  }
}
