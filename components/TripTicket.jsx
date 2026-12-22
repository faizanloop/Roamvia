import { useMemo } from "react";
import { airlines } from "../lib/data.mjs";
import { pretty, people, separation } from "../lib/search.mjs";
import { qrGrid } from "../lib/tickets.mjs";

// One vector design drives the preview, downloaded PNG and print layout.
export default function TripTicket({ ticket, airports, svgRef }) {
  const { data: d, name, carrier, seats, id } = ticket;
  const [from, to] = [airports[d.origin], airports[d.destination]];
  const airline = airlines.find(([key]) => key === carrier)?.[1] || "Any airline";
  const distance = separation(from, to);
  const qr = useMemo(() => (id ? qrGrid(id) : null), [id]);
  function label(x, y, str, size = 22, max = 255, opts = {}) {
    const value = String(str);
    const width =
      Array.from(value).reduce(
        (n, c) => n + (/[iIl1 .,'·]/.test(c) ? 0.33 : /[MW@]|[^\x00-\xff]/.test(c) ? 1 : 0.68),
        0,
      ) * size;
    return (
      <text
        x={x}
        y={y}
        fontSize={size}
        fontWeight="700"
        {...(width > max ? { textLength: max, lengthAdjust: "spacingAndGlyphs" } : {})}
        {...opts}
      >
        {value}
      </text>
    );
  }
  function field(x, y, title, value, max = 264) {
    return (
      <g>
        <text x={x} y={y} fill="#52677b" fontSize="16" fontWeight="700" letterSpacing="1.65">
          {title}
        </text>
        {label(x, y + 33, value, 25, max)}
      </g>
    );
  }
  return (
    <svg
      ref={svgRef}
      className="rv-art"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 640 744"
      width="640"
      height="744"
      fontFamily="Arial, sans-serif"
      fill="#10243b"
      role="img"
      aria-label={
        "Trip plan " +
        d.origin +
        " to " +
        d.destination +
        " for " +
        (name || "Traveller") +
        ", " +
        pretty(d.start) +
        ", seats " +
        seats.join(", ") +
        (id ? ", reference " + id : "") +
        ". Not valid for boarding."
      }
    >
      <defs>
        <linearGradient id="rv-sky" x1="0" y1="0" x2="0.85" y2="1">
          <stop stopColor="#071c38" />
          <stop offset=".55" stopColor="#16466a" />
          <stop offset=".86" stopColor="#528690" />
          <stop offset="1" stopColor="#f8ab78" />
        </linearGradient>
        <linearGradient id="rv-sun" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffe2a3" />
          <stop offset="1" stopColor="#ff7547" />
        </linearGradient>
        <clipPath id="rv-paper">
          <path d="M28 0H612Q640 0 640 28V545a17 17 0 0 0 0 34V716q0 28-28 28H28Q0 744 0 716V579a17 17 0 0 0 0-34V28Q0 0 28 0Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#rv-paper)">
        <rect width="640" height="744" fill="white" />
        <rect width="640" height="280" fill="url(#rv-sky)" />
        <circle cx="431" cy="237" r="43" fill="url(#rv-sun)" />
        <path
          fill="#779697"
          d="M0 246 85 210 145 231 213 201 251 228 262 222 344 253 392 229 459 250 556 202 640 227V281H0Z"
        />
        <path
          fill="#35657b"
          d="M0 243 72 216 104 226 154 194 183 216 198 211 270 242 301 232 357 243 378 239 435 258 492 226 511 229 563 190 600 213 640 203V281H0Z"
        />
        <path
          fill="#cce4db"
          d="m115 219 39-25 29 22-22-9 4 9-15-12-14 12 3-7zM518 224l45-34 37 23-31-9 7 13-17-16-13 17-3-8Z"
        />
        <path
          fill="#143852"
          d="M0 196 32 217 61 229 85 246 121 232 153 249 199 228 238 247 249 243 297 259 342 253 393 264 439 258 479 240 515 246 573 221 609 233 640 209V281H0Z"
        />
        <path
          fill="#09223e"
          d="M0 232 80 252 119 249 174 261 200 256 278 269 316 267 403 274 481 260 505 249 532 253 610 226 640 237V281H0Z"
        />
        <g fill="#fff">
          <path
            transform="translate(35 27) scale(.78)"
            d="M1 19.76 45.46 1.1c.73-.31 1.47.4 1.14 1.12L29.31 40.1c-.36.78-1.47.81-1.87.05l-7.22-13.91L39.36 7.6 15.85 23.49 1.09 21.45c-.86-.12-.95-1.3-.09-1.69Z"
          />
          <text x="77" y="53" fontWeight="700" fontSize="28" letterSpacing="-1.2">
            Roamvia
          </text>
          <text x="603" y="51" textAnchor="end" fontSize="17" fontWeight="700" letterSpacing="2.4">
            TRIP TICKET
          </text>
          {label(35, 144, d.origin, 74, 178, { letterSpacing: "-3" })}
          {label(604, 144, d.destination, 74, 178, { textAnchor: "end", letterSpacing: "-3" })}
          {label(37, 178, from?.[0] || d.origin, 23, 263, { fontWeight: 500 })}
          {label(603, 178, to?.[0] || d.destination, 23, 263, { textAnchor: "end", fontWeight: 500 })}
          <path
            d="M206 131Q320 59 434 131"
            fill="none"
            stroke="#fff"
            strokeOpacity=".85"
            strokeDasharray="5 7"
            strokeWidth="2.5"
          />
          <circle cx="206" cy="131" r="4.5" />
          <circle cx="434" cy="131" r="4.5" />
          <g transform="translate(320 95) rotate(-6)">
            <circle r="27" fill="#194564" />
            <path
              d="M-22 -3H-5L-13 -21H-7L8 -3H19Q29 0 19 3H8L-7 21H-13L-5 3H-22L-27 9H-30L-28 0-30-9H-27Z"
              fill="#ff8750"
            />
          </g>
          {distance != null &&
            label(320, 150, distance.toLocaleString("en-US") + " km", 18, 147, {
              textAnchor: "middle",
              fontWeight: 500,
            })}
        </g>
        {field(38, 321, "DEPARTURE", pretty(d.start, true))}
        {field(347, 321, d.oneway ? "TRIP TYPE" : "RETURN", d.oneway ? "One way" : pretty(d.end, true))}
        {field(38, 401, "TRAVELLER", name.trim() || "Your name")}
        {field(347, 401, "CABIN", d.cabin)}
        {field(38, 481, "AIRLINE PREFERENCE", airline)}
        {field(347, 481, "TRAVELLERS", people(d))}
        <path d="M28 562H612" stroke="#adbdc7" strokeDasharray="8 7" strokeWidth="2" />
        <g transform="translate(25 577)">
          {qr ? (
            <svg width="137" height="137" viewBox={"-4 -4 " + (qr.size + 8) + " " + (qr.size + 8)}>
              <path fill="#061727" shapeRendering="crispEdges" d={qr.path} />
            </svg>
          ) : (
            <g>
              <rect x="13" y="13" width="111" height="111" rx="13" fill="#eef3f7" />
              <text x="69" y="77" textAnchor="middle" fill="#738699" fontSize="24" fontWeight="700">
                QR
              </text>
            </g>
          )}
        </g>
        <text x="185" y="608" fill="#52677b" fontWeight="700" letterSpacing="1.6" fontSize="16">
          SEAT PREFERENCES
        </text>
        {label(185, 639, seats.join("  ·  ") || "Pick a seat", 24, 412)}
        {label(185, 681, id || "Preview", 24, 413, { fontFamily: "monospace", letterSpacing: 2 })}
        <rect y="708" width="640" height="36" fill="#ffebde" />
        <text
          x="320"
          y="732"
          textAnchor="middle"
          fill="#96360e"
          fontWeight="700"
          fontSize="17"
          letterSpacing=".6"
        >
          TRAVEL PLAN ONLY · NOT VALID FOR BOARDING
        </text>
      </g>
    </svg>
  );
}
