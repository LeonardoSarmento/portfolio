import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { CodeBlock, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from "../code-block";
import { ButtonWithTooltip } from "./button-with-tooltip";
import { CarouselImageZoom } from "./carousel-with-zoom";
import { FileUploader } from "./file-uploader";
import { hyperlinkHref } from "./hyperlink";
import { MultiSelect } from "./multi-select";
import { NoOptions } from "./no-options";
import { parseDateTime } from "./smart-datetime-input.utils";

describe("hyperlinkHref", () => {
  it("links http(s) addresses and e-mails, and nothing else", () => {
    expect(hyperlinkHref("https://example.com/x")).toBe("https://example.com/x");
    expect(hyperlinkHref(" ana@example.com ")).toBe("mailto:ana@example.com");
    expect(hyperlinkHref("javascript:alert(1)")).toBeNull();
    expect(hyperlinkHref("ftp://example.com")).toBeNull();
    expect(hyperlinkHref("example")).toBeNull();
    expect(hyperlinkHref("")).toBeNull();
  });
});

describe("extensions render", () => {
  it("the empty state says what is missing", () => {
    expect(renderToString(<NoOptions />)).toContain("Nenhuma opção encontrada");
    expect(renderToString(<NoOptions title="Vazio" description="Nada aqui" />)).toContain("Nada aqui");
  });

  it("a button with a tooltip is still a button, with or without the tooltip", () => {
    expect(renderToString(<ButtonWithTooltip>Salvar</ButtonWithTooltip>)).toContain("Salvar");
    expect(renderToString(<ButtonWithTooltip tooltipContent="Grava agora">Salvar</ButtonWithTooltip>)).toContain("Salvar");
  });

  it("the multi select shows the chosen values as chips, and the empty list as no options", () => {
    const options = [{ id: "a", label: "Alfa" }, { id: "b", label: "Beta" }];
    const html = renderToString(<MultiSelect options={options} values={["b"]} onValuesChange={() => {}} />);
    expect(html).toContain("Beta");
    expect(renderToString(<MultiSelect options={[]} values={[]} onValuesChange={() => {}} />)).toContain("Nenhuma opção encontrada");
  });

  it("the file uploader has its drop zone, a button and the size limit", () => {
    const html = renderToString(<FileUploader maxSize={2_000_000} />);
    expect(html).toContain("Arraste e solte");
    expect(html).toContain("Escolher arquivos");
    expect(html).toMatch(/por arquivo/);
  });

  it("the carousel renders every image with its alt, and nothing without images", () => {
    const html = renderToString(<CarouselImageZoom images={[{ id: "1", src: "/a.png", alt: "Primeira" }, { id: "2", src: "/b.png", alt: "Segunda" }]} />);
    expect(html).toContain("Primeira");
    expect(html).toContain("Segunda");
    expect(renderToString(<CarouselImageZoom images={[]} />)).toBe("");
  });

  it("the code block has its title, its code and a copy button", () => {
    const html = renderToString(
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockTitle>JSON</CodeBlockTitle>
          <CodeBlockCopyButton value="{}" />
        </CodeBlockHeader>
        <CodeBlockContent>{"{}"}</CodeBlockContent>
      </CodeBlock>,
    );
    expect(html).toContain("JSON");
    expect(html).toContain("Copiar");
  });
});

describe("smart datetime parsing", () => {
  it("keeps a Date and reads a date written out", () => {
    const date = new Date(2026, 11, 25, 10, 0);
    expect(parseDateTime(date)).toBe(date);
    expect(parseDateTime("25 december 2026 10:00")?.getFullYear()).toBe(2026);
    expect(parseDateTime("isso não é uma data")).toBeNull();
  });
});
