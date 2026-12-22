import { useState, useEffect, useMemo } from "react";
import { geoGraticule10, geoPath, geoOrthographic, geoInterpolate } from "d3-geo";
import { feature } from "topojson-client";
import atlas from "world-atlas/land-110m.json";
import { Play, Pause, RotateCcw, ArrowLeftRight } from "lucide-react";
import { separation } from "../lib/search.mjs";
const land = feature(atlas, atlas.objects.land);
const graticule = geoGraticule10();
const pt = (a) => [a[4], a[3]];
const format = (n) => Math.round(n).toLocaleString("en-US");
function project(from, to, world, airports) {
  const start = pt(from),
    end = pt(to);
  const interpolate = geoInterpolate(start, end);
  const [lon, lat] = interpolate(0.5);
  const projection = geoOrthographic().rotate([-lon, -lat]).scale(1).translate([0, 0]);
  const [x, y] = projection(start);
  const scale = world ? 203 : Math.max(203, Math.min(18000, 315 / Math.abs(x), 146 / Math.abs(y)));
  projection
    .scale(scale)
    .translate([410, 227])
    .clipExtent([
      [0, 0],
      [820, 454],
    ])
    .precision(0.55);
  const path = geoPath(projection);
  const point = (f) => projection(interpolate(f));
  const points = Array.from({ length: 81 }, (_, i) => point(i / 80));
  // A compound SVG path keeps thousands of airport dots out of the React tree.
  const dots = path.pointRadius(world ? 1.05 : 1.8)({
    type: "MultiPoint",
    coordinates: Object.values(airports).map(pt),
  });
  return {
    dots,
    land: path(land),
    grid: path(graticule),
    radius: scale,
    point,
    track: "M" + points.join("L"),
  };
}
export default function RouteMap({ item, airports }) {
  const [world, setWorld] = useState(false),
    [back, setBack] = useState(false);
  const [progress, setProgress] = useState(0),
    [playing, setPlaying] = useState(false);
  const { origin, destination } = item.data;
  const [a, b] = back ? [destination, origin] : [origin, destination];
  const from = airports[a],
    to = airports[b];
  const map = useMemo(
    () => (from && to ? project(from, to, world, airports) : null),
    [from, to, world, airports],
  );
  useEffect(() => {
    if (!playing) return;
    let frame, base;
    function move(now) {
      if (base === undefined) base = now - progress * 8500;
      const next = Math.min(1, (now - base) / 8500);
      setProgress(next);
      if (next >= 1) setPlaying(false);
      else frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  if (!map)
    return (
      <p className="sheet-pad">
        Airport coordinates are unavailable. Reopen the search after the directory has loaded.
      </p>
    );
  const [sx, sy] = map.point(0),
    [ex, ey] = map.point(1);
  const angle = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
  const [x, y] = map.point(progress);
  const km = separation(from, to);
  const horizontal = Math.abs(ey - sy) < 2;
  const pin = (code, x, y, isEnd) => {
    const tx = Math.max(48, Math.min(772, x)),
      ty = Math.max(24, Math.min(430, y + (horizontal ? (isEnd ? 42 : -42) : y > 227 ? 42 : -42)));
    return (
      <g>
        <circle cx={x} cy={y} r="8" stroke="white" strokeWidth="4" fill="#f96226" />
        <rect x={tx - 39} y={ty - 20} width="78" height="40" rx="12" fill="#071a30" stroke="#618198" />
        <text x={tx} y={ty + 8} fontWeight="700" fontSize="23" fill="white" textAnchor="middle">
          {code}
        </text>
      </g>
    );
  };
  return (
    <div className="rv-map">
      <div className="rv-mapbar">
        <strong>
          {from[0]} → {to[0]}
        </strong>
        <button className="rv-zoom" onClick={() => setWorld(!world)}>
          {world ? "Fit route" : "Globe view"}
        </button>
        <button
          aria-label="Reverse map direction"
          className="icon-btn soft-icon"
          onClick={() => {
            setBack(!back);
            setPlaying(false);
            setProgress(0);
          }}
        >
          <ArrowLeftRight size={19} />
        </button>
      </div>
      <div className="rv-world">
        <svg
          viewBox="0 0 820 454"
          role="img"
          aria-label={"Great-circle route from " + a + " to " + b + ", " + km + " kilometres"}
        >
          <defs>
            <radialGradient id="water" cx=".38" cy=".32" r=".72">
              <stop stopColor="#204f70" />
              <stop offset="1" stopColor="#0b2a45" />
            </radialGradient>
          </defs>
          <circle
            cx="410"
            cy="227"
            r={map.radius}
            fill="url(#water)"
            stroke="#5b96ab"
            strokeWidth="1.5"
          />
          <path d={map.land} fill="#35777f" stroke="#65aaa6" strokeWidth=".8" />
          <path d={map.grid} stroke="#b4d2de" opacity=".17" fill="none" strokeWidth="1" />
          <path d={map.dots} fill="#fff4ca" opacity=".55" />
          <path d={map.track} stroke="#fff" fill="none" strokeDasharray="6 7" strokeWidth="3" />
          <path
            d={map.track}
            stroke="#ff8a54"
            fill="none"
            pathLength="1"
            strokeDasharray={progress + " 1"}
            strokeWidth="4"
          />
          {pin(a, sx, sy, false)}
          {pin(b, ex, ey, true)}
          <g transform={"translate(" + x + " " + y + ") rotate(" + angle + ")"}>
            <path
              d="M-17 -3H-6L-12 -21H-6L7 -3H20Q29 0 20 3H7L-6 21H-12L-6 3H-17L-21 10H-25L-23 0-25-10H-21Z"
              fill="#ff6a30"
              stroke="#fff"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>
      <div className="rv-player">
        <button
          className="solid"
          aria-label={playing ? "Pause route" : progress === 1 ? "Replay route" : "Play route"}
          onClick={() => {
            if (progress === 1) setProgress(0);
            setPlaying(!playing);
          }}
        >
          {playing ? (
            <Pause size={18} />
          ) : progress === 1 ? (
            <RotateCcw size={18} />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
        </button>
        <input
          type="range"
          aria-label="Route progress"
          min="0"
          max="1000"
          step="1"
          value={Math.round(progress * 1000)}
          onChange={(e) => {
            setPlaying(false);
            setProgress(Number(e.target.value) / 1000);
          }}
        />
        <span>
          {format(progress * km)} / {format(km)} km
        </span>
      </div>
      <p>
        Each dot marks an airport. Move the slider to follow the shortest path over Earth’s surface.
        Actual flights may take a different route.
      </p>
    </div>
  );
}
