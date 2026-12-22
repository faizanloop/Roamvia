const two = (n) => String(n).padStart(2, "0");
export function ymd(d = new Date()) {
  return [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join("-");
}
export const toDate = (iso) => new Date(iso + "T12:00:00");
export function addDays(day, n = 1) {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
// Reuse formatters across the two calendar grids on every render.
const conciseDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
export function pretty(day, longs = false) {
  if (!day) return "Select date";
  const date = toDate(day);
  return Number.isFinite(date.getTime()) ? (longs ? fullDate : conciseDate).format(date) : "Select date";
}
export function calendarWindow(s, part, today = ymd()) {
  const minimum = part === "end" && s.start >= today ? addDays(s.start) : today;
  const focus = s[part] >= minimum ? s[part] : minimum;
  return { minimum, month: focus.slice(0, 7) + "-01" };
}
export const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
export function defaults(today = ymd()) {
  return {
    mode: "Flights",
    origin: "ISB",
    destination: "DXB",
    hotel: "Dubai",
    start: addDays(today, 21),
    end: addDays(today, 28),
    oneway: false,
    adults: 1,
    ages: [],
    rooms: 1,
    cabin: "Economy",
    region: "Anywhere",
    duration: "Any duration",
    max: 0,
  };
}
export function updateTravel(current, patch) {
  const s = { ...current, ...patch };
  if (s.start >= s.end) s.end = addDays(s.start, s.mode === "Hotels" ? 1 : 7);
  s.rooms = Math.max(1, Math.min(s.rooms, s.adults));
  return s;
}
const realDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && ymd(toDate(day)) === day;
export function valid(s, today = ymd()) {
  if (s.mode === "Packages") return "";
  if (s.mode === "Flights" && (!s.origin || !s.destination || s.origin === s.destination))
    return "Choose two different airports.";
  if (s.mode === "Hotels" && !s.hotel.trim()) return "Choose a city or hotel.";
  if (!realDay(s.start) || s.start < today) return "Choose a start date from today onwards.";
  if (!(s.mode === "Flights" && s.oneway) && (!realDay(s.end) || s.end <= s.start))
    return "Choose a later end date.";
  if (s.mode === "Hotels" && (!Number.isInteger(s.rooms) || s.rooms < 1 || s.rooms > s.adults))
    return "Choose at least one adult for each room.";
  if (
    !Number.isInteger(s.adults) ||
    s.adults < 1 ||
    s.adults + s.ages.length > 9 ||
    s.ages.some((a) => !Number.isInteger(a) || a < 2 || a > 11)
  )
    return "Review your passenger details.";
  return "";
}
export const people = (s) =>
  plural(s.adults, "adult") +
  (s.ages.length ? ", " + s.ages.length + (s.ages.length === 1 ? " child" : " children") : "");
export function flightLinks(s) {
  const cabin = { Business: "business", "First class": "first", "Premium economy": "premium" }[s.cabin];
  const segments = [
    s.origin + "-" + s.destination,
    s.start,
    !s.oneway && s.end,
    cabin,
    plural(s.adults, "adult").replace(" ", ""),
    s.ages.length && "children" + s.ages.join("-"),
  ].filter(Boolean);
  const q = [
    "Flights from",
    s.origin,
    "to",
    s.destination,
    "on",
    s.start,
    s.oneway ? "one way" : "returning on " + s.end,
    s.cabin,
    "for",
    people(s),
  ].join(" ");
  return [
    "https://www.kayak.com/flights/" + segments.join("/") + "?sort=bestflight_a",
    "https://www.google.com/travel/flights?q=" + encodeURIComponent(q),
  ];
}
export function hotelLink(s, currency) {
  const args = new URLSearchParams({
    ss: s.hotel.trim(),
    checkin: s.start,
    checkout: s.end,
    group_adults: s.adults,
    group_children: s.ages.length,
    no_rooms: s.rooms,
    selected_currency: currency,
  });
  s.ages.forEach((age) => args.append("age", age));
  return "https://www.booking.com/searchresults.html?" + args.toString();
}
export const clean = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const aliases = {
  "united arab emirates": "uae dubayy امارات",
  "united states": "usa us america",
  "united kingdom": "uk britain england",
  turkiye: "turkey",
  "saudi arabia": "ksa saudi",
  pakistan: "pak پاکستان",
  czechia: "czech republic",
  "south korea": "korea",
};
const cityAliases = {
  ISB: "islamabad rawalpindi اسلام آباد اسلاماباد",
  LHE: "lahore لاہور",
  KHI: "karachi کراچی",
  DXB: "dubai دبی دبي",
  JED: "jeddah makkah mecca",
  KDU: "skardu سکردو",
  GIL: "hunza gilgit",
  NAV: "cappadocia goreme",
  NAP: "positano amalfi",
  MLE: "maldives",
  LHR: "london لندن",
  IST: "istanbul استنبول",
  SKT: "sialkot سیالکوٹ",
};
const words = (s) =>
  clean(s)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
function field(city, country, name, code) {
  return words(
    [city, country, aliases[words(country)] || "", name, code, cityAliases[code] || ""].join(" "),
  );
}
export function placeMatches(p, q) {
  const line = field(p.city, p.country, p.title, p.code);
  const query = words(q);
  return query ? query.split(" ").every((w) => line.includes(w)) : !q.trim();
}
// A metro code identifies a group. Always return a real airport for booking.
const metro = new Map([
  ["nyc", ["JFK", "LGA", "EWR"]],
  ["lon", ["LHR", "LGW", "LCY", "STN", "LTN", "SEN"]],
  ["par", ["CDG", "ORY", "BVA"]],
  ["tyo", ["HND", "NRT"]],
  ["chi", ["ORD", "MDW"]],
  ["yto", ["YYZ", "YTZ"]],
  ["was", ["DCA", "IAD", "BWI"]],
  ["mil", ["MXP", "LIN", "BGY"]],
]);
export function filterAirlines(list, query) {
  const q = words(query);
  if (!q) return query.trim() ? [] : list;
  const exact = list.find(([code]) => code.toLowerCase() === q);
  if (exact) return [exact];
  const names = { PK: "Pakistan International Airlines", SV: "Saudi Arabian Airlines" };
  return list.filter(([code, name]) => {
    const label = words(name + " " + (names[code] || ""));
    const tokens = q.split(" ").filter((t) => t !== code.toLowerCase());
    return label.replaceAll(" ", "").includes(tokens.join("")) || tokens.every((t) => label.includes(t));
  });
}
const index = new WeakMap();
export function prepare(data) {
  if (!index.has(data))
    index.set(
      data,
      Object.entries(data).map(([code, [city, country, name]]) => ({
        code,
        short: code.toLowerCase(),
        city: words(city),
        country: words(country),
        synonyms: aliases[words(country)]?.split(" "),
        text: field(city, country, name, code),
      })),
    );
  return index.get(data);
}
export function airportsMatching(data, query, omit) {
  const q = words(query),
    list = prepare(data);
  if (!q && String(query).trim()) return [];
  if (!q)
    return list
      .slice(0, 9)
      .map((a) => a.code)
      .filter((c) => c !== omit)
      .slice(0, 8);
  if (omit && q === omit.toLowerCase()) return [];
  const tokens = q.split(" ").map((t) => (t === "intl" ? "international" : t));
  const area = tokens.find((t) => metro.has(t));
  if (area) {
    const qualifiers = tokens.filter((t) => t !== area);
    return metro
      .get(area)
      .filter(
        (code) =>
          code !== omit &&
          Object.hasOwn(data, code) &&
          (!qualifiers.length ||
            qualifiers.every((t) => field(...data[code].slice(0, 3), code).includes(t))),
      );
  }
  const buckets = Array.from({ length: 8 }, () => []);
  for (const a of list) {
    if (a.code === omit || !a.text.includes(tokens[0])) continue;
    if (tokens.length > 1 && !tokens.every((t) => a.text.includes(t))) continue;
    const rank =
      a.short === q
        ? 0
        : a.city === q
          ? 1
          : a.synonyms?.includes(q)
            ? 2
            : a.city.startsWith(q)
              ? 3
              : a.short.startsWith(q)
                ? 4
                : tokens.includes(a.short) || a.city.includes(q)
                  ? 5
                  : a.country.startsWith(q)
                    ? 6
                    : 7;
    if (buckets[rank].length < 14) buckets[rank].push(a.code);
  }
  return buckets.flat().slice(0, 14);
}
export function stayNights(s) {
  return Math.round((Date.parse(s.end) - Date.parse(s.start)) / 86400000);
}
export function tripKey(s) {
  return JSON.stringify([
    s.mode,
    s.start,
    s.adults,
    s.ages,
    ...(s.mode === "Flights"
      ? [s.origin, s.destination, s.oneway ? null : s.end, s.cabin]
      : [clean(s.hotel), s.rooms, s.end]),
  ]);
}
export function restoreTrips(entries) {
  const seen = new Set(),
    trips = [];
  for (const entry of entries) {
    const data = entry?.data;
    if (
      !data ||
      !["Flights", "Hotels"].includes(data.mode) ||
      !Array.isArray(data.ages) ||
      typeof data.hotel !== "string" ||
      !/^[A-Z]{3}$/.test(data.origin) ||
      !/^[A-Z]{3}$/.test(data.destination) ||
      typeof data.oneway !== "boolean" ||
      typeof data.cabin !== "string" ||
      !Number.isInteger(data.rooms) ||
      data.rooms < 1 ||
      data.rooms > data.adults ||
      !realDay(data.start) ||
      valid(data, data.start)
    )
      continue;
    const key = tripKey(data);
    if (!seen.has(key)) trips.push({ key, data });
    seen.add(key);
  }
  return trips;
}
export function filterPackages(list, s) {
  return list.filter(
    (p) =>
      (s.region === "Anywhere" ||
        s.region === p.city ||
        s.region === p.country ||
        (s.region === "International" && p.country !== "Pakistan")) &&
      (!s.max || p.budget <= s.max) &&
      (s.duration === "Any duration" ||
        (s.duration === "Up to 4 days" && p.days.length <= 4) ||
        (s.duration === "5 to 6 days" && [5, 6].includes(p.days.length)) ||
        (s.duration === "7+ days" && p.days.length >= 7)),
  );
}

// Spherical great-circle distance for display. Flight paths may be longer.
export function separation(from, to) {
  if (!from || !to) return null;
  const rad = (n) => (n * Math.PI) / 180;
  const a = rad(from[3]),
    b = rad(to[3]),
    delta = rad(to[4] - from[4]);
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(delta / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(Math.min(1, h))));
}

export function brief(s, airports) {
  const flight = s.mode === "Flights";
  const route = flight
    ? (airports[s.origin]?.[0] || s.origin) +
      " (" +
      s.origin +
      ") to " +
      (airports[s.destination]?.[0] || s.destination) +
      " (" +
      s.destination +
      ")"
    : s.hotel;
  const request = flight
    ? "a " + (s.oneway ? "one-way" : "round-trip") + " flight from " + route
    : "a hotel in " + route;
  const lines = [
    "Hello, could you send a quote for " + request + "?",
    pretty(s.start, true) + (flight && s.oneway ? "" : " to " + pretty(s.end, true)),
    people(s) + (s.ages.length ? " (child ages " + s.ages.join(", ") + ")" : ""),
    flight ? s.cabin : plural(s.rooms, "room"),
  ];
  return { title: "Quote request for " + route, lines };
}
