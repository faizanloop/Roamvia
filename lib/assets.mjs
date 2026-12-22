// The portable build supplies embedded images. The Next.js site uses responsive local files.
const offline = typeof window !== "undefined" && window.ROAMVIA_IMAGES;
export const asset = (path) => offline?.[path] || path;
export const cropSet = (path, widths) =>
  offline ? undefined : widths.map((width) => path + "-" + width + ".webp " + width + "w").join(", ");
