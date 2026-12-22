import { useState, useRef } from "react";
import {
  Plane,
  Globe,
  Plus,
  Ticket,
  ChevronRight,
  ArrowRight,
  QrCode,
  ScanLine,
  Trash2,
  Download,
  CalendarPlus,
  Pencil,
  Printer,
  CheckCircle2,
  Clipboard,
} from "lucide-react";
import TripTicket from "./TripTicket";
import { airlines } from "../lib/data.mjs";
import { pretty, people, valid, ymd } from "../lib/search.mjs";
import {
  makeCode,
  partySize,
  readCode,
  checkTicket,
  calendarFile,
  statusOf,
  toggleSeat,
  seats,
  tripRecord,
} from "../lib/tickets.mjs";
import { scanImage, downloadFile, pngFile } from "../lib/ticket-files.mjs";

function SeatMap({ chosen, count, onPick }) {
  const full = chosen.length === count;
  return (
    <fieldset className="rv-seats">
      <legend>Seat preferences</legend>
      <div className="rv-seat-bar">
        <span aria-live="polite">
          {chosen.length} of {count} selected
        </span>
        <button type="button" onClick={() => onPick(full ? [] : seats.slice(0, count))}>
          {full ? "Clear seats" : "Auto-select"}
        </button>
      </div>
      <div className="rv-cabin" aria-label="Illustrative seat layout">
        {Array.from({ length: 6 }, (_, i) => (
          <div className="rv-row" key={i}>
            {seats.slice(i * 6, i * 6 + 3).map(render)}
            <span aria-hidden="true">{i + 1}</span>
            {seats.slice(i * 6 + 3, i * 6 + 6).map(render)}
          </div>
        ))}
      </div>
      <p>
        {count > 1 && full ? "Deselect a seat to change it. " : ""}A and F are window seats. C and D are
        on the aisle.
      </p>
    </fieldset>
  );
  function render(seat) {
    const active = chosen.includes(seat);
    return (
      <button
        key={seat}
        type="button"
        aria-label={"Seat " + seat}
        aria-pressed={active}
        disabled={!active && count > 1 && full}
        onClick={() => onPick(toggleSeat(chosen, seat, count))}
      >
        {seat}
      </button>
    );
  }
}
function Wallet({ tickets, view, edit, s, airports, storageOk }) {
  const [query, setQuery] = useState(""),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false);
  const input = useRef(null);
  const current = { ...s, mode: "Flights" };
  const start = () => (valid(current) ? edit(current) : view({ type: "issue", data: current }));
  const matched = result?.id && tickets.find((t) => t.id === result.id);
  function lookup(raw) {
    const key = readCode(raw);
    const found = key && tickets.find((t) => t.id === key);
    setResult(
      found
        ? { id: found.id }
        : {
            error: key
              ? "No matching ticket in this browser. Check the device and reference."
              : "Enter a reference like RV-ABCD-2345 or choose a clear image of the QR code.",
          },
    );
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setResult(null);
    try {
      const value = await scanImage(file);
      setQuery(readCode(value));
      lookup(value);
    } catch {
      setResult({
        error: "Could not read that photo. Try a clear PNG or JPEG under 12 MB, or type your reference.",
      });
    } finally {
      setBusy(false);
    }
  }
  function row(t) {
    return (
      <button className="rv-row-ticket" key={t.id} onClick={() => view({ type: "pass", id: t.id })}>
        <span className="rv-row-icon">
          <Ticket size={23} />
        </span>
        <span>
          <b>
            {t.data.origin} <ArrowRight size={16} /> {t.data.destination}
          </b>
          <small>
            {pretty(t.data.start)} · {t.name}
          </small>
          <small>{t.id}</small>
        </span>
        <span className="rv-stamp">{statusOf(t)}</span>
        <ChevronRight size={19} />
      </button>
    );
  }
  return (
    <div className="rv-wallet">
      <div className="rv-new">
        <div>
          <span>Current flight plan</span>
          <strong>
            {current.origin} <Plane size={25} /> {current.destination}
          </strong>
          <div>
            {pretty(s.start)} · {people(s)}
          </div>
        </div>
        <div>
          <button className="solid" onClick={start}>
            <Plus size={19} />
            Create ticket
          </button>
          <button className="rv-lightlink" onClick={() => edit(current)}>
            Change route
          </button>
        </div>
      </div>
      <section className="rv-check">
        <h3>
          <QrCode size={21} /> Check a ticket
        </h3>
        <p>Match a reference or QR image with a ticket saved in this browser.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(query);
          }}
        >
          <input
            aria-label="Ticket reference"
            maxLength={24}
            placeholder="RV-XXXX-XXXX"
            autoComplete="off"
            value={query}
            disabled={busy}
            onChange={(e) => {
              setQuery(e.target.value);
              setResult(null);
            }}
          />
          <button className="outline" disabled={busy || !query.trim()}>
            Check
          </button>
          <button
            type="button"
            className="outline"
            onClick={() => input.current.click()}
            disabled={busy}
          >
            <ScanLine size={19} />
            {busy ? "Reading…" : "Scan image"}
          </button>
        </form>
        <input
          type="file"
          ref={input}
          hidden
          aria-label="Ticket image"
          accept="image/png,image/jpeg,image/webp"
          onChange={upload}
        />
        {result?.error && (
          <p role="alert" className="rv-error">
            {result.error}
          </p>
        )}
        {result?.id && !matched && (
          <p role="alert" className="rv-error">
            This ticket was replaced or removed.
          </p>
        )}
        {matched && (
          <div>
            <p role="status" className="rv-found">
              <CheckCircle2 size={17} /> Reference found. Compare the details below.
            </p>
            {row(matched)}
          </div>
        )}
      </section>
      {(tickets.length > 1 || !matched) && (
        <>
          <h3>
            {matched ? "Other tickets" : "Saved tickets"}{" "}
            <span>{tickets.length - (matched ? 1 : 0)}</span>
          </h3>
          {tickets.length ? (
            <div>{tickets.filter((t) => t.id !== matched?.id).map(row)}</div>
          ) : (
            <p>Your tickets will appear here after you create one.</p>
          )}
        </>
      )}
      <p className="rv-note">
        {storageOk
          ? "Tickets stay on this device in this browser. On shared computers, remove yours when you finish."
          : "Storage is unavailable. Download your ticket before closing this page."}{" "}
        No airline reservation is made.
      </p>
    </div>
  );
}
function Editor({ data: initial, existing, edit, save, airports, storageOk }) {
  const [data, setData] = useState(initial);
  const [name, setName] = useState(existing?.name || "");
  const [carrier, setCarrier] = useState(existing?.carrier || "");
  const count = partySize(data);
  const [chosen, setChosen] = useState(existing?.seats || seats.slice(0, count));
  const [error, setError] = useState("");
  const ticket = { name, carrier, data, seats: chosen };
  function submit(e) {
    e.preventDefault();
    const issue = checkTicket(ticket);
    if (issue) {
      setError(issue);
      return;
    }
    save({ ...ticket, name: name.trim(), data: tripRecord(data) }, existing?.id);
  }
  return (
    <div className="rv-desk">
      <div className="rv-canvas">
        <TripTicket ticket={ticket} airports={airports} />
        <p>Preview · Seats and airline are preferences only.</p>
      </div>
      <form className="rv-editor" onSubmit={submit} onChange={() => setError("")}>
        <div className="rv-subhead">
          <b>
            {data.origin} → {data.destination}
          </b>
          {!existing && (
            <button type="button" className="inline" onClick={() => edit(data)}>
              Edit flight
            </button>
          )}
        </div>
        <label>
          Traveller or group name
          <input
            placeholder="Enter a nickname"
            maxLength={30}
            autoComplete="off"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Preferred airline
          <select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
            <option value="">Any airline</option>
            {airlines.map(([code, name]) => (
              <option value={code} key={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {existing && (
          <div className="rv-change-date">
            <label>
              Departure
              <input
                type="date"
                required
                value={data.start}
                min={ymd()}
                onChange={(e) => setData({ ...data, start: e.target.value })}
              />
            </label>
            {!data.oneway && (
              <label>
                Return
                <input
                  type="date"
                  required
                  value={data.end}
                  min={data.start || ymd()}
                  onChange={(e) => setData({ ...data, end: e.target.value })}
                />
              </label>
            )}
          </div>
        )}
        <SeatMap
          count={count}
          chosen={chosen}
          onPick={(value) => {
            setError("");
            setChosen(value);
          }}
        />
        {error && (
          <p className="rv-error" role="alert">
            {error}
          </p>
        )}
        <button className="solid fit">
          <Ticket size={19} />
          {existing ? "Replace ticket" : "Save ticket"}
        </button>
        <p className="rv-note">
          {existing
            ? "Replacing creates a new code. Your previous code will stop matching."
            : storageOk
              ? "Saved in this browser. Use a nickname on a shared device."
              : "Session only. Download a copy before closing."}
        </p>
      </form>
    </div>
  );
}

function Pass({ view, ticket, airports, update, remove, replace, storageOk }) {
  const svg = useRef(null);
  const [sure, setSure] = useState(false),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const { data, id } = ticket;
  async function saveImage() {
    setBusy(true);
    try {
      downloadFile(await pngFile(svg.current), "Roamvia-" + id + ".png");
      setStatus("Ticket image ready. Check your downloads.");
    } catch {
      setStatus("Image export failed. Choose Print and select Save as PDF.");
    } finally {
      setBusy(false);
    }
  }
  const city = (code) => airports[code]?.[0] || code;
  return (
    <div className="rv-desk rv-issued">
      <div className="rv-canvas">
        <TripTicket ticket={ticket} airports={airports} svgRef={svg} />
      </div>
      <div className="rv-tools">
        <span className="rv-found">
          <CheckCircle2 size={18} />
          {storageOk ? statusOf(ticket) + " · Saved on this device" : "Saved for this session"}
        </span>
        <h3>
          {city(data.origin)} to {city(data.destination)}
        </h3>
        <p>
          {data.oneway ? "One way" : "Round trip"} · {people(data)} · {data.cabin}
        </p>
        <button
          className="rv-ref"
          title="Copy reference"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(id);
              setStatus("Reference copied.");
            } catch {
              setStatus("Copy this reference manually — " + id);
            }
          }}
        >
          <span>{id}</span>
          <Clipboard size={16} />
        </button>
        <button className="solid fit" onClick={saveImage} disabled={busy}>
          <Download size={19} />
          {busy ? "Preparing…" : "Download PNG"}
        </button>
        <button className="outline fit" onClick={() => window.print()}>
          <Printer size={18} />
          Print or save PDF
        </button>
        <button
          className="outline fit"
          onClick={() => {
            downloadFile(
              new Blob([calendarFile(ticket)], { type: "text/calendar;charset=utf-8" }),
              id + ".ics",
            );
            setStatus("Open the calendar file to add your travel dates.");
          }}
        >
          <CalendarPlus size={18} />
          Download calendar file
        </button>
        {status && (
          <p role="status" className="rv-msg">
            {status}
          </p>
        )}
        {airports[data.origin] && airports[data.destination] && (
          <button className="rv-plain" onClick={() => view({ type: "map", data })}>
            <Globe size={17} />
            Explore route
          </button>
        )}
        {data.start >= ymd() && (
          <button className="rv-plain" onClick={update}>
            <Pencil size={16} />
            Edit ticket
          </button>
        )}
        <button className="rv-plain" onClick={() => replace({ type: "wallet" })}>
          <Ticket size={17} />
          My tickets
        </button>
        {!sure ? (
          <button className="rv-plain rv-delete" onClick={() => setSure(true)}>
            <Trash2 size={16} />
            Remove ticket
          </button>
        ) : (
          <div className="rv-confirm">
            <p>Remove this ticket from the browser? Its code will stop matching.</p>
            <button onClick={() => setSure(false)}>Keep</button>
            <button className="rv-delete" onClick={() => remove(id)}>
              Remove
            </button>
          </div>
        )}
        <p className="rv-note">
          The QR contains only your reference. Match it in My tickets on this device. This plan does not
          reserve a seat or a flight.
        </p>
      </div>
    </div>
  );
}

export default function Tickets(props) {
  const { tickets, item, replace, writeTickets } = props;
  const ticket = tickets.find((t) => t.id === item.id);
  function save(values, previous) {
    const id = makeCode(tickets);
    writeTickets([{ ...values, id }, ...tickets.filter((t) => t.id !== previous)]);
    replace({ type: "pass", id });
  }
  function remove(id) {
    writeTickets(tickets.filter((t) => t.id !== id));
    replace({ type: "wallet" });
  }
  if (item.type === "issue" && item.id && !ticket)
    return (
      <p className="sheet-pad" role="alert">
        This ticket has been replaced or removed in another tab. Close this window and open My tickets.
      </p>
    );
  if (item.type === "issue") return <Editor {...props} data={item.data} existing={ticket} save={save} />;
  if (item.type === "pass" && ticket)
    return (
      <Pass
        {...props}
        ticket={ticket}
        update={() => replace({ type: "issue", id: ticket.id, data: ticket.data })}
        remove={remove}
      />
    );
  return <Wallet {...props} />;
}
