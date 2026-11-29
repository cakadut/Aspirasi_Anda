const jakartaDateTime = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  dateStyle: "short",
  timeStyle: "medium",
});

export function formatSubmittedAt(timestamp: string) {
  // The database returns submitted_at as a UTC timestamp without an offset.
  const utcTimestamp = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
    ? timestamp
    : `${timestamp}Z`;

  return `${jakartaDateTime.format(new Date(utcTimestamp))} WIB`;
}
