import { createFileRoute } from "@tanstack/react-router";

import { SettingsView } from "@/components/settings/settings-view";
import { titleHead } from "@/lib/page-head";
import { settingsOptions } from "@/lib/settings";

export const Route = createFileRoute("/_auth/configuracoes")({
  head: titleHead("settings.title"),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsOptions(context.trpc)),
  component: SettingsView,
});
