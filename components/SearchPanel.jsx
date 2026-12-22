import { useState, useRef, useEffect } from "react";
import {
  Plane,
  BedDouble,
  TreePalm,
  PlaneTakeoff,
  PlaneLanding,
  ArrowLeftRight,
  CalendarDays,
  MapPin,
  CalendarRange,
  Wallet,
  Search,
  X,
  ChevronDown,
} from "lucide-react";
import { Dropdown, List, Guests, AirportList, StayList, Calendar } from "./Widgets";
import { places, money } from "../lib/data.mjs";
import { people, pretty, plural, valid } from "../lib/search.mjs";

const tabs = [
  ["Flights", Plane],
  ["Hotels", BedDouble],
  ["Packages", TreePalm],
];

export default function SearchPanel({
  s,
  change,
  airports,
  loadAirports,
  loading,
  failed,
  unit,
  submit,
  open,
  setOpen,
}) {
  const [error, setError] = useState("");
  const root = useRef(null);
  const flight = s.mode === "Flights",
    hotel = s.mode === "Hotels",
    pack = s.mode === "Packages";
  const names = {
    trip: "Trip type",
    travellers: "Travellers",
    cabin: "Cabin class",
    origin: "Flying from",
    destination: "Flying to",
    hotel: "Destination",
    start: hotel ? "Check-in" : "Departure",
    end: hotel ? "Check-out" : "Return",
    region: "Where to?",
    duration: "Trip length",
    max: "Budget per person",
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen("");
    };
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen("");
        root.current?.querySelector("[aria-expanded=true]")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open, setOpen]);
  useEffect(() => {
    setError("");
  }, [s]);
  function toggle(name) {
    if (name === "origin" || name === "destination") loadAirports();
    setOpen(open === name ? "" : name);
  }
  function choose(name, value) {
    change({ [name]: value });
    setOpen(name === "start" && !(flight && s.oneway) ? "end" : "");
  }
  function option(name, options) {
    return <List value={s[name]} options={options} choose={(v) => choose(name, v)} />;
  }
  function content() {
    switch (open) {
      case "trip":
        return (
          <List
            options={[
              [false, "Round trip"],
              [true, "One way"],
            ]}
            value={s.oneway}
            choose={(v) => choose("oneway", v)}
          />
        );
      case "travellers":
        return <Guests s={s} change={change} done={() => setOpen("")} />;
      case "cabin":
        return option("cabin", ["Economy", "Premium economy", "Business", "First class"]);
      case "origin":
      case "destination":
        return (
          <AirportList
            omit={s[open === "origin" ? "destination" : "origin"]}
            airports={airports}
            loading={loading}
            failed={failed}
            retry={loadAirports}
            choose={(v) => choose(open, v)}
          />
        );
      case "start":
      case "end":
        return <Calendar part={open} s={s} pick={(v) => choose(open, v)} />;
      case "hotel":
        return <StayList choose={(v) => choose(open, v)} />;
      case "region":
        return option("region", [
          "Anywhere",
          "Pakistan",
          "International",
          ...places.map((p) => p.city).sort(),
        ]);
      case "duration":
        return option("duration", ["Any duration", "Up to 4 days", "5 to 6 days", "7+ days"]);
      case "max":
        return option("max", [
          [0, "Any budget"],
          ...[80000, 160000, 220000, 300000, 400000].map((m) => [m, "Up to " + money(m, unit)]),
        ]);
    }
  }
  const picker = (name) =>
    open === name ? (
      <>
        <div className="popover-mask" onClick={() => setOpen("")} />
        <div className={"popover pop-" + name} role="dialog" aria-label={names[name]}>
          <div className="pop-title">
            <strong>{names[name]}</strong>
            <button className="icon-btn" aria-label="Close picker" onClick={() => setOpen("")}>
              <X size={19} />
            </button>
          </div>
          {content()}
        </div>
      </>
    ) : null;
  function menu(name, value) {
    return (
      <div className="field-wrap">
        <Dropdown
          aria={names[name] + ", " + value}
          name={value}
          onClick={() => toggle(name)}
          active={open === name}
        />
        {picker(name)}
      </div>
    );
  }
  function field(name, label, Icon, value, code = "") {
    return (
      <div className={"field-wrap box-" + name}>
        <button
          className={"box" + (open === name ? " current" : "")}
          onClick={() => toggle(name)}
          aria-haspopup="dialog"
          aria-expanded={open === name}
          aria-label={label + ", " + value + " " + code}
        >
          <Icon className="box-icon" size={22} strokeWidth={1.85} />
          <span className="box-text">
            <span className="label">{label}</span>
            <span className="box-value">
              <strong>{value}</strong>
              {code && <small>{code}</small>}
            </span>
          </span>
          {pack && <ChevronDown className="box-chevron" size={17} />}
        </button>
        {picker(name)}
      </div>
    );
  }
  function go() {
    setOpen("");
    const issue = valid(s);
    if (issue) {
      setError(issue);
      return;
    }
    submit(s);
  }
  return (
    <div className="search-panel" id="search" ref={root} aria-label="Travel search" role="search">
      <div className="search-top">
        <div className="modes" role="group" aria-label="Search type">
          {tabs.map(([label, Icon]) => (
            <button
              aria-pressed={s.mode === label}
              className={"mode" + (s.mode === label ? " chosen-mode" : "")}
              key={label}
              onClick={() => {
                setOpen("");
                change({ mode: label });
              }}
            >
              <Icon className={label === "Flights" ? "flight-symbol" : ""} size={20} strokeWidth={2} />
              {label}
            </button>
          ))}
        </div>
        <div className="options">
          {flight && menu("trip", s.oneway ? "One way" : "Round trip")}
          {!pack && menu("travellers", people(s) + (hotel ? " · " + plural(s.rooms, "room") : ""))}
          {flight && menu("cabin", s.cabin)}
          {pack && <span className="micro">Estimates per person in {unit}</span>}
        </div>
      </div>
      <div
        className={
          "search-bottom " + (flight ? (s.oneway ? "single" : "round") : hotel ? "hotels" : "pack")
        }
      >
        {flight && (
          <div className="route-pair">
            {field("origin", "From", PlaneTakeoff, airports[s.origin]?.[0] || s.origin, s.origin)}
            <button
              aria-label="Swap airports"
              className="switch icon-btn"
              onClick={() => {
                change({ origin: s.destination, destination: s.origin });
                setOpen("");
              }}
            >
              <ArrowLeftRight size={17} strokeWidth={2.2} />
            </button>
            {field(
              "destination",
              "To",
              PlaneLanding,
              airports[s.destination]?.[0] || s.destination,
              s.destination,
            )}
          </div>
        )}
        {hotel && field("hotel", "Destination", MapPin, s.hotel)}
        {pack ? (
          <>
            {field("region", "Destination", MapPin, s.region)}
            {field("duration", "Trip length", CalendarRange, s.duration)}
            {field(
              "max",
              "Budget per person",
              Wallet,
              s.max ? "Up to " + money(s.max, unit) : "Any budget",
            )}
          </>
        ) : (
          <div className="date-pair">
            {field("start", hotel ? "Check-in" : "Departure", CalendarDays, pretty(s.start))}
            {(hotel || !s.oneway) &&
              field("end", hotel ? "Check-out" : "Return", CalendarDays, pretty(s.end))}
          </div>
        )}
        <button className="solid search-btn" onClick={go}>
          <Search size={21} strokeWidth={2.45} />
          Search {s.mode.toLowerCase()}
        </button>
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
