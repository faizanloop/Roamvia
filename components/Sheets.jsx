import { useState, useEffect, Suspense, lazy } from "react";
import {
  MapPin,
  Clock,
  Search,
  ExternalLink,
  Plane,
  BedDouble,
  Share2,
  Copy,
  Download,
  Send,
  Mail,
  Bookmark,
  Check,
  X,
  Luggage,
  Ticket,
  Globe,
} from "lucide-react";
import Tickets from "./Tickets";
import { Img, Modal, Like, Counter } from "./Widgets";
import { places, byId, agency, money } from "../lib/data.mjs";
import {
  defaults,
  updateTravel,
  flightLinks,
  hotelLink,
  filterPackages,
  clean,
  placeMatches,
  stayNights,
  tripKey,
  ymd,
  addDays,
  pretty,
  people,
  valid,
  plural,
  separation,
  brief,
} from "../lib/search.mjs";

const RouteMap = lazy(() =>
  import("./RouteMap.jsx").catch(() => ({
    default: () => (
      <p role="alert" className="sheet-pad">
        The map could not load. You can still use your ticket. Reconnect and refresh, or open the
        standalone HTML for offline maps.
      </p>
    ),
  })),
);
function jump(href, label, kind = "solid") {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={kind}>
      {label}
      <ExternalLink size={16} />
    </a>
  );
}
function Empty({ title, text, label, action }) {
  return (
    <div className="empty">
      <div className="empty-symbol">
        <Luggage size={29} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <button onClick={action} className="solid">
        {label}
      </button>
    </div>
  );
}
function Explorer({ item, saved, view, onSave, unit, trips, airports, toggleTrip }) {
  const packs = item.type === "packages",
    favs = item.type === "saved";
  const [query, setQuery] = useState(item.resume?.query ?? ""),
    [region, setRegion] = useState(item.resume?.region ?? "All"),
    [sort, setSort] = useState(item.resume?.sort ?? "Featured"),
    [reset, setReset] = useState(item.resume?.reset ?? false);
  const pool = packs && item.data && !reset ? filterPackages(places, item.data) : places;
  let matches = pool.filter(
    (p) =>
      (!favs || saved.includes(p.id)) &&
      placeMatches(p, query) &&
      (region === "All" ||
        region === p.country ||
        (region === "International" && p.country !== "Pakistan")),
  );
  if (sort === "Lowest budget") matches.sort((a, b) => a.budget - b.budget);
  if (sort === "Shortest") matches.sort((a, b) => a.days.length - b.days.length);
  if (favs && !trips.length && !matches.length)
    return (
      <Empty
        title="Plan your first trip"
        text="Tap a heart on a destination or save a flight or hotel search to find it here."
        label="Browse destinations"
        action={() => view({ type: "explore" })}
      />
    );
  const restrictions =
    packs && item.data && !reset
      ? [
          item.data.region !== "Anywhere" && item.data.region,
          item.data.duration !== "Any duration" && item.data.duration,
          item.data.max > 0 && "Up to " + money(item.data.max, unit),
        ].filter(Boolean)
      : [];
  return (
    <div className="sheet-pad">
      {!favs && (
        <>
          <div className="textinput">
            <Search size={19} />
            <input
              type="search"
              aria-label="Find a destination"
              placeholder="Search a destination or country"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="filters">
            {(packs
              ? ["Featured", "Lowest budget", "Shortest"]
              : ["All", "Pakistan", "International"]
            ).map((x) => (
              <button
                key={x}
                aria-pressed={(packs ? sort : region) === x}
                onClick={() => (packs ? setSort(x) : setRegion(x))}
              >
                {x}
              </button>
            ))}
          </div>
          {restrictions.length > 0 && (
            <button className="restriction" onClick={() => setReset(true)}>
              {restrictions.join(" · ")}
              <X size={15} />
            </button>
          )}
        </>
      )}
      {favs && trips.length > 0 && (
        <>
          <h3>Saved searches</h3>
          <div className="saved-list">
            {trips.map(({ key, data }) => {
              const flight = data.mode === "Flights";
              return (
                <div className="saved-item" key={key}>
                  <button className="item-content" onClick={() => view({ type: "results", data })}>
                    {flight ? <Plane size={20} /> : <BedDouble size={20} />}
                    <span>
                      <strong>
                        {flight
                          ? (airports[data.origin]?.[0] || data.origin) +
                            " to " +
                            (airports[data.destination]?.[0] || data.destination)
                          : data.hotel}
                      </strong>
                      <small>
                        {pretty(data.start)}
                        {flight && data.oneway ? " · One way" : " – " + pretty(data.end)}
                      </small>
                      <small>
                        {people(data)} · {flight ? data.cabin : plural(data.rooms, "room")}
                      </small>
                    </span>
                  </button>
                  <button
                    className="icon-btn soft-icon"
                    aria-label="Remove search"
                    onClick={() => toggleTrip(data)}
                  >
                    <X size={17} />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      {favs && matches.length > 0 && <h3>Destinations</h3>}
      <div className="explore-grid">
        {matches.map((place) => (
          <div key={place.id} className="explore-item">
            <button
              className="explore-choice"
              onClick={() => view({ type: "detail", id: place.id }, { query, region, sort, reset })}
            >
              <Img id={packs ? place.cover : place.id} />
              <div>
                <strong>{packs ? place.title : place.city}</strong>
                <span>
                  {packs
                    ? place.days.length + " days · " + money(place.budget, unit) + " / person"
                    : place.country}
                </span>
              </div>
            </button>
            <Like {...{ place, onSave, saved }} />
          </div>
        ))}
      </div>
      {!matches.length && !favs && (
        <Empty
          title="No trips match"
          text="Try a different destination, trip length or budget."
          label="Show all trips"
          action={() => {
            setReset(true);
            setRegion("All");
            setQuery("");
          }}
        />
      )}
      {packs && <p className="micro">Planning estimates only. Airfare is separate.</p>}
      {favs && <p className="micro">Saved in this browser on this device.</p>}
    </div>
  );
}
function Detail({ item, saved, onSave, unit, view, s }) {
  s = item.resume || item.search || s;
  const p = byId[item.id],
    n = p.days.length;
  const [start, setStart] = useState(s.start >= ymd() ? s.start : defaults().start),
    [adults, setAdults] = useState(s.adults);
  const end = start ? addDays(start, n - 1) : "",
    good = start && start >= ymd();
  const plan = {
    id: p.id,
    start,
    adults,
    end,
    ages: s.ages,
    estimate: money(p.budget * (adults + s.ages.length), unit),
  };
  const route = updateTravel(s, {
    origin: s.origin === p.code ? "ISB" : s.origin,
    destination: p.code,
    hotel: p.city,
    oneway: false,
    start,
    end,
    adults,
    ages: s.ages,
  });
  return (
    <div className="sheet-pad">
      <div className="place-image">
        <Img id={p.id} large loading="eager" alt={p.city} />
        <Like saved={saved} place={p} onSave={onSave} />
      </div>
      <div className="detail-line">
        <span>
          <MapPin size={16} />
          {p.city}, {p.country}
        </span>
        <span>
          <Clock size={16} />
          {n} days, {n - 1} nights
        </span>
      </div>
      <h3 className="detail-title">{p.title}</h3>
      <p className="muted">{p.summary}</p>
      <ol className="days">
        {p.days.map((day, i) => (
          <li key={i}>
            <b>Day {i + 1}</b>
            <span>{day}</span>
          </li>
        ))}
      </ol>
      <div className="planning">
        <label className="date-input">
          <b>Start date</b>
          <input
            required
            type="date"
            min={ymd()}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <Counter label="Adults" n={adults} high={9 - s.ages.length} set={setAdults} />
        {good ? (
          <div className="est-line">
            <span>Estimated total</span>
            <strong>{plan.estimate}</strong>
          </div>
        ) : (
          <p className="error" role="alert">
            Choose a date from today onwards.
          </p>
        )}
        <p className="micro">
          {s.ages.length > 0 &&
            "Includes " +
              s.ages.length +
              (s.ages.length === 1 ? " child" : " children") +
              " at the same planning rate. "}
          Estimated lodging, transport and sightseeing. Flights and meals are separate.
        </p>
        <button
          className="solid fit"
          disabled={!good}
          onClick={() => view({ type: "quote", plan }, route)}
        >
          <Send size={18} />
          Prepare a quote request
        </button>
      </div>
      <div className="actions split">
        <button
          className="outline"
          disabled={!good}
          onClick={() =>
            view({ type: "results", fromPlan: true, data: { ...route, mode: "Flights" } }, route)
          }
        >
          <Plane size={17} />
          Find flights
        </button>
        <button
          className="outline"
          disabled={!good}
          onClick={() =>
            view({ type: "results", fromPlan: true, data: { ...route, mode: "Hotels" } }, route)
          }
        >
          <BedDouble size={17} />
          Find hotels
        </button>
      </div>
    </div>
  );
}
function Request({ item }) {
  const [notes, setNotes] = useState(""),
    [status, setStatus] = useState("");
  const t = item.plan,
    p = byId[t.id];
  const title = t.title || "Trip request for " + p.city;
  const intro = t.lines || [
    "Hello, could you send me a quote for " + p.title + " in " + p.city + "?",
    pretty(t.start, true) + " to " + pretty(t.end, true),
    "Group of " + people(t) + (t.ages.length ? " (child ages " + t.ages.join(", ") + ")" : ""),
    "Estimated land budget of " + t.estimate + " for the whole group.",
  ];
  const text = [
    ...intro,
    notes.trim(),
    "Please confirm availability, inclusions and the final price. Thank you!",
  ]
    .filter(Boolean)
    .join("\n");
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          text +
            (p
              ? "\n\nSuggested itinerary\n" +
                p.days.map((day, i) => "Day " + (i + 1) + " — " + day).join("\n")
              : ""),
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    a.download = "Roamvia-" + (p?.city || "Request") + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };
  return (
    <div className="sheet-pad">
      <p className="muted">
        Review the request and choose your agent in WhatsApp or email. Nothing is sent until you send it
        there.
      </p>
      <label className="notes">
        Special requests <span>Optional</span>
        <textarea
          rows={3}
          maxLength={600}
          placeholder="For example, include flights from Lahore and a family room"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setStatus("");
          }}
        />
      </label>
      <div className="quote-text">{text}</div>
      <div className="actions split">
        <a
          className="solid"
          rel="noopener noreferrer"
          target="_blank"
          href={"https://wa.me/" + agency.whatsapp + "?text=" + encodeURIComponent(text)}
        >
          <Share2 size={18} />
          WhatsApp
        </a>
        <a
          className="outline"
          href={
            "mailto:" +
            agency.email +
            "?subject=" +
            encodeURIComponent(title) +
            "&body=" +
            encodeURIComponent(text)
          }
        >
          <Mail size={18} />
          Email
        </a>
      </div>
      <div className="actions split">
        <button
          className="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setStatus("Request copied");
            } catch {
              setStatus("Select the message above to copy it.");
            }
          }}
        >
          <Copy size={17} />
          Copy
        </button>
        <button className="outline" onClick={download}>
          <Download size={17} />
          Download
        </button>
      </div>
      <div className="status" role="status">
        {status}
      </div>
    </div>
  );
}
function Results({ item, airports, trips, toggleTrip, edit, view }) {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    return () => {
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);

  const data = item.data,
    flight = data.mode === "Flights",
    saved = trips.some((t) => t.key === tripKey(data)),
    error = valid(data);
  const links = flight ? flightLinks(data) : [];
  const matching =
    !item.fromPlan &&
    places.find((p) => (flight ? p.code === data.destination : clean(p.city) === clean(data.hotel)));
  const distance = flight ? separation(airports[data.origin], airports[data.destination]) : null;
  function air(key) {
    return (
      <div className="airpoint">
        <b>{data[key]}</b>
        <span>{airports[data[key]]?.[0]}</span>
      </div>
    );
  }
  return (
    <div className="sheet-pad results">
      <div className="ticket">
        {flight ? (
          <div className="routes">
            {air("origin")}
            <span>
              <Plane size={22} fill="currentColor" />
              {distance !== null && (
                <small className="distance">{distance.toLocaleString("en-US")} km</small>
              )}
            </span>
            {air("destination")}
          </div>
        ) : (
          <h3 className="hotel-name">
            <BedDouble size={24} />
            {data.hotel} <small>{plural(stayNights(data), "night")}</small>
          </h3>
        )}
        <div className="ticket-details">
          <div>
            <small>{flight ? "Departure" : "Check-in"}</small>
            <strong>{pretty(data.start, true)}</strong>
          </div>
          {(!flight || !data.oneway) && (
            <div>
              <small>{flight ? "Return" : "Check-out"}</small>
              <strong>{pretty(data.end, true)}</strong>
            </div>
          )}
          <div>
            <small>{flight ? "Passengers" : "Guests"}</small>
            <strong>
              {people(data)}
              {data.ages.length > 0 && " (ages " + data.ages.join(", ") + ")"}
            </strong>
          </div>
          <div>
            <small>{flight ? "Cabin" : "Rooms"}</small>
            <strong>{flight ? data.cabin : data.rooms}</strong>
          </div>
        </div>
      </div>
      <div className="actions split">
        <button className="outline" onClick={() => edit(data)}>
          Edit search
        </button>
        <button
          className={"outline" + (saved ? " active" : "")}
          aria-pressed={saved}
          onClick={() => toggleTrip(data)}
        >
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
          {saved ? "Saved" : "Save search"}
        </button>
      </div>
      {error ? (
        <p className="error">Edit this search to continue. {error}</p>
      ) : (
        <>
          {flight && (
            <div className="rv-trip-actions">
              {distance !== null && (
                <button className="outline" onClick={() => view({ type: "map", data })}>
                  <Globe size={18} />
                  Explore route
                </button>
              )}
              <button className="rv-create solid fit" onClick={() => view({ type: "issue", data })}>
                <Ticket size={20} />
                Create trip ticket
              </button>
            </div>
          )}
          {matching && (
            <button
              className="match-trip"
              onClick={() => view({ type: "detail", id: matching.id, search: data })}
            >
              <Img id={matching.id} />
              <span>
                <b>{matching.title}</b>
                <small>{matching.days.length} days · View itinerary</small>
              </span>
              <MapPin size={18} />
            </button>
          )}
          <h3>{!online ? "Offline planning" : flight ? "Compare fares" : "Find available stays"}</h3>
          <p className="muted">
            {online
              ? "Check live prices and confirm your travel details with the provider."
              : "Save this search or download a request. Reconnect to check live availability."}
          </p>
          <div className="actions vertical">
            {online &&
              (flight ? (
                <>
                  {jump(links[0], "Search KAYAK")}
                  {jump(links[1], "Search Google Flights", "outline")}
                </>
              ) : (
                jump(hotelLink(data, item.unit), "Search Booking.com")
              ))}
            <button
              className="outline"
              onClick={() => view({ type: "quote", plan: brief(data, airports) })}
            >
              <Send size={16} />
              Prepare a quote request
            </button>
          </div>
          {distance !== null && (
            <p className="micro route-note">Distance follows the shortest path over Earth’s surface.</p>
          )}
        </>
      )}
    </div>
  );
}
export default function Sheets(props) {
  const { item, unit, close, goBack, toast } = props;
  const titles = {
    explore: "All destinations",
    saved: "Saved trips",
    results: item.data?.mode === "Flights" ? "Your flight search" : "Your hotel search",
    packages: "Holiday packages",
    detail: byId[item.id]?.city,
    quote: "Request a quote",
    about: "About Roamvia",
    map: "Route explorer",
    wallet: "My tickets",
    issue: item.id ? "Edit ticket" : "Create trip ticket",
    pass: "Trip ticket",
  };
  const grid = ["explore", "saved", "packages"].includes(item.type);
  const tickets = ["wallet", "issue", "pass"].includes(item.type);
  return (
    <Modal
      title={titles[item.type]}
      onClose={close}
      goBack={goBack}
      wide={grid || tickets || item.type === "map"}
      className={tickets ? "rv-dialog rv-" + item.type : ""}
    >
      {item.type === "map" ? (
        <Suspense fallback={<p className="sheet-pad">Drawing your route…</p>}>
          <RouteMap {...props} />
        </Suspense>
      ) : tickets ? (
        <Tickets {...props} />
      ) : grid ? (
        <Explorer {...props} />
      ) : item.type === "detail" ? (
        <Detail {...props} />
      ) : item.type === "quote" ? (
        <Request {...props} />
      ) : item.type === "results" ? (
        <Results {...props} item={{ ...item, unit }} />
      ) : (
        <div className="sheet-pad about">
          <p>
            Roamvia is an independent trip planner for travellers starting in Pakistan. Use it to plan an
            itinerary, compare routes or share a request with your chosen travel agent.
          </p>
          <h3>Prices and reservations</h3>
          <p>
            Itinerary budgets and currency conversions are examples. Roamvia creates personal trip plans.
            It does not issue airline tickets, take payments or guarantee inventory. Airlines and booking
            providers manage their own bookings. Their names and logos identify their sites and do not
            imply a partnership.
          </p>
          <h3>Your information</h3>
          <p>
            Saved tickets, nicknames, destinations, searches and currency preferences are stored in this
            browser. Travel details are shared with an external service when you follow a search link or
            open a sharing app. Review your message before sending. Avoid including payment or passport
            information.
          </p>
          <h3>Sources</h3>
          <p>
            Airport directory from{" "}
            <a href="https://ourairports.com/data/" target="_blank" rel="noreferrer">
              OurAirports
            </a>
            . Photography from{" "}
            <a href="https://unsplash.com/" target="_blank" rel="noreferrer">
              Unsplash
            </a>
            . Travel availability is subject to change.
          </p>
        </div>
      )}
      <div role="status" className={"toast" + (toast ? " show" : "")}>
        <Check size={16} />
        {toast}
      </div>
    </Modal>
  );
}
