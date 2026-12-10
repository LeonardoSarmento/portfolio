/**
 * Draws the résumé blocks as a PDF that an ATS can read: one column, a standard font (text, never an
 * image), real "•" bullets, no header or footer, standard section titles, and the document
 * properties (title, author, language, keywords) filled in. It runs in the browser; pdf-lib is
 * loaded only when the page asks for it.
 */
import { isPdfSafe } from "./resume";
import type { AuditCheck, Block, Resume } from "./resume";

const PAGE = { width: 595.28, height: 841.89 }; // A4, in points
const MARGIN = { x: 54, top: 54, bottom: 54 };
const SIZE = { name: 22, headline: 12, body: 10, small: 9.5, section: 11.5 };
const LEADING = 1.38;

/** What the standard fonts cannot draw becomes "?", so a stray character never aborts the PDF. */
const safe = (text: string) =>
  [...text.normalize("NFC")]
    .map((char) => (char === " " ? " " : isPdfSafe(char) ? char : "?"))
    .join("");

export async function buildResumePdf(resume: Resume): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.08);
  const quiet = rgb(0.32, 0.32, 0.32);

  doc.setTitle(`Currículo — ${resume.name}`);
  doc.setAuthor(resume.name);
  doc.setSubject(resume.headline);
  doc.setKeywords(resume.keywords);
  doc.setCreator("leosarmento.com");
  doc.setProducer("pdf-lib");
  doc.setLanguage("pt-BR");
  doc.setCreationDate(new Date());

  let page = doc.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - MARGIN.top;
  const width = PAGE.width - MARGIN.x * 2;

  const ensure = (height: number) => {
    if (y - height < MARGIN.bottom) {
      page = doc.addPage([PAGE.width, PAGE.height]);
      y = PAGE.height - MARGIN.top;
    }
  };

  /** Greedy word wrap by measured width. */
  const wrap = (text: string, font: typeof regular, size: number, max: number) => {
    const lines: Array<string> = [];
    let line = "";
    for (const word of safe(text).split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(next, size) > max) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) {
      lines.push(line);
    }
    return lines;
  };

  const write = (text: string, opts: { font?: typeof regular; size?: number; x?: number; color?: ReturnType<typeof rgb>; gap?: number; max?: number }) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? SIZE.body;
    const x = opts.x ?? MARGIN.x;
    const lines = wrap(text, font, size, opts.max ?? width - (x - MARGIN.x));
    for (const line of lines) {
      ensure(size * LEADING);
      y -= size * LEADING;
      page.drawText(line, { x, y, size, font, color: opts.color ?? ink });
    }
    y -= opts.gap ?? 0;
  };

  const draw = (block: Block, previous: Block | undefined) => {
    switch (block.type) {
      case "name":
        write(block.text, { font: bold, size: SIZE.name, gap: 2 });
        break;
      case "headline":
        write(block.text, { size: SIZE.headline, color: quiet, gap: 3 });
        break;
      case "contact":
        write(block.text, { size: SIZE.small, color: quiet, gap: 8 });
        break;
      case "section": {
        ensure(SIZE.section * LEADING + 30);
        y -= 10;
        write(block.text, { font: bold, size: SIZE.section, gap: 3 });
        page.drawLine({ start: { x: MARGIN.x, y: y + 1 }, end: { x: MARGIN.x + width, y: y + 1 }, thickness: 0.6, color: rgb(0.7, 0.7, 0.7) });
        y -= 5;
        break;
      }
      case "entry":
        ensure(SIZE.body * LEADING * 3);
        y -= previous?.type === "section" ? 0 : 5;
        write(block.title, { font: bold, size: SIZE.body + 0.5 });
        if (block.meta) {
          write(block.meta, { size: SIZE.small, color: quiet, gap: 1.5 });
        }
        break;
      case "bullet": {
        const indent = 14;
        const label = block.label ? `${safe(block.label)}: ` : "";
        // The bold label is wider than the regular font the wrap measures with: keep a margin for it.
        const lines = wrap(`${label}${block.text}`, regular, SIZE.body, width - indent - (label ? 8 : 0));
        lines.forEach((line, i) => {
          ensure(SIZE.body * LEADING);
          y -= SIZE.body * LEADING;
          if (i === 0) {
            page.drawText("•", { x: MARGIN.x + 3, y, size: SIZE.body, font: regular, color: ink });
          }
          // The bold label ("Tecnologias:") is drawn over the start of the first line.
          if (i === 0 && label) {
            const boldLabel = label.trimEnd();
            page.drawText(boldLabel, { x: MARGIN.x + indent, y, size: SIZE.body, font: bold, color: ink });
            page.drawText(line.slice(boldLabel.length), {
              x: MARGIN.x + indent + bold.widthOfTextAtSize(boldLabel, SIZE.body),
              y,
              size: SIZE.body,
              font: regular,
              color: ink,
            });
          } else {
            page.drawText(line, { x: MARGIN.x + indent, y, size: SIZE.body, font: regular, color: ink });
          }
        });
        y -= 1.5;
        break;
      }
      case "paragraph":
        write(block.text, { gap: 3 });
        break;
    }
  };

  resume.blocks.forEach((block, i) => draw(block, resume.blocks[i - 1]));
  // No object streams: the catalog and fonts stay readable as plain text, which the audit relies on.
  return doc.save({ useObjectStreams: false });
}

const WIN_ANSI_HIGH = "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ";
/** One WinAnsi byte as the character it draws (bytes 0x80–0x9F differ from Latin-1: "–", "•", "—"…). */
const fromWinAnsi = (code: number) => (code >= 0x80 && code <= 0x9f ? WIN_ANSI_HIGH[code - 0x80]! : String.fromCharCode(code));

/** Inflates one FlateDecode stream (page content is compressed by pdf-lib). */
async function inflate(data: Uint8Array): Promise<string> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new TextDecoder("latin1").decode(await new Response(stream).arrayBuffer());
}

/** The text a reader (or an ATS) pulls out of the PDF: the strings of every "<hex> Tj" in page order. */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const raw = new TextDecoder("latin1").decode(bytes);
  const out: Array<string> = [];
  for (const match of raw.matchAll(/\/Filter \/FlateDecode[\s\S]*?stream\r?\n/g)) {
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start) - (raw[raw.indexOf("endstream", start) - 2] === "\r" ? 2 : 1);
    const content = await inflate(bytes.slice(start, end));
    for (const shown of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      const hex = shown[1]!;
      let text = "";
      for (let i = 0; i + 1 < hex.length; i += 2) {
        text += fromWinAnsi(Number.parseInt(hex.slice(i, i + 2), 16));
      }
      out.push(text);
    }
  }
  return out.join("\n");
}

/** Checks the generated file itself: pages, properties, fonts, and that the text is really there to extract. */
export async function auditPdf(bytes: Uint8Array, resume: Resume): Promise<{ pages: number; checks: Array<AuditCheck> }> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPageCount();
  const raw = new TextDecoder("latin1").decode(bytes);
  const text = await extractPdfText(bytes);
  const email = resume.blocks.find((b) => b.type === "contact")?.text.split(" | ").find((part) => part.includes("@"));
  const checks: Array<AuditCheck> = [
    { id: "pdf-pages", label: "O PDF tem 1 ou 2 páginas", ok: pages >= 1 && pages <= 2, level: "error", detail: `${pages} página${pages === 1 ? "" : "s"}` },
    { id: "pdf-text", label: "Texto real no PDF: nome e e-mail saem na extração, como o ATS lê", ok: text.includes(resume.name) && (!email || text.includes(email)), level: "error" },
    { id: "pdf-images", label: "Sem imagens nem fotos (o ATS ignora imagem)", ok: !raw.includes("/Subtype /Image"), level: "error" },
    { id: "pdf-fonts", label: "Só a fonte padrão do PDF (Helvetica), sem fontes embutidas exóticas", ok: !raw.includes("/FontFile") && raw.includes("/BaseFont /Helvetica"), level: "warn" },
    { id: "pdf-meta", label: "Título e autor gravados nas propriedades do arquivo", ok: Boolean(doc.getTitle()) && Boolean(doc.getAuthor()), level: "error" },
    { id: "pdf-lang", label: "Idioma do documento declarado (pt-BR)", ok: raw.includes("/Lang (pt-BR)"), level: "warn" },
  ];
  return { pages, checks };
}
