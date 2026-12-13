export type EventAttendee = {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  registered_at: string;
  dietary_needs?: string | null;
};
export type EventRegistrations = { total: number; attendees: EventAttendee[] };

function csvCell(value: string) {
  // Quoting alone does not stop spreadsheets from executing formulas.
  const safe = /^[\s\uFEFF]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value)
    ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function registrationsCsv(rows: EventAttendee[]): string {
  const records = [
    ["First name", "Last name", "Email", "Dietary needs", "Registered at (UTC)"],
    ...rows.map((row) => [row.first_name, row.last_name, row.email, row.dietary_needs || "", new Date(row.registered_at).toISOString()]),
  ];
  return "\uFEFF" + records.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
