import { asset, cropSet } from "../lib/assets.mjs";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Heart,
  X,
  Plane,
  Search,
  MapPin,
  Building2,
} from "lucide-react";
import {
  toDate,
  ymd,
  addDays,
  pretty,
  calendarWindow,
  airportsMatching,
  clean,
  placeMatches,
} from "../lib/search.mjs";
import { places } from "../lib/data.mjs";

export const Img = ({ id, alt = "", large = false, loading = "lazy", className = "" }) => (
  <img
    alt={alt}
    className={className}
    loading={loading}
    decoding="async"
    width="960"
    height="930"
    src={asset("/images/" + id + "-480.webp")}
    srcSet={cropSet("/images/" + id, [480, 960])}
    sizes={
      large ? "(max-width:650px) 100vw, 640px" : "(max-width:650px) 69vw, (max-width:980px) 45vw, 340px"
    }
  />
);
export function Like({ place, saved, onSave }) {
  const liked = saved.includes(place.id);
  return (
    <button
      className={"like icon-btn" + (liked ? " liked" : "")}
      onClick={() => onSave(place.id)}
      aria-label={(liked ? "Unsave " : "Save ") + place.city}
      aria-pressed={liked}
    >
      <Heart size={19} strokeWidth={2} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
export function Modal({ title, onClose, children, wide = false, goBack, className = "" }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const prev = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      className={(wide ? "wide " : "") + className}
      ref={dialog}
      aria-labelledby="modal-heading"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="modal-body">
        <div className="modal-top">
          {goBack && (
            <button className="soft-icon icon-btn" aria-label="Go back" onClick={goBack}>
              <ChevronLeft size={21} />
            </button>
          )}
          <h2 id="modal-heading">{title}</h2>
          <button type="button" className="soft-icon icon-btn" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Dropdown({ name, icon: Icon, children, onClick, active, className = "", aria }) {
  return (
    <button
      aria-label={aria}
      aria-haspopup="dialog"
      aria-expanded={!!active}
      type="button"
      onClick={onClick}
      className={"dropdown " + (active ? "selected " : "") + className}
    >
      {Icon && <Icon size={17} />}
      {name || children}
      <ChevronDown strokeWidth={2.2} size={15} />
    </button>
  );
}
export function List({ options, value, choose }) {
  return (
    <div className="list" role="group">
      {options.map((opt) => {
        const [key, label] = Array.isArray(opt) ? opt : [opt, opt];
        return (
          <button
            type="button"
            className={"opt " + (key === value ? "selected" : "")}
            aria-pressed={key === value}
            key={key}
            onClick={() => choose(key)}
          >
            {label}
            {key === value && <Check size={17} />}
          </button>
        );
      })}
    </div>
  );
}
export function Counter({ label, description, n, low = 1, high = 9, set }) {
  return (
    <div className="counter">
      <div>
        <strong>{label}</strong>
        {description && <p>{description}</p>}
      </div>
      <div className="count">
        <button
          aria-label={"Remove " + label.toLowerCase()}
          className="icon-btn"
          disabled={n <= low}
          onClick={() => set(n - 1)}
        >
          <Minus size={16} />
        </button>
        <b>{n}</b>
        <button
          aria-label={"Add " + label.toLowerCase()}
          className="icon-btn"
          disabled={n >= high}
          onClick={() => set(n + 1)}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
export function Guests({ s, change, done }) {
  return (
    <div className="guest-pop">
      <Counter
        label="Adults"
        description="Age 12 and up"
        n={s.adults}
        high={9 - s.ages.length}
        set={(adults) => change({ adults })}
      />
      <Counter
        label="Children"
        description="Ages 2–11"
        n={s.ages.length}
        low={0}
        high={9 - s.adults}
        set={(n) => change({ ages: n > s.ages.length ? [...s.ages, 7] : s.ages.slice(0, n) })}
      />
      {s.ages.length > 0 && (
        <div className="ages">
          {s.ages.map((age, i) => (
            <label key={i}>
              Child {i + 1}
              <span className="select-wrap">
                <select
                  value={age}
                  onChange={(e) =>
                    change({ ages: s.ages.map((a, j) => (i === j ? Number(e.target.value) : a)) })
                  }
                >
                  {Array.from({ length: 10 }, (_, a) => (
                    <option key={a} value={a + 2}>
                      {a + 2} yrs
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </span>
            </label>
          ))}
        </div>
      )}
      {s.mode === "Hotels" && (
        <Counter
          label="Rooms"
          description="One adult per room minimum"
          n={s.rooms}
          high={s.adults}
          set={(rooms) => change({ rooms })}
        />
      )}
      <button className="solid fit" onClick={done}>
        Done
      </button>
    </div>
  );
}
export function AirportList({ omit, choose, airports, loading, failed, retry, draft, clearError }) {
  const [term, setTerm] = useState("");
  const matches = airportsMatching(airports, term, omit);
  const input = useRef(null);
  const [index, highlight] = useState(0);
  const active = Math.min(index, matches.length - 1);
  const ready = !loading || matches[active] === term.trim().toUpperCase();
  useEffect(() => {
    draft.current = term.trim() ? { value: ready ? matches[active] : null } : null;
  }, [term, ready, matches[active]]);
  function editTerm(value) {
    setTerm(value);
    highlight(0);
    input.current.closest(".place-list").querySelector(".place-results").scrollTop = 0;
  }
  function navigate(e) {
    if (e.nativeEvent.isComposing) return;
    if (!matches.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (ready) choose(matches[active]);
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const n = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
    highlight(n);
    document
      .getElementById("airport-" + matches[n])
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  return (
    <div className="place-list">
      <div className="textinput">
        <Search size={18} />
        <input
          autoFocus
          autoComplete="off"
          aria-label="City, country or airport"
          placeholder="City, country or airport"
          value={term}
          role="combobox"
          aria-controls="airport-list"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-activedescendant={matches.length ? "airport-" + matches[active] : undefined}
          maxLength={90}
          ref={input}
          onChange={(e) => editTerm(e.target.value)}
          onKeyDown={navigate}
        />
        {term && (
          <button
            type="button"
            aria-label="Clear airport search"
            className="icon-btn clear-query"
            onClick={() => {
              editTerm("");
              clearError();
              input.current.focus();
            }}
          >
            <X size={17} />
          </button>
        )}
      </div>
      <div className="mini-title" role="status">
        {!term.trim()
          ? "Popular airports"
          : loading
            ? "Loading airports…"
            : matches.length
              ? "Matching airports"
              : "No airports found"}
      </div>
      {failed && (
        <button className="inline" onClick={retry}>
          Load full airport list
        </button>
      )}
      <div className="place-results" id="airport-list" role="listbox" aria-label="Airports">
        {matches.length ? (
          matches.map((i, n) => (
            <button
              key={i}
              id={"airport-" + i}
              role="option"
              aria-selected={n === active}
              className="airport-option"
              onClick={() => choose(i)}
            >
              <Plane size={17} />
              <span>
                <strong>
                  {airports[i][0]}, {airports[i][1]}
                </strong>
                <small>{airports[i][2]}</small>
              </span>
              <b>{i}</b>
            </button>
          ))
        ) : (
          <p className="muted">
            {term.trim().toUpperCase() === omit
              ? "This airport is already on your route. Choose a different one."
              : loading
                ? "Checking the full directory…"
                : "Try another city or airport code."}
          </p>
        )}
      </div>
    </div>
  );
}
export function StayList({ choose, draft }) {
  const [q, setQ] = useState("");
  const results = places.filter((p) => placeMatches(p, q));
  const best =
    results.find((p) => clean(p.city) === clean(q) || clean(p.code) === clean(q)) ||
    (q.trim().length >= 3 && results.length === 1 && clean(results[0].city).startsWith(clean(q))
      ? results[0]
      : null);
  const choice = best?.city || q.trim();
  useEffect(() => {
    draft.current = choice ? { value: choice } : null;
  }, [choice]);
  return (
    <div className="place-list">
      <div className="textinput">
        <Search size={18} />
        <input
          autoComplete="off"
          autoFocus
          aria-label="Search for a destination or hotel"
          placeholder="City or hotel name"
          value={q}
          maxLength={80}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (!e.nativeEvent.isComposing && e.key === "Enter" && choice) choose(choice);
          }}
        />
      </div>
      <div className="mini-title">{q ? "Your destination" : "Popular stays"}</div>
      <div className="place-results">
        {q.trim() && !best && (
          <button className="airport-option" onClick={() => choose(q.trim())}>
            <Building2 size={18} />
            <span>
              Search for <strong>{q}</strong>
            </span>
          </button>
        )}
        {results.map((p) => (
          <button className="airport-option" key={p.id} onClick={() => choose(p.city)}>
            <MapPin size={18} />
            <span>
              {p.city}, {p.country}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
const first = (iso) => iso.slice(0, 7) + "-01";
function offset(iso, by) {
  const d = toDate(first(iso));
  d.setMonth(d.getMonth() + by);
  return ymd(d);
}
export function Calendar({ s, part, pick }) {
  const today = ymd();
  const { minimum, month: init } = calendarWindow(s, part, today);
  const [month, setMonth] = useState(init);
  const hasEnd = !(s.mode === "Flights" && s.oneway);
  const heading = (day) => toDate(day).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const renderMonth = (day) => {
    const start = (toDate(day).getDay() + 6) % 7,
      count = toDate(addDays(offset(day, 1), -1)).getDate();
    return (
      <div className="month" key={day}>
        <b aria-live="polite">{heading(day)}</b>
        <div className="dates">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => (
            <small key={w}>{w}</small>
          ))}
          {Array.from({ length: start }, (_, i) => (
            <span key={"pad" + i} />
          ))}
          {Array.from({ length: count }, (_, i) => {
            const date = addDays(day, i);
            const active = date === s.start || (hasEnd && date === s.end);
            return (
              <button
                key={date}
                disabled={date < minimum}
                className={
                  active
                    ? "chosen"
                    : hasEnd && s.start < date && date < s.end
                      ? "in-range"
                      : date === today
                        ? "today"
                        : ""
                }
                aria-label={pretty(date, true)}
                aria-pressed={active}
                aria-current={date === today ? "date" : undefined}
                onClick={() => pick(date)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <div className="calendar">
      <div className="calendar-nav">
        <button
          className="icon-btn"
          aria-label="Previous month"
          disabled={month <= first(minimum)}
          onClick={() => setMonth(offset(month, -1))}
        >
          <ChevronLeft size={19} />
        </button>
        <button className="icon-btn" aria-label="Next month" onClick={() => setMonth(offset(month, 1))}>
          <ChevronRight size={19} />
        </button>
      </div>
      {renderMonth(month)}
      {renderMonth(offset(month, 1))}
    </div>
  );
}
