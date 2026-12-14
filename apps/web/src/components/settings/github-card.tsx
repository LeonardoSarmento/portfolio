import { toast } from "@portfolio/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SettingsCard } from "@/components/settings/settings-card";
import { useI18n } from "@/i18n/react";
import { dayOf } from "@/lib/dates";
import { noteDay } from "@/lib/github";
import { useTRPC } from "@/utils/trpc";

/**
 * The GitHub numbers of the About page come from a snapshot the server refreshes once a day. This block asks for a
 * fresh one now (the server ignores the request when the last snapshot is under ten minutes old).
 */
export function GithubCard() {
  const { t, locale } = useI18n();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const snapshot = useQuery({ ...trpc.about.github.queryOptions(), retry: false, meta: { silent: true } });
  const refresh = useMutation(
    trpc.about.refreshGithub.mutationOptions({
      onSuccess: async (result) => {
        await queryClient.invalidateQueries(trpc.about.pathFilter());
        toast.success(result.updated ? t("settings.github.updated") : t("settings.github.recent"));
      },
      onError: (error) => toast.error(error.message),
    }),
  );
  const syncedAt = snapshot.data?.syncedAt;

  return (
    <SettingsCard
      id="github"
      icon="M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5"
      title={t("settings.github.title")}
      text={t("settings.github.text")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-dim m-0 text-[13px]" aria-live="polite">
          {syncedAt ? t("settings.github.lastSync", noteDay(dayOf(syncedAt), locale)) : t("settings.github.never")}
        </p>
        <button
          type="button"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending}
          className="border-line-3 text-foreground inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] active:scale-[0.97] disabled:opacity-60 hover:[@media(hover:hover)]:bg-row-hover"
        >
          {refresh.isPending ? t("settings.github.refreshing") : t("settings.github.refresh")}
        </button>
      </div>
    </SettingsCard>
  );
}
