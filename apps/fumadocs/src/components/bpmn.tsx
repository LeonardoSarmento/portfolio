import { useEffect, useRef, useState } from "react";

type BpmnProps = {
  /** Path under `public/`, for example `/bpmn/avaliador.bpmn`. */
  src: string;
  /** Maximum viewer height in pixels. */
  height?: number;
  /** Minimum viewer height in pixels. */
  minHeight?: number;
};

/**
 * Renders a BPMN 2.0 file with bpmn-js (read-only, pan and zoom).
 * Client-only: bpmn-js needs the DOM, so the server renders just the frame.
 */
export function Bpmn({ src, height = 560, minHeight = 220 }: BpmnProps) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let destroyed = false;
    let viewer: { destroy: () => void } | undefined;

    async function load() {
      const [{ default: NavigatedViewer }, response] = await Promise.all([
        import("bpmn-js/lib/NavigatedViewer"),
        fetch(src),
      ]);
      if (!response.ok) {
        throw new Error(`Falha ao carregar ${src} (${response.status})`);
      }
      const xml = await response.text();
      if (destroyed || !container.current) {
        return;
      }
      const instance = new NavigatedViewer({ container: container.current });
      viewer = instance;
      await instance.importXML(xml);
      const canvas = instance.get<{
        zoom: (mode: string) => void;
        viewbox: () => { inner: { width: number; height: number } };
        resized: () => void;
      }>("canvas");
      // Fit the frame to the diagram's aspect ratio so short diagrams leave no blank space.
      const { inner } = canvas.viewbox();
      const width = container.current.clientWidth;
      const fitted = Math.round((width * inner.height) / inner.width) + 24;
      container.current.style.height = `${Math.min(Math.max(fitted, minHeight), height)}px`;
      canvas.resized();
      canvas.zoom("fit-viewport");
    }

    load().catch((error_: unknown) => {
      if (!destroyed) {
        setError(error_ instanceof Error ? error_.message : String(error_));
      }
    });

    return () => {
      destroyed = true;
      viewer?.destroy();
    };
  }, [src, height, minHeight]);

  return (
    <figure className="not-prose my-6">
      <div
        ref={container}
        role="img"
        aria-label={`Diagrama BPMN: ${src}`}
        style={{ height: minHeight }}
        className="bpmn-frame overflow-hidden rounded-lg border bg-white dark:bg-neutral-950"
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <figcaption className="mt-2 text-sm text-fd-muted-foreground">
        Arraste para mover, role para ampliar.{" "}
        <a className="underline" href={src} download>
          Baixar .bpmn
        </a>{" "}
        (abre no bpmn.io e no Camunda Modeler).
      </figcaption>
    </figure>
  );
}
