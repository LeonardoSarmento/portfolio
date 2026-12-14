// Helpers over Markdown SOURCE text, for the places where the site and the editor must agree.

const FENCE = /^\s*(`{3,}|~{3,})/;

// Inline code spans of one line (`like this`), as [start, end) ranges.
function codeSpans(line: string) {
  const ranges: Array<[number, number]> = [];
  for (const match of line.matchAll(/(`+)(?!`)(.+?)(?<!`)\1(?!`)/g)) {
    ranges.push([match.index, match.index + match[0].length]);
  }
  return ranges;
}

const insideSpan = (spans: Array<[number, number]>, at: number) =>
  spans.some(([start, end]) => at >= start && at < end);

// Applies `change` to the prose of a Markdown text only: never to fenced code blocks and never to
// inline code spans, where text is literal.
export function mapProse(markdown: string, change: (prose: string) => string) {
  const out: Array<string> = [];
  let prose: Array<string> = [];
  let fence: string | null = null;

  const flush = () => {
    if (prose.length === 0) {
      return;
    }
    // Pieces alternate: prose, code span, ticks of that span (a captured group), prose, ...
    const pieces = prose.join("\n").split(/((`+)[^`]*?\2)/);
    out.push(pieces.map((piece, index) => (index % 3 === 0 ? change(piece) : index % 3 === 1 ? piece : "")).join(""));
    prose = [];
  };

  for (const line of markdown.split("\n")) {
    const marker = FENCE.exec(line)?.[1];
    if (fence === null && marker) {
      flush();
      fence = marker;
      out.push(line);
    } else if (fence !== null) {
      out.push(line);
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) {
        fence = null;
      }
    } else {
      prose.push(line);
    }
  }
  flush();
  return out.join("\n");
}

// Tiptap writes `&`, `<` and `>` in text as `&amp;`, `&lt;` and `&gt;`. The site's renderer does not
// decode entities, so it would print them as they are: "Tom &amp;amp; Jerry". In Markdown these
// characters are plain text, so they are written back as they were typed (never inside code).
export function restoreEntities(markdown: string) {
  return mapProse(markdown, (prose) =>
    prose.replaceAll(/&(amp|lt|gt);/g, (_entity, name: string) => (name === "amp" ? "&" : name === "lt" ? "<" : ">")),
  );
}

// Raw HTML never reaches readers: @tanstack/markdown escapes it, so a comment would show up as
// text. A comment is a note the author left for themselves, so it is dropped before rendering,
// but never inside a code block or an inline code span, where `<!-- -->` is just a sample.
//
// A comment runs to its `-->`, whatever is in between (code fences included): inside it, a fence
// is not a fence. `<!-->` and `<!--->` are complete, empty comments (CommonMark). A comment that
// never closes is a typo, not a note: the text is left exactly as written, so the rest of a post
// never vanishes because of a missing `-->`.
export function stripHtmlComments(markdown: string) {
  const lines = markdown.split("\n");
  const out: Array<string> = [];
  let fence: string | null = null;
  let inComment = false;
  // Where the open comment began, to undo it if it turns out never to close.
  let openedAt = { line: 0, outLength: 0 };

  for (const [index, line] of lines.entries()) {
    const marker = FENCE.exec(line)?.[1];

    if (fence !== null && !inComment) {
      out.push(line);
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) {
        fence = null;
      }
      continue;
    }

    if (!inComment && marker) {
      fence = marker;
      out.push(line);
      continue;
    }

    const startedInComment = inComment;
    const spans = codeSpans(line);
    let rest = line;
    let offset = 0;
    let kept = "";
    for (;;) {
      if (inComment) {
        const end = rest.indexOf("-->");
        if (end === -1) {
          break;
        }
        rest = rest.slice(end + 3);
        offset += end + 3;
        inComment = false;
        continue;
      }
      let start = rest.indexOf("<!--");
      while (start !== -1 && insideSpan(spans, offset + start)) {
        start = rest.indexOf("<!--", start + 4);
      }
      if (start === -1) {
        kept += rest;
        break;
      }
      kept += rest.slice(0, start);
      let after = rest.slice(start + 4);
      let consumed = start + 4;
      if (after.startsWith(">") || after.startsWith("->")) {
        // `<!-->` and `<!--->`: already closed.
        const length = after.startsWith(">") ? 1 : 2;
        after = after.slice(length);
        consumed += length;
        rest = after;
        offset += consumed;
        continue;
      }
      rest = after;
      offset += consumed;
      inComment = true;
      openedAt = { line: index, outLength: out.length };
    }

    // A line that was only the tail of a comment leaves nothing behind; any other line stays, even
    // when empty, so blank lines keep separating blocks. Lines wholly inside a comment add nothing.
    const insideWhole = startedInComment && inComment;
    if (!insideWhole && !(startedInComment && kept === "")) {
      out.push(kept);
    }
  }

  if (inComment) {
    out.length = openedAt.outLength;
    out.push(...lines.slice(openedAt.line));
  }
  return out.join("\n");
}
