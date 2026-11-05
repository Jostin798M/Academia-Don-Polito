// Mensajes entre la interfaz y el worker de exportación.

export interface MathMeta {
  error: boolean;
  tex: string;
  /** Alto y desplazamiento vertical en "ex" (unidades de MathJax). */
  h: number;
  va: number;
}

export interface ImageMeta {
  ok: boolean;
  path: string;
  src: string;
}

export interface ImagePayload {
  id: string;
  src: string;
  bytes?: Uint8Array;
  ext?: "png" | "jpg" | "gif" | "svg";
}

export type WorkerRequest =
  | { type: "init"; fontUrls: string[] }
  | {
      type: "compile";
      id: number;
      main: string;
      config: Record<string, unknown>;
      images: ImagePayload[];
      math: { id: string; tex: string; display: boolean }[];
      fontUrls: string[];
    };

export type WorkerResponse =
  | { type: "progress"; loaded: number; total: number; label: string }
  | { type: "ready" }
  | { type: "init-error"; message: string }
  | { type: "result"; id: number; pdf: Uint8Array; ms: number }
  | { type: "error"; id: number; message: string };
