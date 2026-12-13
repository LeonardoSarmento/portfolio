import { createFileRoute } from "@tanstack/react-router";

import { SettingsView } from "@/components/settings/settings-view";
import { createTranslate } from "@/i18n/translate";
import { settingsOptions } from "@/lib/settings";

export const Route = createFileRoute("/_auth/configuracoes")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("settings.title") }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsOptions(context.trpc)),
  component: SettingsView,
});
