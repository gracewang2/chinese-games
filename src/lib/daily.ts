// The site's day changes at midnight in New York, for every player.
const TIME_ZONE = "America/New_York";

const displayFormat = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

/** Formats the New York date, e.g. "2026年12月19日 星期六". */
export function formatPuzzleDate(now: Date): string {
  const parts = displayFormat.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value.replace("月", "") ?? "";
  return `${get("year")}年${get("month")}月${get("day")}日 ${get("weekday")}`;
}
