// The three fonts of the page, as preload links. They are in the CSS already (fontsource), but the browser only
// asks for a font once the CSS is parsed and the text is laid out; preloading starts the download with the
// document, so the text is drawn once, in its final face (no swap, no layout shift: Lighthouse CLS).
// Imported by relative path with `?url`: Vite emits the very same hashed file the CSS points to (one download).
import noto from "../../node_modules/@fontsource-variable/noto-sans/files/noto-sans-latin-wght-normal.woff2?url";
import nunito from "../../../../packages/ui/node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2?url";
import merriweather from "../../node_modules/@fontsource-variable/merriweather/files/merriweather-latin-wght-normal.woff2?url";

export const FONT_PRELOADS = [noto, nunito, merriweather].map((href) => ({ rel: "preload", as: "font", type: "font/woff2", href, crossOrigin: "anonymous" as const }));
