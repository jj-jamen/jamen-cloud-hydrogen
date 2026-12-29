const HOME_ZONE = "Asia/Manila";

export function timeIn(zone: string, now: Date) {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(now);
}

function minutesFromUtc(zone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const local = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((local - Math.floor(now.getTime() / 60_000) * 60_000) / 60_000);
}

/** "3 hours ahead of Manila", with daylight saving taken into account for the given moment. */
export function gapToManila(zone: string, now: Date) {
  const gap = minutesFromUtc(zone, now) - minutesFromUtc(HOME_ZONE, now);
  if (gap === 0) return "same time as Manila";
  const hours = Math.floor(Math.abs(gap) / 60);
  const minutes = Math.abs(gap) % 60;
  const words = [
    hours ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "",
    minutes ? `${minutes} min` : "",
  ].filter(Boolean);
  return `${words.join(" ")} ${gap > 0 ? "ahead of" : "behind"} Manila`;
}
