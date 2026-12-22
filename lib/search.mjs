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
export function pretty(day, longs = false) {
  if (!day) return "Select date";
  return toDate(day).toLocaleDateString(
    "en-GB",
    longs
      ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
      : { day: "numeric", month: "short", year: "numeric" },
  );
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
export function valid(s, today = ymd()) {
  if (s.mode === "Packages") return "";
  if (s.mode === "Flights" && (!s.origin || !s.destination || s.origin === s.destination))
    return "Choose two different airports.";
  if (s.mode === "Hotels" && !s.hotel.trim()) return "Choose a city or hotel.";
  if (!s.start || s.start < today) return "Choose a start date from today onwards.";
  if (!(s.mode === "Flights" && s.oneway) && (!s.end || s.end <= s.start))
    return "Choose a later end date.";
  if (s.adults < 1 || s.adults + s.ages.length > 9 || s.ages.some((a) => a < 2 || a > 11))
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
export function airportsMatching(data, query, omit) {
  const q = clean(query);
  const result = Object.keys(data).filter((i) => i !== omit);
  if (!q) return result.slice(0, 8);
  const hits = [];
  for (const code of result) {
    const [city, country, name] = data[code],
      c = clean(city),
      k = code.toLowerCase();
    const rank =
      k === q
        ? 0
        : c === q
          ? 1
          : c.startsWith(q)
            ? 2
            : k.startsWith(q)
              ? 3
              : c.includes(q)
                ? 4
                : clean(country).startsWith(q)
                  ? 5
                  : clean(name + " " + country).includes(q)
                    ? 6
                    : 99;
    if (rank !== 99) hits.push([code, rank]);
  }
  return hits
    .sort((a, b) => a[1] - b[1])
    .slice(0, 14)
    .map((h) => h[0]);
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
    ? airports[s.origin]?.[0] +
      " (" +
      s.origin +
      ") to " +
      airports[s.destination]?.[0] +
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
