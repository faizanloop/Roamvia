import { addDays, valid, ymd } from "./search.mjs";
import { airlines } from "./data.mjs";
import qrcode from "qrcode-generator";

export const walletKey = "roamvia.tickets.v1";
export const letters = "ABCDEF";
export const seats = Array.from({ length: 36 }, (_, i) => 1 + Math.floor(i / 6) + letters[i % 6]);
export const partySize = (data) => data.adults + data.ages.length;
export function toggleSeat(chosen, seat, count) {
  if (!seats.includes(seat)) return chosen;
  if (chosen.includes(seat)) return chosen.filter((c) => c !== seat);
  if (count === 1) return [seat];
  return chosen.length < count ? [...chosen, seat] : chosen;
}
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function makeCode(tickets) {
  let id;
  do {
    const chars = Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => alphabet[v % 32]).join(
      "",
    );
    id = "RV-" + chars.slice(0, 4) + "-" + chars.slice(4);
  } while (tickets.some((t) => t.id === id));
  return id;
}
export function readCode(raw) {
  const str = String(raw).trim().toUpperCase().replace(/[-\s]/g, "");
  return /^RV[A-HJ-NP-Z2-9]{8}$/.test(str) ? "RV-" + str.slice(2, 6) + "-" + str.slice(6) : "";
}
export function qrGrid(code) {
  const qr = qrcode(0, "M");
  qr.addData(code, "Alphanumeric");
  qr.make();
  const size = qr.getModuleCount();
  let path = "";
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (qr.isDark(y, x)) path += "M" + x + " " + y + "h1v1h-1z";
  return { size, path };
}
export function tripRecord(data) {
  const { origin, destination, start, end, oneway, cabin, adults, ages } = data;
  return {
    mode: "Flights",
    origin,
    destination,
    start,
    end: oneway ? addDays(start, 7) : end,
    oneway,
    cabin,
    adults,
    ages: [...ages],
  };
}
export function checkTicket(ticket, today = ymd()) {
  const { data, name, seats: picks, carrier } = ticket;
  if (
    !data ||
    data.mode !== "Flights" ||
    !Array.isArray(data.ages) ||
    typeof data.oneway !== "boolean" ||
    ![data.origin, data.destination].every((c) => typeof c === "string" && /^[A-Z]{3}$/.test(c)) ||
    !["Economy", "Business", "First class", "Premium economy"].includes(data.cabin) ||
    typeof data.start !== "string" ||
    typeof data.end !== "string"
  )
    return "Choose a flight first.";
  const issue = valid(data, today);
  if (issue) return issue;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 30 ||
    /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name)
  )
    return "Enter a short name or nickname.";
  if (carrier !== "" && !airlines.some(([code]) => code === carrier))
    return "Choose an airline preference.";
  if (
    !Array.isArray(picks) ||
    picks.length !== partySize(data) ||
    new Set(picks).size !== picks.length ||
    !picks.every((c) => seats.includes(c))
  )
    return "Choose one seat for each traveller.";
  return "";
}
export function restoreTickets(raw) {
  let entries;
  try {
    entries = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  return entries.filter((t) => {
    if (!t || !t.id || readCode(t.id) !== t.id || seen.has(t.id) || checkTicket(t, "0001-01-01"))
      return false;
    seen.add(t.id);
    return true;
  });
}
export function statusOf({ data }, today = ymd()) {
  if (today < data.start) return "Upcoming";
  if (today > (data.oneway ? data.start : data.end)) return "Past trip";
  return today === data.start ? "Travel day" : "In progress";
}
export function calendarFile({ data, id }, now = new Date()) {
  const days = [[data.start, data.origin, data.destination]];
  if (!data.oneway) days.push([data.end, data.destination, data.origin]);
  const compact = (date) => date.replaceAll("-", "");
  const stamp = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Roamvia//Trip Planner//EN",
    "CALSCALE:GREGORIAN",
    ...days.flatMap(([date, from, to], i) => [
      "BEGIN:VEVENT",
      "UID:" + id + "-" + i + "@roamvia.local",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + compact(date),
      "DTEND;VALUE=DATE:" + compact(addDays(date)),
      "SUMMARY:Trip plan " + from + " to " + to,
      "DESCRIPTION:Roamvia " + id + ". Planning only. No flight booked.",
      "STATUS:TENTATIVE",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
