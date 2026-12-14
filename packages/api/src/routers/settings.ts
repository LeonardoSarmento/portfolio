import type { Context } from "../core/context";
import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { settingsSave } from "../schemas/settings";
import { getSettings, saveSettings, setAvatarKey } from "../services/settings";
import type { SettingsRow } from "../services/settings";

/** What the web shows: the avatar as a URL built from its key, never the key itself. */
const view = (ctx: Pick<Context, "attachmentUrl">, row: SettingsRow) => ({
  profile: row.profile,
  companion: row.companion,
  background: row.background,
  avatarUrl: row.avatarKey ? ctx.attachmentUrl(row.avatarKey) : null,
  updatedAt: row.updatedAt,
});

export const settingsRouter = router({
  /** Public: the author's settings, as the site shows them. */
  get: publicProcedure.query(async ({ ctx }) => view(ctx, await getSettings(ctx.db))),

  /** Author only: saves the profile, the companion and/or the background. A key left out keeps what is stored. */
  save: authorProcedure
    .input(settingsSave)
    .mutation(async ({ ctx, input }) => view(ctx, await saveSettings(ctx.db, input))),

  /** Author only: the avatar goes back to the default. The object is removed. */
  removeAvatar: authorProcedure.mutation(async ({ ctx }) => {
    await setAvatarKey(ctx.db, ctx.storage, null);
    return { ok: true as const };
  }),
});
