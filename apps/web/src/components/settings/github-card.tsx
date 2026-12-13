import { toast } from "@portfolio/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SettingsCard } from "@/components/settings/settings-card";
import { dayOf } from "@/lib/dates";
import { useTRPC } from "@/utils/trpc";

const brDay = (day: string) => day.split("-").reverse().join("/");

/**
 * The GitHub numbers of the About page come from a snapshot the server refreshes once a day. This block asks for a
 * fresh one now (the server ignores the request when the last snapshot is under ten minutes old).
 */
export function GithubCard() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const snapshot = useQuery({ ...trpc.about.github.queryOptions(), retry: false, meta: { silent: true } });
  const refresh = useMutation(
    trpc.about.refreshGithub.mutationOptions({
      onSuccess: async (result) => {
        await queryClient.invalidateQueries(trpc.about.pathFilter());
        toast.success(result.updated ? "Números do GitHub atualizados" : "Já estava atualizado há pouco. Tente de novo em alguns minutos.");
      },
      onError: (error) => toast.error(error.message),
    }),
  );
  const syncedAt = snapshot.data?.syncedAt;

  return (
    <SettingsCard
      id="github"
      icon="M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5"
      title="GitHub"
      text="Os números do seu perfil no Sobre (repositórios, estrelas e linguagens). O site os atualiza sozinho uma vez por dia."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-dim m-0 text-[13px]" aria-live="polite">
          {syncedAt ? `Última atualização em ${brDay(dayOf(syncedAt))}.` : "Ainda sem atualização: o Sobre usa a cópia guardada no código."}
        </p>
        <button
          type="button"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending}
          className="border-line-3 text-foreground inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] active:scale-[0.97] disabled:opacity-60 hover:[@media(hover:hover)]:bg-row-hover"
        >
          {refresh.isPending ? "Atualizando…" : "Atualizar agora"}
        </button>
      </div>
    </SettingsCard>
  );
}
