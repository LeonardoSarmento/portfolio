import handler from "@tanstack/react-start/server-entry";
import { createAxiomDrain } from "evlog/axiom";
import { initWorkersLogger, withEvlog } from "evlog/workers";

initWorkersLogger({ env: { service: "portfolio-web" } });

// evlog reads Axiom's keys from process.env: with no keys (local development leaves them empty on purpose) there is
// nowhere to send the logs, so the drain is not attached instead of warning on every request. Logs still print.
const axiomConfigured = Boolean(process.env.AXIOM_API_KEY && process.env.AXIOM_DATASET);

export default withEvlog(
  async (request) => {
    return handler.fetch(request);
  },
  axiomConfigured ? { drain: createAxiomDrain() } : {},
);
