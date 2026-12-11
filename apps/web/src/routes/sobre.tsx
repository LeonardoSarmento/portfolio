import { createFileRoute, redirect } from "@tanstack/react-router";

// The About moved to the front page; old links to /sobre keep working.
export const Route = createFileRoute("/sobre")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
