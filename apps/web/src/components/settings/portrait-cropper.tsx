import { useEffect, useRef, useState } from "react";

import { AuthorAvatar } from "@/components/ui/author-avatar";
import { MAX_ZOOM, clampCrop, coverScale, sourceRect, zoomTo } from "@/lib/crop";
import type { Crop, Size } from "@/lib/crop";
import { useSettingsChanges } from "@/lib/settings-admin";
import { usePortrait, useSiteSettings } from "@/lib/settings";
import { toast } from "@portfolio/ui/components/toast";

const VIEW = 280;
const OUTPUT = 512;
const ACCEPT = "image/png,image/jpeg,image/webp";

type Loaded = { url: string; size: Size; image: HTMLImageElement };

/**
 * The portrait: choose a picture, drag it and zoom until the face sits in the circle, then save. The crop is made
 * here, in the browser (a 512 px square JPEG), so the server only ever receives the finished square and every place
 * that shows the author's face (post bylines, the About page, the contact sheet) draws the same crop.
 */
export function PortraitCropper() {
  const settings = useSiteSettings();
  const current = usePortrait();
  const { upload, removeAvatar } = useSettingsChanges();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [problem, setProblem] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // The object URL of the chosen file is released when another one is chosen or the screen closes.
  useEffect(() => () => {
    if (loaded) {URL.revokeObjectURL(loaded.url);}
  }, [loaded]);

  function choose(file: File | undefined) {
    if (!file) {return;}
    if (!ACCEPT.split(",").includes(file.type)) {
      setProblem("Use uma imagem PNG, JPG ou WebP.");
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setProblem(null);
      setLoaded({ url, size: { width: image.naturalWidth, height: image.naturalHeight }, image });
      setCrop({ zoom: 1, x: 0, y: 0 });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setProblem("Não foi possível abrir essa imagem.");
    };
    image.src = url;
  }

  const move = (next: Crop) => loaded && setCrop(clampCrop(next, loaded.size, VIEW));
  const scale = loaded ? coverScale(loaded.size, VIEW) * crop.zoom : 1;

  async function save() {
    if (!loaded) {return;}
    const { sx, sy, side } = sourceRect(crop, loaded.size, VIEW);
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) {return;}
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(loaded.image, sx, sy, side, side, 0, 0, OUTPUT, OUTPUT);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) {
      setProblem("Não foi possível preparar a imagem.");
      return;
    }
    upload.mutate(blob, {
      onSuccess: () => {
        toast.success("Foto atualizada");
        setLoaded(null);
      },
      onError: (error) => setProblem(error.message),
    });
  }

  return (
    <section aria-label="Foto" className="border-line bg-card rounded-[14px] border p-5">
      <h2 className="font-display m-0 text-[15px] font-extrabold">Foto</h2>
      <p className="text-dim m-0 mt-1 text-[13px] leading-normal">Aparece ao lado do seu nome nos posts e projetos, no topo do Sobre e na janela de contato.</p>

      <div className="mt-4 flex flex-wrap items-start gap-6">
        {loaded ? (
          <div className="flex flex-col gap-3">
            <div
              role="application"
              tabIndex={0}
              aria-label="Enquadramento da foto: arraste, use as setas ou o zoom"
              className="focus-visible:ring-signal relative cursor-grab touch-none overflow-hidden rounded-xl bg-black outline-none select-none focus-visible:ring-2 active:cursor-grabbing"
              style={{ width: VIEW, height: VIEW }}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, y: event.clientY, start: crop };
              }}
              onPointerMove={(event) => {
                const d = drag.current;
                if (d) {move({ ...d.start, x: d.start.x + event.clientX - d.x, y: d.start.y + event.clientY - d.y });}
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onWheel={(event) => loaded && setCrop(zoomTo(crop, crop.zoom * (event.deltaY < 0 ? 1.08 : 0.92), loaded.size, VIEW))}
              onKeyDown={(event) => {
                const step = event.shiftKey ? 24 : 6;
                const delta = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
                if (delta) {
                  event.preventDefault();
                  move({ ...crop, x: crop.x + delta[0]!, y: crop.y + delta[1]! });
                }
              }}
            >
              <img
                src={loaded.url}
                alt=""
                draggable={false}
                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
                style={{
                  width: loaded.size.width,
                  height: loaded.size.height,
                  transform: `translate(calc(-50% + ${crop.x}px), calc(-50% + ${crop.y}px)) scale(${scale})`,
                }}
              />
              {/* The circle the face must sit in: everything outside it is dimmed. */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.55)]" />
            </div>
            <label className="text-dim flex items-center gap-3 text-xs">
              Zoom
              <input
                type="range"
                min={1}
                max={MAX_ZOOM}
                step={0.01}
                value={crop.zoom}
                onChange={(event) => setCrop(zoomTo(crop, Number(event.target.value), loaded.size, VIEW))}
                className="accent-[var(--signal)] flex-1"
              />
            </label>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <AuthorAvatar size={140} className="border-line-2 border" />
            <span className="text-dim text-xs">{settings?.avatarUrl ? "Foto enviada por você" : "Foto padrão do site"}</span>
          </div>
        )}

        <div className="flex min-w-[200px] flex-1 flex-col gap-3">
          {loaded ? (
            <>
              <div className="flex items-end gap-3" aria-label="Prévia do recorte nos tamanhos do site">
                {[72, 40, 24].map((size) => (
                  <Preview key={size} loaded={loaded} crop={crop} size={size} />
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={() => void save()} disabled={upload.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-60">
                  {upload.isPending ? "Enviando…" : "Salvar foto"}
                </button>
                <button type="button" onClick={() => setLoaded(null)} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm">Cancelar</button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => input.current?.click()} className="bg-cta inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white">Escolher outra foto</button>
              {settings?.avatarUrl ? (
                <button type="button" onClick={() => removeAvatar.mutate(undefined, { onSuccess: () => toast.success("Voltou a foto padrão") })} disabled={removeAvatar.isPending} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm disabled:opacity-60">
                  Usar a foto padrão
                </button>
              ) : null}
            </div>
          )}
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
          {problem ? <p role="alert" className="text-destructive m-0 text-[13px]">{problem}</p> : null}
          {!loaded ? <p className="text-faint m-0 text-xs">{current ? "PNG, JPG ou WebP. Você enquadra o rosto antes de salvar." : ""}</p> : null}
        </div>
      </div>
    </section>
  );
}

/** The picture as the site will draw it at one size, from the same crop. */
function Preview({ loaded, crop, size }: { loaded: Loaded; crop: Crop; size: number }) {
  const ratio = size / VIEW;
  const scale = coverScale(loaded.size, VIEW) * crop.zoom * ratio;
  return (
    <span className="bg-black relative block overflow-hidden rounded-full" style={{ width: size, height: size }}>
      <img
        src={loaded.url}
        alt=""
        className="absolute top-1/2 left-1/2 max-w-none"
        style={{
          width: loaded.size.width,
          height: loaded.size.height,
          transform: `translate(calc(-50% + ${crop.x * ratio}px), calc(-50% + ${crop.y * ratio}px)) scale(${scale})`,
        }}
      />
    </span>
  );
}
