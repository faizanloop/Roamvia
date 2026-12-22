export function downloadFile(blob, filename) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function loadImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function pngFile(svg) {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml));
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 1488;
  const context = canvas.getContext("2d");
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image export failed"))),
      "image/png",
    ),
  );
}

export async function scanImage(file) {
  if (file.size > 12 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Choose a PNG, JPEG or WebP up to 12 MB.");
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
  const [{ default: decode }, img] = await Promise.all([import("jsqr"), loadImage(source)]);
  const scale = Math.min(1, 1700 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  // Scan the stub first on full ticket exports, then handle cropped or photographed codes.
  for (const [x, y, w, h] of [
    [0, 0.73, 0.32, 0.27],
    [0, 0, 1, 1],
  ]) {
    const frame = ctx.getImageData(
      x * canvas.width,
      y * canvas.height,
      Math.max(1, w * canvas.width),
      Math.max(1, h * canvas.height),
    );
    const qr = decode(frame.data, frame.width, frame.height, { inversionAttempts: "dontInvert" });
    if (qr) return qr.data;
  }
  return "";
}
