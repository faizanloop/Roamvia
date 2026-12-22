"use client";
import { asset, cropSet } from "../lib/assets.mjs";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Heart,
  Ticket,
  Globe,
  MapPin,
  Clock,
  ExternalLink,
  Plus,
  Check,
} from "lucide-react";
import { Img, Like, Dropdown, List } from "./Widgets";
import SearchPanel from "./SearchPanel";
import Sheets from "./Sheets";
import { walletKey, restoreTickets } from "../lib/tickets.mjs";
import featuredAirports from "../lib/featured.json";
import { byId, places, scenes, airlines, featured, money, questions, currencies } from "../lib/data.mjs";
import {
  defaults,
  ymd,
  updateTravel,
  prepare,
  filterAirlines,
  restoreTrips,
  tripKey,
} from "../lib/search.mjs";

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Roamvia home">
      <svg viewBox="0 0 48 42" width="44" height="39" fill="currentColor" aria-hidden="true">
        <path d="M1 19.76 45.46 1.1c.73-.31 1.47.4 1.14 1.12L29.31 40.1c-.36.78-1.47.81-1.87.05l-7.22-13.91L39.36 7.6 15.85 23.49 1.09 21.45c-.86-.12-.95-1.3-.09-1.69Z" />
        <path d="M16.88 28.18 21.8 37.7 12.2 40.5Z" fill="#ff693a" />
      </svg>
      Roamvia
    </a>
  );
}
const nav = [
  ["Home", "home"],
  ["Destinations", "destinations"],
  ["Packages", "packages"],
  ["Airlines", "airlines"],
];
function Header({ count, ticketCount, unit, setUnit, view }) {
  const [menu, setMenu] = useState(""),
    [scrolled, setScrolled] = useState(false),
    [active, setActive] = useState("home");
  const ref = useRef(null);
  useEffect(() => {
    const move = () => {
      setScrolled(window.scrollY > 60);
      setActive(
        [...nav]
          .reverse()
          .find(([, id]) => document.getElementById(id)?.getBoundingClientRect().top <= 126)?.[1] ||
          "home",
      );
    };
    move();
    window.addEventListener("scroll", move, { passive: true });
    const close = (e) => {
      if (e.key === "Escape" || (e.type === "pointerdown" && !ref.current?.contains(e.target)))
        setMenu("");
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("scroll", move);
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <header ref={ref} className={scrolled || menu === "nav" ? "sticky" : ""}>
      <div className="wrap head-inner">
        <div onClick={() => setMenu("")}>
          <Brand />
        </div>
        <nav className={menu === "nav" ? "nav-open" : ""} aria-label="Main">
          {nav.map(([label, id]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setMenu("")}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="utilities">
          <div className="currency">
            <Dropdown
              icon={Globe}
              name={unit}
              aria={"Currency, " + unit}
              active={menu === "unit"}
              onClick={() => setMenu(menu === "unit" ? "" : "unit")}
            />
            {menu === "unit" && (
              <div className="currency-menu" role="dialog" aria-label="Currency">
                <h4>Package currency</h4>
                <List
                  options={Object.keys(currencies)}
                  value={unit}
                  choose={(u) => {
                    setUnit(u);
                    setMenu("");
                  }}
                />
                <p className="micro">Fixed conversions for planning only.</p>
              </div>
            )}
          </div>
          <button
            aria-label={"Saved items, " + count}
            className="saved-btn"
            onClick={() => {
              setMenu("");
              view({ type: "saved" });
            }}
          >
            <Heart size={18} strokeWidth={2.1} />
            <span>Saved</span>
            {count > 0 && <b>{count}</b>}
          </button>
          <button
            className="rv-wallet-link"
            aria-label={"My tickets, " + ticketCount}
            onClick={() => {
              setMenu("");
              view({ type: "wallet" });
            }}
          >
            <Ticket size={19} />
            <span>My tickets</span>
            {ticketCount > 0 && <b>{ticketCount}</b>}
          </button>
          <button
            className="mobile-menu icon-btn"
            aria-expanded={menu === "nav"}
            aria-label="Menu"
            onClick={() => setMenu(menu === "nav" ? "" : "nav")}
          >
            {menu === "nav" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Hero({ view, children }) {
  const [idx, setIdx] = useState(0),
    [ready, setReady] = useState(0);
  const scene = scenes[ready];
  const rotate = (step) => setIdx((i) => (i + step + scenes.length) % scenes.length);
  return (
    <section className="hero" id="home" aria-label="Explore destinations">
      <div className="landscape">
        {[...new Set([ready, idx])].map((i) => {
          const src = "/images/" + scenes[i].image;
          return (
            <picture key={src}>
              {i === 0 && (
                <source media="(max-width: 940px)" srcSet={asset("/images/goreme-mobile.webp")} />
              )}
              <img
                alt={scenes[i].alt}
                className={"scene scene-" + i + (i !== ready ? " waiting" : "")}
                src={asset(src + "-1600.webp")}
                srcSet={cropSet(src, [900, 1600, 2304])}
                sizes="100vw"
                fetchPriority="high"
                onLoad={() => {
                  if (i === idx) setReady(i);
                }}
                onError={() => setIdx(ready)}
              />
            </picture>
          );
        })}
      </div>
      <div className="wrap">
        <div className="cover-content">
          <div className="headline">
            <h1>Where to next?</h1>
          </div>
          <div className="slide-actions">
            <button
              className="pin"
              onClick={() => view({ type: "detail", id: scene.id })}
              aria-live="polite"
            >
              <MapPin size={17} />
              {scene.place}
            </button>
            <button className="icon-btn glass" onClick={() => rotate(-1)} aria-label="Previous photo">
              <ChevronLeft size={21} />
            </button>
            <button className="icon-btn glass" onClick={() => rotate(1)} aria-label="Next photo">
              <ChevronRight size={21} />
            </button>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
export function PlaceCard({ place, saved, onSave, open }) {
  return (
    <article className={"destination photo-" + place.id}>
      <button className="dest-tile" onClick={() => open(place.id)}>
        <Img id={place.id} />
        <div className="caption">
          <h3>{place.city}</h3>
          <span>{place.country}</span>
        </div>
      </button>
      <Like place={place} saved={saved} onSave={onSave} />
    </article>
  );
}
function PackageTile({ place, open, saved, onSave, unit }) {
  return (
    <article className="package">
      <button className="pack-main" onClick={() => open(place.id)}>
        <div className="pack-cover">
          <Img id={place.cover} />
          <span className="badge">
            <Clock size={15} />
            {place.days.length} days
          </span>
        </div>
        <div className="pack-body">
          <div className="small-line">
            <MapPin size={15} />
            {place.city}, {place.country}
          </div>
          <h3>{place.title}</h3>
          <p>
            <strong>{money(place.budget, unit)}</strong> / person
          </p>
        </div>
      </button>
      <Like place={place} saved={saved} onSave={onSave} />
    </article>
  );
}
function TitleRow({ id, title, action, label }) {
  return (
    <div className="title-row">
      <h2 id={id}>{title}</h2>
      <button onClick={action} className="outline">
        {label}
      </button>
    </div>
  );
}
function Bottom({ view }) {
  const [term, setTerm] = useState("");
  const carriers = filterAirlines(airlines, term);
  return (
    <>
      <section id="airlines" className="wrap section airline-section" aria-labelledby="airline-heading">
        <div className="title-row">
          <h2 id="airline-heading">Airlines</h2>
          <label className="textinput airline-filter">
            <Search size={17} />
            <input
              aria-label="Search airlines"
              type="search"
              placeholder="Airline or code"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
        </div>
        {!carriers.length && (
          <p role="status">
            No matching airlines.{" "}
            <button className="inline" onClick={() => setTerm("")}>
              Show all
            </button>
          </p>
        )}
        <div className="airlines">
          {carriers.map(([code, name, url]) => (
            <a key={code} href={url} target="_blank" rel="noopener noreferrer">
              <img loading="lazy" src={asset("/logos/" + code + ".png")} alt="" width="46" height="46" />
              <b>{name}</b>
              <ExternalLink size={16} />
            </a>
          ))}
        </div>
      </section>
      <section className="wrap faq section">
        <div>
          <h2>Before you go</h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q} name="faq">
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <div className="wrap">
          <div className="footer-top">
            <Brand />
            <div>
              {nav.slice(1).map(([label, id]) => (
                <a key={id} href={"#" + id}>
                  {label}
                </a>
              ))}
              <button onClick={() => view({ type: "saved" })}>Saved</button>
              <button onClick={() => view({ type: "about" })}>About & privacy</button>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Roamvia</span>
            <span>Bookings and payments take place on provider sites.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
export default function Travel() {
  const [s, setS] = useState(() => ({ ...defaults(), start: "", end: "" }));
  const [airports, setAirports] = useState(featuredAirports),
    [loading, setLoading] = useState(false),
    [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState([]),
    [trips, setTrips] = useState([]),
    [unit, setUnit] = useState("PKR"),
    [hydrated, setHydrated] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [storageOk, setStorageOk] = useState(true);
  function writeTickets(next) {
    setTickets(next);
    try {
      localStorage.setItem(walletKey, JSON.stringify(next));
      setStorageOk(true);
    } catch {
      setStorageOk(false);
    }
  }
  useEffect(() => {
    try {
      setTickets(restoreTickets(localStorage.getItem(walletKey)));
    } catch {
      setStorageOk(false);
    }
    const sync = (e) => {
      if (e.key === walletKey || e.key === null) setTickets(restoreTickets(e.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function replace(item) {
    setStack((stack) => (item.type === "wallet" ? [item] : [...stack.slice(0, -1), item]));
  }
  const [stack, setStack] = useState([]),
    [open, setOpen] = useState(""),
    [toast, setToast] = useState("");
  const timer = useRef(null),
    inFlight = useRef(false);
  function notify(message) {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(""), 2300);
  }
  function loadAirports() {
    if (airports !== featuredAirports || loading || inFlight.current) return;
    if (window.ROAMVIA_AIRPORTS) {
      setAirports(window.ROAMVIA_AIRPORTS);
      return;
    }
    inFlight.current = true;
    setLoading(true);
    setFailed(false);
    fetch("/airports.json")
      .then((res) => {
        if (!res.ok) throw Error("offline");
        return res.json();
      })
      .then((a) => {
        if (!a?.ISB || !a?.DXB) throw Error("Invalid airport list");
        setAirports(a);
      })
      .catch(() => setFailed(true))
      .finally(() => {
        inFlight.current = false;
        setLoading(false);
      });
  }
  useEffect(() => {
    setS(defaults());
    const wait = setTimeout(loadAirports, 450);
    try {
      const data = JSON.parse(localStorage.getItem("roamvia.v1") || "{}");
      if (Array.isArray(data.saved)) setSaved(data.saved.filter((id) => Object.hasOwn(byId, id)));
      if (Array.isArray(data.trips)) {
        const list = restoreTrips(data.trips);
        setTrips(list);
        if (
          list.some(
            (t) =>
              t.data.mode === "Flights" &&
              (!featuredAirports[t.data.origin] || !featuredAirports[t.data.destination]),
          )
        )
          loadAirports();
      }
      if (Object.hasOwn(currencies, data.unit)) setUnit(data.unit);
    } catch {}
    setHydrated(true);
    return () => {
      clearTimeout(timer.current);
      clearTimeout(wait);
    };
  }, []);
  useEffect(() => {
    if (hydrated)
      try {
        localStorage.setItem("roamvia.v1", JSON.stringify({ saved, trips, unit }));
      } catch {
        if (saved.length || trips.length) notify("Saved for this visit only");
      }
  }, [saved, trips, unit, hydrated]);
  useEffect(() => {
    if (airports !== featuredAirports) prepare(airports);
  }, [airports]);
  function view(item, resume) {
    setOpen("");
    setToast("");
    setStack((st) => {
      const previous = st.at(-1);
      if (!previous) return [item];
      const parent = resume ? { ...previous, resume } : previous;
      return [...st.slice(0, -1), parent, item];
    });
  }
  function back() {
    setStack((st) => st.slice(0, -1));
  }
  function close() {
    setStack([]);
  }
  function onSave(id) {
    const isSaved = saved.includes(id);
    setSaved((list) => (isSaved ? list.filter((x) => x !== id) : [...list, id]));
    notify(byId[id].city + (isSaved ? " removed" : " saved"));
  }
  function toggleTrip(data) {
    const key = tripKey(data);
    const nowSaved = trips.some((t) => t.key === key);
    setTrips((arr) => (nowSaved ? arr.filter((t) => t.key !== key) : [{ key, data }, ...arr]));
    notify(nowSaved ? "Search removed" : "Search saved");
  }
  function change(patch) {
    setS((prev) => updateTravel(prev, patch));
  }
  function edit(data) {
    close();
    setOpen("");
    const current = ymd();
    const dates =
      data.start < current ? { start: defaults(current).start, end: defaults(current).end } : {};
    setS({ ...data, ...dates });
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    if (data.start < current) notify("Dates updated. Please review your search.");
  }
  function submit(data) {
    view({ type: data.mode === "Packages" ? "packages" : "results", data });
  }
  function openPlace(id) {
    view({ type: "detail", id });
  }
  const current = stack.at(-1);
  return (
    <>
      <Header
        ticketCount={tickets.length}
        unit={unit}
        setUnit={setUnit}
        count={saved.length + trips.length}
        view={view}
      />
      <main>
        <Hero view={view}>
          <SearchPanel
            {...{ s, change, airports, loadAirports, loading, failed, unit, submit, open, setOpen }}
          />
        </Hero>
        <section id="destinations" className="wrap section popular" aria-labelledby="popular-heading">
          <TitleRow
            id="popular-heading"
            title="Popular destinations"
            label="View all"
            action={() => view({ type: "explore" })}
          />
          <div className="cards">
            {places.slice(0, 4).map((place) => (
              <PlaceCard {...{ place, saved, onSave }} key={place.id} open={openPlace} />
            ))}
          </div>
        </section>
        <section id="packages" className="wrap section packages" aria-labelledby="package-heading">
          <TitleRow
            id="package-heading"
            title="Featured packages"
            label="All packages"
            action={() => view({ type: "packages" })}
          />
          <div className="package-grid">
            {featured.map((id) => (
              <PackageTile {...{ saved, onSave, unit }} key={id} place={byId[id]} open={openPlace} />
            ))}
          </div>
          <p className="note">
            Estimated land costs per person, excluding flights. Final quotes depend on your dates.
          </p>
        </section>
        <Bottom view={view} />
      </main>
      {current && (
        <Sheets
          key={stack.length + "-" + current.type}
          {...{
            item: current,
            tickets,
            writeTickets,
            replace,
            storageOk,
            view,
            close,
            goBack: stack.length > 1 ? back : null,
            saved,
            onSave,
            trips,
            toggleTrip,
            unit,
            s,
            airports,
            edit,
            notify,
            toast,
          }}
        />
      )}
      {!current && (
        <div role="status" className={"toast" + (toast ? " show" : "")}>
          <Check size={17} />
          {toast}
        </div>
      )}
    </>
  );
}
