import { createAgent, registerTools } from "@ui-sdk/react/agent";

declare global {
  interface Window {
    __uiAgent?: ReturnType<typeof createAgent>;
  }
}

let started = false;

/**
 * Lets an agent read the app's ui-sdk components and call their actions (ui-sdk, "Connect an
 * Agent"). Anything marked `data-agent-confirm` (publish, unpublish, delete, discard changes) is
 * never done on the agent's own: the person is asked first, with the sentence the control carries.
 * Browser only, and once.
 */
export function startAgentBridge() {
  if (started || typeof window === "undefined") {
    return;
  }
  started = true;
  const agent = createAgent({
    allow: (step) => (step.confirm ? window.confirm(`Um agente quer: ${step.confirm}. Permitir?`) : true),
  });
  // The bridge above already asks, so the WebMCP tools must not ask a second time.
  registerTools(agent, { allow: () => true });
  if (import.meta.env.DEV) {
    // Dev only: lets the proof read what an agent would see.
    window.__uiAgent = agent;
  }
}
