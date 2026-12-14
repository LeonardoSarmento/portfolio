// Starts the real local stack and keeps it up until killed (for Lighthouse runs against a production build).
import { startStack } from "./stack.mjs";
const stack = await startStack({ allowSignup: "false" });
console.log(`PRONTO web ${stack.webUrl} servidor ${stack.serverUrl}`);
await new Promise(() => {});
