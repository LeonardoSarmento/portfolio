import { createFileRoute } from "@tanstack/react-router";

import { SettingsView } from "@/components/settings/settings-view";
import { settingsOptions } from "@/lib/settings";

export const Route = createFileRoute("/_auth/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsOptions(context.trpc)),
  component: SettingsView,
});
