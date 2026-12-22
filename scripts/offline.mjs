import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { scenes, places, airlines } from "../lib/data.mjs";

const bundled = await build({
  stdin: {
    contents:
      'import {createRoot} from "react-dom/client";import Travel from "./components/Travel.jsx";createRoot(document.getElementById("app")).render(<Travel/>);',
    loader: "jsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "iife",
  jsx: "automatic",
  target: "es2020",
  minify: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
const uri = async (file, type) =>
  "data:" + type + ";base64," + (await readFile("public" + file)).toString("base64");
const files = {};
for (const { image } of scenes) {
  const path = "/images/" + image + "-1600.webp";
  files[path] = await uri(image === "cappadocia" ? path : path.replace("1600", "900"), "image/webp");
}
for (const key of new Set(places.flatMap((p) => [p.id, p.cover]))) {
  files["/images/" + key + "-480.webp"] = await uri("/images/" + key + "-480.webp", "image/webp");
}
files["/images/goreme-mobile.webp"] = await uri("/images/goreme-mobile.webp", "image/webp");
for (const [code] of airlines) {
  const path = "/logos/" + code + ".png";
  files[path] = await uri(path, "image/png");
}
const font = await uri("/fonts/dm-sans.woff2", "font/woff2");
const css = (await readFile("app/globals.css", "utf8")).replace("/fonts/dm-sans.woff2", font);
const icon = await uri("/mark.svg", "image/svg+xml");
const airports = JSON.parse(await readFile("public/airports.json", "utf8"));
const script =
  "window.ROAMVIA_IMAGES=" +
  JSON.stringify(files) +
  ";window.ROAMVIA_AIRPORTS=" +
  JSON.stringify(airports).replaceAll("<", "\\u003C") +
  ";" +
  bundled.outputFiles[0].text;
const license = (await readFile("public/fonts/OFL.txt", "utf8")).replaceAll("--", "—");
const credits = await readFile("CREDITS.md", "utf8");
const notices = await readFile("public/third-party-notices.txt", "utf8");
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Roamvia — Flights, hotels & holiday packages</title><link rel="icon" href="' +
  icon +
  '"><style>' +
  css +
  '</style></head><body><div id="app"></div><noscript>Open this file in a browser with JavaScript enabled.</noscript><script>' +
  script.replace(/<\/script/gi, "<\\/script") +
  "</script><!--\n" +
  credits +
  "\n" +
  license +
  "\n" +
  notices.replaceAll("--", "—") +
  "\n--></body></html>";
// Local resources only. Users can still open external booking links.
const isolated = html.replace(
  "<head>",
  `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">`,
);
await mkdir("portable", { recursive: true });
await writeFile("portable/Roamvia-Offline.html", isolated);
console.log("Portable edition ready. " + (Buffer.byteLength(isolated) / 1048576).toFixed(2) + " MiB");
