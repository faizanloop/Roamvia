import test from "node:test";
import assert from "node:assert/strict";
import decode from "jsqr";
import { defaults } from "../lib/search.mjs";
import {
  makeCode,
  readCode,
  qrGrid,
  calendarFile,
  seats,
  statusOf,
  partySize,
  restoreTickets,
  toggleSeat,
  checkTicket,
  tripRecord,
} from "../lib/tickets.mjs";

const today = "2026-12-22";
const data = tripRecord(defaults(today));
const ticket = { id: "RV-ABCD-2345", name: "Traveller", data, carrier: "EK", seats: ["1A"] };
const restore = (arr) => restoreTickets(JSON.stringify(arr));

test("one preference per person across all supported group sizes", () => {
  for (let n = 1; n <= 9; n++) {
    const group = { ...data, adults: 1, ages: Array(n - 1).fill(5) };
    assert.equal(partySize(group), n);
    assert.equal(checkTicket({ ...ticket, data: group, seats: seats.slice(0, n) }, today), "");
    assert(checkTicket({ ...ticket, data: group, seats: seats.slice(0, n - 1) }, today));
  }
  assert(checkTicket({ ...ticket, seats: ["1A", "1A"], data: { ...data, adults: 2 } }, today));
  assert(checkTicket({ ...ticket, seats: ["9Z"] }, today));
});
test("seat selection, replacement, deselection and capacity", () => {
  assert.deepEqual(toggleSeat(["1A"], "3D", 1), ["3D"]);
  assert.deepEqual(toggleSeat(["1A", "1B"], "1C", 2), ["1A", "1B"]);
  assert.deepEqual(toggleSeat(["1A", "1B"], "1B", 2), ["1A"]);
  assert.deepEqual(toggleSeat(["1A"], "1B", 2), ["1A", "1B"]);
});
test("ticket excludes unrelated hotel searches, saved notes and contact data", () => {
  const raw = { ...defaults(today), hotel: "Private plans", notes: "Example", email: "unused" };
  assert.deepEqual(tripRecord(raw), data);
  for (const patch of [
    { name: " " },
    { name: "X".repeat(31) },
    { carrier: "ZZ" },
    { data: { ...data, destination: "ISB" } },
    { data: { ...data, start: "2026-02-29" } },
  ])
    assert(checkTicket({ ...ticket, ...patch }, today));
});
test("corrupt and duplicate records never erase other valid tickets", () => {
  assert.deepEqual(restoreTickets("not JSON"), []);
  assert.deepEqual(
    restore([null, {}, ticket, ticket, { ...ticket, id: "oops" }, { ...ticket, data: null }]),
    [ticket],
  );
  assert.deepEqual(restore([{ ...ticket, data: { ...data, ages: {} } }]), []);
  assert.deepEqual(restoreTickets(null), []);
});
test("ticket reference accepts manual formatting but rejects unrelated QR payloads", () => {
  assert.equal(readCode("rv abcd2345"), ticket.id);
  assert.equal(readCode("https://example.com/" + ticket.id), "");
  for (let n = 0; n < 40; n++) {
    const code = makeCode([ticket]);
    assert.equal(readCode(code), code);
    assert.notEqual(code, ticket.id);
  }
});
test("actual QR matrix round trips with only the local code", () => {
  const { size, path } = qrGrid(ticket.id);
  const scale = 6,
    width = (size + 8) * scale;
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  for (const [, x, y] of path.matchAll(/M(\d+) (\d+)h1/g)) {
    for (let j = 0; j < scale; j++)
      for (let i = 0; i < scale; i++) {
        const pos = 4 * (((Number(y) + 4) * scale + j) * width + (Number(x) + 4) * scale + i);
        pixels.fill(0, pos, pos + 3);
      }
  }
  assert.equal(decode(pixels, width, width).data, ticket.id);
});
test("calendar writes tentative, all-day events with exclusive end dates", () => {
  const cal = calendarFile(ticket, new Date("2026-12-22T04:00:00Z"));
  assert.equal(cal.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(cal.match(/STATUS:TENTATIVE/g).length, 2);
  assert(cal.includes("DTEND;VALUE=DATE:20270113\r\n"));
  assert(cal.includes("Trip plan DXB to ISB"));
  assert(!cal.includes(ticket.name));
  const one = calendarFile({ ...ticket, data: { ...data, start: "2028-02-29", oneway: true } });
  assert.equal(one.match(/BEGIN:VEVENT/g).length, 1);
  assert(one.includes("DTEND;VALUE=DATE:20280301"));
});
test("local trip status tracks outbound and return dates", () => {
  assert.equal(statusOf(ticket, today), "Upcoming");
  assert.equal(statusOf(ticket, data.start), "Travel day");
  assert.equal(statusOf(ticket, data.end), "In progress");
  assert.equal(statusOf({ ...ticket, data: { ...data, oneway: true } }, data.end), "Past trip");
});
