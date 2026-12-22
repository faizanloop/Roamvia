import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  addDays,
  pretty,
  defaults,
  updateTravel,
  valid,
  flightLinks,
  hotelLink,
  airportsMatching,
  filterPackages,
  separation,
  brief,
} from "../lib/search.mjs";
import { places, airlines, scenes, byId, money } from "../lib/data.mjs";
const data = JSON.parse(readFileSync("public/airports.json"));
const featured = JSON.parse(readFileSync("lib/featured.json"));
const day = "2026-12-22",
  s = defaults(day);
test("initial dates roll across years", () => {
  assert.equal(s.start, "2027-01-12");
  assert.equal(s.end, "2027-01-19");
  assert.equal(addDays("2028-02-28"), "2028-02-29");
  assert.equal(pretty(s.start), "12 Jan 2027");
});
test("new departure repairs invalid return and check-out", () => {
  assert.equal(updateTravel(s, { start: "2027-02-11" }).end, "2027-02-18");
  assert.equal(updateTravel(s, { mode: "Hotels", start: "2027-02-11" }).end, "2027-02-12");
});
test("reject past, duplicate, empty and oversize searches", () => {
  assert(valid(s, "2027-01-20"));
  assert(valid({ ...s, origin: s.destination }, day));
  assert(valid({ ...s, mode: "Hotels", hotel: " " }, day));
  assert(valid({ ...s, adults: 9, ages: [8] }, day));
  assert.equal(valid(s, day), "");
  assert.equal(valid({ ...s, oneway: true, end: "" }, day), "");
});
test("flight links contain route, cabin, dates, and child ages", () => {
  let [kayak, google] = flightLinks({ ...s, cabin: "Business", adults: 2, ages: [3, 10] });
  assert.equal(
    new URL(kayak).pathname,
    "/flights/ISB-DXB/2027-01-12/2027-01-19/business/2adults/children3-10",
  );
  assert.equal(new URL(google).searchParams.get("q").includes("2 adults, 2 children"), true);
  assert.equal(
    new URL(flightLinks({ ...s, oneway: true })[0]).pathname,
    "/flights/ISB-DXB/2027-01-12/1adult",
  );
});
test("hotel links safely encode user text, rooms, ages, currency and dates", () => {
  const p = new URL(
    hotelLink({ ...s, hotel: "Rose & Palm #1", adults: 3, rooms: 2, ages: [4, 8] }, "PKR"),
  ).searchParams;
  assert.equal(p.get("ss"), "Rose & Palm #1");
  assert.equal(p.get("no_rooms"), "2");
  assert.equal(p.get("checkin"), s.start);
  assert.equal(p.get("checkout"), s.end);
  assert.equal(p.get("selected_currency"), "PKR");
  assert.deepEqual(p.getAll("age"), ["4", "8"]);
  assert.equal(updateTravel({ ...s, rooms: 4 }, { adults: 2 }).rooms, 2);
});
test("airport lookup supports IATA, aliases, accents and omitted origin", () => {
  assert(Object.keys(data).length >= 4000);
  assert.deepEqual(
    Object.entries(featured).every(([k, v]) => JSON.stringify(v) === JSON.stringify(data[k])),
    true,
  );
  assert.equal(airportsMatching(data, " islAmabad ")[0], "ISB");
  assert.equal(airportsMatching(data, "dxb")[0], "DXB");
  assert.equal(airportsMatching(data, "male")[0], "MLE");
  assert(!airportsMatching(data, "ISB", "ISB").includes("ISB"));
  assert.equal(airportsMatching(data, "Toronto")[0], "YYZ");
});
test("airport distances are symmetric, including a zero-length route", () => {
  assert.equal(separation(data.ISB, data.ISB), 0);
  assert.equal(separation(data.ISB, data.DXB), separation(data.DXB, data.ISB));
  assert(separation(data.ISB, data.DXB) > 1900 && separation(data.ISB, data.DXB) < 2050);
  for (const p of Object.values(data)) assert(Number.isFinite(separation(p, data.ISB)));
});
test("budget, destination, duration and currency", () => {
  assert.equal(filterPackages(places, s).length, 12);
  assert.deepEqual(
    filterPackages(places, { ...s, region: "Pakistan", max: 70000, duration: "5 to 6 days" }).map(
      (p) => p.city,
    ),
    ["Skardu"],
  );
  assert.equal(filterPackages(places, { ...s, region: "Pakistan", duration: "7+ days" }).length, 0);
  assert.equal(money(byId.skardu.budget * 3, "PKR"), "PKR 204,000");
  assert.equal(money(28000, "USD"), "USD 100");
});
test("request drafts follow the selected search", () => {
  assert.match(brief(s, data).lines.join(" "), /Islamabad \(ISB\) to Dubai \(DXB\)/);
  assert.match(
    brief({ ...s, mode: "Hotels", rooms: 2, ages: [3] }, data).lines.join(" "),
    /child ages 3.*2 rooms/,
  );
});
test("all images, airports and official airline link entries are present", () => {
  const exists = (p) => assert(existsSync("public/" + p), p);
  for (const p of places) {
    assert(data[p.code]);
    assert(p.days.length >= 4);
    for (const i of [p.id, p.cover])
      for (const w of [480, 960]) exists("images/" + i + "-" + w + ".webp");
  }
  for (const p of scenes) {
    assert(byId[p.id]);
    for (const w of [900, 1600, 2304]) exists("images/" + p.image + "-" + w + ".webp");
  }
  for (const [id, , url] of airlines) {
    assert.equal(new URL(url).protocol, "https:");
    exists("logos/" + id + ".png");
  }
  exists("images/goreme-mobile.webp");
  exists("fonts/dm-sans.woff2");
});

import { tripKey, placeMatches, stayNights } from "../lib/search.mjs";
test("every listed IATA code ranks first even in lower case", () => {
  assert.equal(Object.keys(data).length, 4009);
  for (const code of Object.keys(data))
    assert.equal(airportsMatching(data, code.toLowerCase())[0], code, code);
});
test("compound city, country, synonym and airport queries", () => {
  for (const [q, code] of Object.entries({
    "New York JFK": "JFK",
    "Dubai DXB": "DXB",
    "Dubai Intl": "DXB",
    "Lahore, Pakistan": "LHE",
    "London UK": "LHR",
    "  london  heathrow ": "LHR",
    "Istanbul Turkey": "IST",
    UAE: "DXB",
    UK: "LHR",
    Rawalpindi: "ISB",
    Hunza: "GIL",
    "Toronto YYZ": "YYZ",
    "São Paulo GRU": "GRU",
    "اسلام آباد": "ISB",
    لاہور: "LHE",
    کراچی: "KHI",
  }))
    assert.equal(airportsMatching(data, q)[0], code, q);
});
test("unmatched and duplicate codes cannot default to the wrong airport", () => {
  for (const q of ["%%", "!!!", "zzzzzqq", "ISB"])
    assert.deepEqual(airportsMatching(data, q, "ISB"), []);
  assert.equal(airportsMatching(data, "", "ISB").length, 8);
  assert.equal(airportsMatching(data, "London UK", "LHR")[0], "LGW");
});
test("all destinations searchable by code, city, country and mixed text", () => {
  for (const p of places)
    for (const q of [p.city, p.country, p.code, p.city + " " + p.country, p.title])
      assert(placeMatches(p, q), q);
  for (const q of ["istanbul turkey", "Dubai UAE", "Skardu KDU", "London UK"])
    assert.equal(places.filter((p) => placeMatches(p, q)).length, 1, q);
  assert(!places.some((p) => placeMatches(p, "???")));
});
test("all cabin classes, party sizes and trip types produce consistent provider links", () => {
  for (const cabin of ["Economy", "Premium economy", "Business", "First class"])
    for (const oneway of [true, false])
      for (const adults of [1, 3, 7]) {
        const [a, b] = flightLinks({ ...s, cabin, oneway, adults, ages: [3, 9] }).map((u) => new URL(u));
        assert.equal(a.pathname.includes(s.end), !oneway);
        assert(a.pathname.includes(adults + "adult"));
        assert(a.pathname.endsWith("children3-9"));
        const q = b.searchParams.get("q");
        assert(q.includes(cabin) && q.includes(s.start) && q.includes("2 children"));
        assert.equal(q.includes(s.end), !oneway);
      }
});
test("hotel nights include leap days and cross the year boundary", () => {
  assert.equal(stayNights({ start: "2028-02-28", end: "2028-03-01" }), 2);
  assert.equal(stayNights({ start: "2026-12-29", end: "2027-01-02" }), 4);
  assert.equal(stayNights(s), 7);
});
test("invalid calendar dates, occupancy and ages are rejected", () => {
  for (const patch of [
    { start: "2027-02-30", end: "2027-03-10" },
    { end: "2027-02-29" },
    { mode: "Hotels", rooms: 2 },
    { mode: "Hotels", rooms: 0 },
    { adults: 1.5 },
    { ages: [1] },
    { ages: [12] },
    { ages: [3.5] },
  ])
    assert(valid({ ...s, ...patch }, day), JSON.stringify(patch));
});
test("saved searches ignore unused form fields while keeping distinct plans", () => {
  const one = { ...s, oneway: true },
    hotel = { ...s, mode: "Hotels" };
  assert.equal(tripKey(one), tripKey({ ...one, end: "2027-03-10", hotel: "Skardu", max: 90000 }));
  assert.equal(
    tripKey(hotel),
    tripKey({ ...hotel, hotel: "  DUBAI ", origin: "KHI", cabin: "Business" }),
  );
  for (const patch of [
    { ages: [7] },
    { adults: 2 },
    { origin: "KHI" },
    { destination: "LHE" },
    { cabin: "Business" },
    { oneway: true },
  ])
    assert.notEqual(tripKey(s), tripKey({ ...s, ...patch }));
  assert.notEqual(tripKey(hotel), tripKey({ ...hotel, hotel: "Bali" }));
});

import { calendarWindow, filterAirlines, restoreTrips } from "../lib/search.mjs";
test("metro codes resolve only to airports in that area", () => {
  for (const [area, codes] of Object.entries({
    NYC: ["JFK", "LGA", "EWR"],
    LON: ["LHR", "LGW", "LCY", "STN", "LTN", "SEN"],
    PAR: ["CDG", "ORY", "BVA"],
    TYO: ["HND", "NRT"],
    WAS: ["DCA", "IAD", "BWI"],
    YTO: ["YYZ", "YTZ"],
    MIL: ["MXP", "LIN", "BGY"],
    CHI: ["ORD", "MDW"],
  })) {
    assert.deepEqual(airportsMatching(data, area), codes);
    assert.deepEqual(airportsMatching(data, area.toLowerCase(), codes[0]), codes.slice(1));
    assert(airportsMatching(featured, area).every((code) => Object.hasOwn(featured, code)));
  }
  assert.deepEqual(airportsMatching(data, "NYC USA JFK"), ["JFK"]);
  assert.deepEqual(airportsMatching(data, "LON Dubai"), []);
});
test("airlines match names and codes in either order", () => {
  for (const [code, name] of airlines)
    for (const term of [name, code, name + " " + code, code + " " + name]) {
      assert.deepEqual(
        filterAirlines(airlines, term).map((a) => a[0]),
        [code],
        term,
      );
    }
  for (const [term, code] of [
    ["Pakistan Airlines", "PK"],
    ["Air Blue", "PA"],
    ["Saudi Arabian Airlines", "SV"],
  ])
    assert.equal(filterAirlines(airlines, term)[0]?.[0], code);
  assert(!filterAirlines(airlines, "###").length);
});
test("reopened calendars focus the selected date and respect the minimum", () => {
  const trip = { ...s, start: "2027-12-31", end: "2028-03-04" };
  assert.deepEqual(calendarWindow(trip, "start", day), { month: "2027-12-01", minimum: day });
  for (const mode of ["Flights", "Hotels"])
    assert.deepEqual(calendarWindow({ ...trip, mode }, "end", day), {
      month: "2028-03-01",
      minimum: "2028-01-01",
    });
  assert.equal(calendarWindow({ ...trip, end: "" }, "end", day).month, "2028-01-01");
  assert.equal(calendarWindow(trip, "end", "2029-02-01").minimum, "2029-02-01");
});
test("saved searches discard duplicates and invalid rows without losing other journeys", () => {
  const hotel = { ...s, mode: "Hotels", hotel: "Karachi" };
  const trips = restoreTrips([
    null,
    { data: s },
    { data: { ...s, hotel: "Different" } },
    { data: { ...hotel, hotel: null } },
    { data: { ...s, ages: [55] } },
    { data: hotel },
    { data: { ...hotel, rooms: 0 } },
  ]);
  assert.deepEqual(
    trips,
    [s, hotel].map((data) => ({ data, key: tripKey(data) })),
  );
});
