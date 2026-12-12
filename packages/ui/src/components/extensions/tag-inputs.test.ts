import { expect, it } from "vite-plus/test";

import { parseTagsInputValue } from "./tag-input-utils";

it("parseTagsInputValue preserves spaces inside a single tag", () => {
  expect(parseTagsInputValue("Definicao e classificacao de espacos confinados")).toEqual([
    "Definicao e classificacao de espacos confinados",
  ]);
});

it("parseTagsInputValue splits pasted content by explicit separators", () => {
  expect(
    parseTagsInputValue("NR-33, Permissao de trabalho\nMonitoramento atmosferico; Resgate"),
  ).toEqual(["NR-33", "Permissao de trabalho", "Monitoramento atmosferico", "Resgate"]);
});
