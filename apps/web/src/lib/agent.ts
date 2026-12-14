declare global {
  interface Window {
    __uiAgent?: ReturnType<typeof import("@ui-sdk/react/agent").createAgent>;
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
  // The agent library is large and nobody waits for it: it is fetched once the page is idle.
  const start = () =>
    void import("@ui-sdk/react/agent").then(({ createAgent, registerTools }) => {
      const agent = createAgent({
        allow: (step) => (step.confirm ? window.confirm(`Um agente quer: ${step.confirm}. Permitir?`) : true),
      });
      // The bridge above already asks, so the WebMCP tools must not ask a second time.
      registerTools(agent, { allow: () => true });
      if (import.meta.env.DEV) {
        // Dev only: lets the proof read what an agent would see.
        window.__uiAgent = agent;
      }
    });
  // A few seconds after the page is up, when the browser has nothing else to do.
  setTimeout(() => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(start, { timeout: 4000 });
    } else {
      start();
    }
  }, 5000);
}
