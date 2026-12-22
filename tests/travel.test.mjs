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
