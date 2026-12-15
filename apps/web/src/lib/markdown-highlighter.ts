import { createHighlighter } from "@tanstack/highlight/core";
import { css } from "@tanstack/highlight/languages/css";
import { html } from "@tanstack/highlight/languages/html";
import { js } from "@tanstack/highlight/languages/js";
import { json } from "@tanstack/highlight/languages/json";
import { jsx } from "@tanstack/highlight/languages/jsx";
import { plaintext } from "@tanstack/highlight/languages/plaintext";
import { shell } from "@tanstack/highlight/languages/shell";
import { ts } from "@tanstack/highlight/languages/ts";
import { tsx } from "@tanstack/highlight/languages/tsx";
import { createTanStackMarkdownHighlighter } from "@tanstack/highlight/markdown";
import { createThemeCss } from "@tanstack/highlight/theme";
import { githubDarkTheme } from "@tanstack/highlight/themes/github-dark";
import { githubLightTheme } from "@tanstack/highlight/themes/github-light";
import type { CodeHighlighter } from "@tanstack/markdown";

// Only the languages the posts use are registered: an unknown one degrades to escaped plain text.
const highlighter = createHighlighter({
  languages: [plaintext, html, css, js, jsx, ts, tsx, json, shell],
});

const base = createTanStackMarkdownHighlighter(highlighter);

// The names authors write in a fence, and the ids the highlighter knows them by.
const aliases: Record<string, string> = {
  typescript: "ts",
  javascript: "js",
  bash: "shell",
  sh: "shell",
  zsh: "shell",
};

export const highlightMarkdownCode: CodeHighlighter = (code, lang, options) =>
  base(code, lang ? (aliases[lang.toLowerCase()] ?? lang) : lang, options);

// The default theme is dark but the visitor can switch (lib/theme.ts); the light theme is the fallback here.
export const markdownThemeCss = createThemeCss({
  light: githubLightTheme,
  dark: githubDarkTheme,
  lightSelector: ".markdown-renderer",
  darkSelector: ".dark .markdown-renderer",
  codeBlockSelector: ".markdown-renderer pre.tm-code",
  lineNumbersSelector: ".markdown-renderer .tm-code--line-numbers",
});
