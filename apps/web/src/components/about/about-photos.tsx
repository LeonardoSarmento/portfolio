import { Image } from "@portfolio/ui/components/image";
import { toast } from "@portfolio/ui/components/toast";
import { useT } from "@/i18n/react";
import { useRef, useState } from "react";

import {
  ABOUT_ALT_MAX,
  ABOUT_PHOTOS_MAX,
  PHOTO_ACCEPT,
  photoProblem,
  useAboutPhotoChanges,
  useAboutPhotos,
} from "@/lib/about-photos";
import type { AboutPhoto } from "@/lib/about-photos";
import { useAuthorAccess } from "@/lib/author";
import { AttachmentError, formatSize } from "@/lib/attachments";

const small = "border-line-2 text-soft inline-flex h-8 items-center rounded-md border px-2.5 text-xs hover:text-foreground focus-visible:ring-2 focus-visible:ring-signal outline-none disabled:opacity-50";
const danger = "border-destructive text-destructive inline-flex h-8 items-center rounded-md border px-2.5 text-xs focus-visible:ring-2 focus-visible:ring-signal outline-none";

/** One row of the author's editor: the photo, its description, the order and the removal. */
function EditRow({ photo, index, count }: { photo: AboutPhoto; index: number; count: number }) {
  const t = useT();
  const { setAlt, move, remove } = useAboutPhotoChanges();
  const [alt, setAltText] = useState(photo.alt);
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const saveAlt = async () => {
    if (alt.trim() === photo.alt) {
      return;
    }
    setProblem(null);
    try {
      await setAlt.mutateAsync({ id: photo.id, alt });
      toast.success(t("about.altSaved"));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : t("about.altFailed"));
    }
  };
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : fallback);
    }
  };

  return (
    <li className="border-line-2 flex gap-3 rounded-[10px] border p-3" data-testid="about-photo-row">
      <Image src={photo.url} alt="" className="border-line-3 size-20 flex-none rounded-lg border object-cover" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label className="text-faint text-[11px] tracking-[0.06em] uppercase" htmlFor={`foto-alt-${photo.id}`}>
          Descrição da foto {index + 1}
        </label>
        <input
          id={`foto-alt-${photo.id}`}
          value={alt}
          maxLength={ABOUT_ALT_MAX}
          placeholder={t("about.altPlaceholder")}
          onChange={(event) => setAltText(event.target.value)}
          onBlur={() => void saveAlt()}
          className="bg-field-2 border-line-2 text-foreground h-9 w-full rounded-lg border px-2.5 text-[13px] outline-none focus-visible:border-signal"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-dim mr-auto truncate text-xs" title={photo.name}>{photo.name} · {formatSize(photo.size)}</span>
          <button type="button" aria-label={t("about.moveBefore", index + 1)} disabled={index === 0 || move.isPending} onClick={() => void run(() => move.mutateAsync({ id: photo.id, direction: "earlier" }), t("about.moveFailed"))} className={small}>←</button>
          <button type="button" aria-label={t("about.moveAfter", index + 1)} disabled={index === count - 1 || move.isPending} onClick={() => void run(() => move.mutateAsync({ id: photo.id, direction: "later" }), t("about.moveFailed"))} className={small}>→</button>
          {confirming ? (
            <>
              <button type="button" data-agent-confirm={`Remove a foto ${photo.name} da página Sobre`} disabled={remove.isPending} onClick={() => void run(async () => { await remove.mutateAsync({ id: photo.id }); toast.success(t("about.photoRemoved")); }, t("about.removeFailed"))} className={danger}>{t("about.confirmRemoval")}</button>
              <button type="button" onClick={() => setConfirming(false)} className={small}>{t("common.cancel")}</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={small}>{t("about.remove")}</button>
          )}
        </div>
        {problem ? <p role="alert" className="text-destructive m-0 text-xs">{problem}</p> : null}
      </div>
    </li>
  );
}

/** The author's editor: add photos, describe, reorder, remove. Only rendered for a signed-in author. */
function Editor({ photos }: { photos: Array<AboutPhoto> }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const { upload } = useAboutPhotoChanges();
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const full = photos.length >= ABOUT_PHOTOS_MAX;

  const send = async (files: FileList | null) => {
    setProblem(null);
    for (const file of Array.from(files ?? [])) {
      const refused = photoProblem(file);
      if (refused) {
        setProblem(refused);
        return;
      }
      setSending(file.name);
      try {
        await upload.mutateAsync(file);
      } catch (error) {
        setProblem(error instanceof AttachmentError ? error.message : t("about.uploadFailed"));
        break;
      } finally {
        setSending(null);
      }
    }
  };

  return (
    <div className="border-line-2 mb-4 rounded-[14px] border p-4" data-testid="about-photos-editor">
      <input
        ref={input}
        id="foto-sobre-arquivo"
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        aria-label={t("about.photoFiles")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          void send(event.target.files);
          event.target.value = "";
        }}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-dim text-xs tabular-nums">{photos.length} / {ABOUT_PHOTOS_MAX} fotos</span>
        <button type="button" disabled={full || sending !== null} onClick={() => input.current?.click()} className={`${small} ml-auto`}>
          {sending ? t("about.sendingPhotos", String(sending)) : t("about.addPhotos")}
        </button>
      </div>
      {full ? <p className="text-dim m-0 mb-3 text-xs">A página aceita até {ABOUT_PHOTOS_MAX} fotos. Remova uma para enviar outra.</p> : null}
      {problem ? <p role="alert" className="text-destructive m-0 mb-3 text-xs">{problem}</p> : null}
      {photos.length === 0 ? (
        <p className="text-dim m-0 text-xs">{t("about.noPhotosYet")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {photos.map((photo, index) => <EditRow key={photo.id} photo={photo} index={index} count={photos.length} />)}
        </ul>
      )}
    </div>
  );
}

/**
 * "Fora do código": the photos of the author, from the platform (not from the code). Everyone sees the
 * gallery; the signed-in author also gets "Editar fotos", and sees the section even while it is empty.
 */
export function AboutPhotos({ className }: { className: string }) {
  const t = useT();
  const { author } = useAuthorAccess();
  const { data } = useAboutPhotos();
  const [editing, setEditing] = useState(false);
  const photos = data ?? [];
  if (photos.length === 0 && !author) {
    return null;
  }
  return (
    <section aria-label={t("about.outside")}>
      <div className="mb-4 flex items-baseline gap-3">
        <h2 className={`${className} mb-0 flex-1`}>{t("about.outside")}</h2>
        {author ? (
          <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className={small}>
            {editing ? t("about.finishEditing") : t("about.editPhotos")}
          </button>
        ) : null}
      </div>
      {author && editing ? <Editor photos={photos} /> : null}
      {photos.length > 0 ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3" data-testid="about-gallery">
          {photos.map((photo) => (
            <li key={photo.id} className="m-0">
              <Image src={photo.url} alt={photo.alt} loading="lazy" className="border-line bg-card aspect-[4/3] w-full rounded-[14px] border object-cover" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-dim m-0 text-[13px]">{t("about.noPhotos")}</p>
      )}
    </section>
  );
}
