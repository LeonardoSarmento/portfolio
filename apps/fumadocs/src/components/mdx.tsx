import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { Bpmn } from "./bpmn";
import { Mermaid } from "./mermaid";
import { Status } from "./status";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Bpmn,
    Mermaid,
    Status,
    Steps,
    Step,
    Tabs,
    Tab,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
