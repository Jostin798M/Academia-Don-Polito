// Bloques no textuales: código, ecuación, imagen, marcador, vídeo, enlaces a
// páginas, tabla de contenidos e icono de llamada.

import { Selector } from "../Selector";
import hljs from "highlight.js/lib/common";
import { hljsPseudocode } from "../../code/pseudocode";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as A from "../../core/actions";
import { plain } from "../../core/richtext";
import { useRecord, useStoreVersion } from "../../core/store";
import type { Block, ID } from "../../core/types";
import { EmojiPicker } from "../EmojiPicker";
import { openExternal, pickFiles } from "../files";
import { directImageUrl, hasFiles, imageFiles, imageFileToSrc, probeImage } from "./media";
import { Icon } from "../icons";
import { Popover } from "../Popover";
import { renderKatex } from "../render-ctx";
import { MathPalette } from "./MathPalette";
import { PythonCell } from "../practica/PythonCell";
import { insertTemplate } from "./mathSymbols";
import { navigate, peekAtom, readPref, requestFocus, selectionAtom, toast, writePref } from "../state";

hljs.registerLanguage("pseudocode", hljsPseudocode);

export const CODE_LANGUAGES = [
  "plain", "pseudocode", "bash", "c", "cpp", "csharp", "css", "diff", "go", "graphql", "ini", "java", "javascript", "json", "kotlin", "lua",
  "makefile", "markdown", "objectivec", "perl", "php", "python", "r", "ruby", "rust", "scss", "shell", "sql", "swift", "typescript",
  "vbnet", "xml", "yaml",
];

export function CodeBlock({ block, focused, children }: { block: Block; focused: boolean; children: ReactNode }) {
  const lang = block.format.code_language ?? "plain";
  const code = plain(block.properties.title);
  const highlighted = useMemo(() => {
    if (focused || lang === "plain" || !hljs.getLanguage(lang)) return null;
    try {
      return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
    } catch {
      return null;
    }
  }, [code, lang, focused]);
  return (
    <div className={`b-code${block.format.code_wrap ? " wrap" : ""}`}>
      <div className="b-code-bar" contentEditable={false}>
        <Selector value={lang} onChange={(e) => A.setFormat(block.id, { code_language: e.target.value })} aria-label="Lenguaje">
          {CODE_LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l === "plain" ? "Texto plano" : l === "pseudocode" ? "Pseudocódigo" : l}
            </option>
          ))}
        </Selector>
        <span className="spacer" />
        <button className="btn ghost sm" onClick={() => A.setFormat(block.id, { code_wrap: !block.format.code_wrap })} title="Ajustar líneas">
          <Icon.wrap />
        </button>
        <button
          className="btn ghost sm"
          onClick={() => {
            void navigator.clipboard?.writeText(code);
            toast("Código copiado");
          }}
          title="Copiar"
        >
          <Icon.copy /> Copiar
        </button>
      </div>
      <div className="b-code-body">
        {/* El resaltado se superpone cuando no se edita; al editar se ve el texto plano. */}
        <div className={highlighted ? "code-hidden" : ""}>{children}</div>
        {highlighted && (
          <pre
            className="b-code-hl hljs"
            onMouseDown={(e) => {
              e.preventDefault();
              requestFocus(block.id, "end");
            }}
            dangerouslySetInnerHTML={{ __html: highlighted + "\n" }}
          />
        )}
      </div>
      {lang === "python" && <PythonCell codigo={code} />}
    </div>
  );
}

export function EquationBlock({ block, readOnly }: { block: Block; readOnly?: boolean }) {
  const expr = plain(block.properties.title);
  const [edit, setEdit] = useState<DOMRect | null>(null);
  const [draft, setDraft] = useState(expr);
  const [palette, setPalette] = useState(() => readPref("mathPaletteOpen", false));
  const ref = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  // Una ecuación recién creada abre el editor.
  useEffect(() => {
    if (!expr && !readOnly && ref.current) {
      setDraft("");
      setEdit(ref.current.getBoundingClientRect());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const open = (withPalette?: boolean) => {
    if (readOnly || !ref.current) return;
    if (!edit) setDraft(expr);
    if (withPalette !== undefined) togglePalette(withPalette);
    setEdit(ref.current.getBoundingClientRect());
  };
  const togglePalette = (v: boolean) => {
    setPalette(v);
    writePref("mathPaletteOpen", v);
  };
  const save = () => {
    A.setTitle(block.id, draft ? [[draft]] : []);
    setEdit(null);
  };
  /** Inserta un símbolo o una plantilla donde está el cursor (o en lugar de la selección). */
  const insert = (tex: string) => {
    const ta = taRef.current;
    const start = ta?.selectionStart ?? draft.length;
    const end = ta?.selectionEnd ?? draft.length;
    const r = insertTemplate(draft, start, end, tex);
    setDraft(r.value);
    requestAnimationFrame(() => {
      taRef.current?.focus();
      taRef.current?.setSelectionRange(r.caret, r.caret);
    });
  };
  return (
    <>
      <div className={`b-equation-wrap${edit ? " editing" : ""}`}>
        {!readOnly && (
          <button
            className="eq-sym-btn"
            title="Símbolos matemáticos (letras griegas, operadores, fracciones…)"
            onClick={(e) => {
              e.stopPropagation();
              open(true);
            }}
          >
            ∑ Símbolos
          </button>
        )}
        <div
          ref={ref}
          className={`b-equation${expr ? "" : " empty"}`}
          onClick={() => open()}
          dangerouslySetInnerHTML={{ __html: expr ? renderKatex(expr, true) : "<span>∑ Añade una ecuación TeX</span>" }}
        />
      </div>
      {edit && (
        <Popover anchor={edit} onClose={() => setEdit(null)} width={palette ? 560 : 420}>
          <div className="eq-editor">
            <div className="eq-editor-bar">
              <button className={`eq-sym-toggle${palette ? " on" : ""}`} onClick={() => togglePalette(!palette)} aria-pressed={palette}>
                ∑ Símbolos
              </button>
            </div>
            {palette && <MathPalette onInsert={insert} />}
            <textarea
              ref={taRef}
              autoFocus
              value={draft}
              placeholder="E = mc^2"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  save();
                }
              }}
            />
            <div className="eq-preview" dangerouslySetInnerHTML={{ __html: renderKatex(draft || "\\square", true) }} />
            <div className="row gap end">
              <span className="muted sm eq-tip">
                <code>a/b</code> se ve como fracción · <code>//</code> barra normal · Mayús+Intro: nueva línea
              </span>
              <button className="btn primary" onClick={save}>
                Hecho ↵
              </button>
            </div>
          </div>
        </Popover>
      )}
    </>
  );
}

/** Bloques de imagen que deben abrir su panel al aparecer vacíos (p. ej. tras «Cambiar»). */
const openOnMount = new Set<ID>();

function MediaPlaceholder({ block, kind, readOnly }: { block: Block; kind: "image" | "bookmark" | "video"; readOnly?: boolean }) {
  const [tab, setTab] = useState<"upload" | "link">(kind === "image" ? "upload" : "link");
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState<DOMRect | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!readOnly && ref.current && (Date.now() - block.created_time < 2000 || openOnMount.delete(block.id))) setOpen(ref.current.getBoundingClientRect());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const label = { image: "Añadir una imagen", bookmark: "Añadir un marcador web", video: "Insertar un vídeo" }[kind];
  const icon = { image: <Icon.image />, bookmark: <Icon.link />, video: <Icon.play /> }[kind];
  const submit = (src: string) => {
    if (!src.trim()) return;
    A.setFormat(block.id, { display_source: src.trim() });
    setOpen(null);
  };
  const submitImageUrl = async (raw: string, force = false) => {
    if (!raw.trim()) return;
    const src = directImageUrl(raw);
    if (force) return submit(src);
    setChecking(true);
    setFailed(null);
    const ok = await probeImage(src);
    setChecking(false);
    if (ok) submit(src);
    else setFailed(src);
  };
  const takeFile = async (f: File | undefined) => {
    if (!f) return;
    const src = await imageFileToSrc(f);
    if (src) submit(src);
  };
  const fileDrop =
    kind === "image" && !readOnly
      ? {
          onDragOver: (e: React.DragEvent) => {
            if (!hasFiles(e.dataTransfer)) return;
            e.preventDefault();
            e.stopPropagation();
            setOver(true);
          },
          onDragLeave: () => setOver(false),
          onDrop: (e: React.DragEvent) => {
            if (!hasFiles(e.dataTransfer)) return;
            e.preventDefault();
            e.stopPropagation();
            setOver(false);
            void takeFile(imageFiles(e.dataTransfer)[0]);
          },
        }
      : {};
  return (
    <>
      <div
        ref={ref}
        className={`media-placeholder${over ? " over" : ""}`}
        data-media-placeholder={kind}
        onClick={(e) => !readOnly && setOpen(e.currentTarget.getBoundingClientRect())}
        {...fileDrop}
      >
        {icon} {over ? "Suelta la imagen aquí" : label}
      </div>
      {open && (
        <Popover anchor={open} onClose={() => setOpen(null)} width={Math.min(540, open.width)}>
          <div
            className="media-panel"
            {...fileDrop}
            onPaste={(e) => {
              const f = kind === "image" ? imageFiles(e.clipboardData)[0] : undefined;
              if (f) {
                e.preventDefault();
                void takeFile(f);
              }
            }}
          >
            {kind === "image" && (
              <div className="tabs">
                <button className={tab === "upload" ? "on" : ""} onClick={() => setTab("upload")}>Subir</button>
                <button className={tab === "link" ? "on" : ""} onClick={() => setTab("link")}>Insertar enlace</button>
              </div>
            )}
            {tab === "upload" && kind === "image" ? (
              <div className="col gap">
                <button className="btn primary block" onClick={async () => void takeFile((await pickFiles("image/*"))[0])}>
                  Elegir una imagen
                </button>
                <span className="muted sm center">Se guarda dentro del espacio. También puedes pegarla (Ctrl+V) o soltarla aquí.</span>
              </div>
            ) : (
              <form
                className="col gap"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (kind === "image") void submitImageUrl(url);
                  else submit(url);
                }}
              >
                <input
                  autoFocus
                  placeholder={kind === "video" ? "Pega un enlace de YouTube, Vimeo o un .mp4…" : kind === "image" ? "Pega el enlace de la imagen…" : "Pega un enlace…"}
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setFailed(null);
                  }}
                />
                {failed && (
                  <div className="media-error" role="alert">
                    <strong>No se pudo cargar una imagen desde ese enlace.</strong>
                    <span>
                      Puede que sea el enlace de una página y no el de la imagen, o que el sitio no permita mostrarla fuera de él. En el navegador,
                      haz clic derecho sobre la imagen → «Copiar dirección de la imagen», o descárgala y súbela.
                    </span>
                    <button type="button" className="btn ghost sm" onClick={() => void submitImageUrl(url, true)}>
                      Insertar de todos modos
                    </button>
                  </div>
                )}
                <button className="btn primary block" type="submit" disabled={checking}>
                  {checking ? "Comprobando…" : kind === "bookmark" ? "Crear marcador" : "Insertar"}
                </button>
                {kind === "image" && !failed && <span className="muted sm center">Funciona con enlaces directos y también con Imgur, Google Drive (público), Dropbox, GitHub y Wikimedia.</span>}
              </form>
            )}
          </div>
        </Popover>
      )}
    </>
  );
}

export function ImageBlock({ block, readOnly }: { block: Block; readOnly?: boolean }) {
  const src = block.format.display_source;
  const [full, setFull] = useState(false);
  // Estado de carga ligado a la URL: cambiar de imagen vuelve a «cargando» sin efectos.
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const imgRef = useRef<HTMLDivElement>(null);
  const state = !src ? "loading" : failed === src ? "error" : loaded === src ? "ok" : "loading";
  if (!src) return <MediaPlaceholder block={block} kind="image" readOnly={readOnly} />;
  const width = block.format.block_width;
  const change = () => {
    openOnMount.add(block.id);
    A.setFormat(block.id, { display_source: undefined, block_width: undefined });
  };
  const startResize = (e: React.MouseEvent, side: 1 | -1) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = imgRef.current?.offsetWidth ?? 400;
    const max = imgRef.current?.parentElement?.offsetWidth ?? 800;
    const move = (ev: MouseEvent) => {
      const w = Math.max(80, Math.min(max, startW + side * 2 * (ev.clientX - startX)));
      if (imgRef.current) imgRef.current.style.width = `${w}px`;
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      A.setFormat(block.id, { block_width: imgRef.current?.offsetWidth });
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };
  if (state === "error") {
    const isData = src.startsWith("data:");
    return (
      <div className="b-image-error" role="alert">
        <Icon.image />
        <div className="bie-text">
          <strong>No se pudo cargar la imagen</strong>
          <span className="muted sm">
            {isData ? "La imagen guardada está dañada." : <>Revisa que el enlace sea la imagen en sí y que el sitio permita mostrarla. <span className="bie-url">{src}</span></>}
          </span>
        </div>
        {!readOnly && (
          <div className="bie-actions">
            {!isData && (
              <button className="btn ghost sm" onClick={() => { setFailed(null); setAttempt((n) => n + 1); }}>
                Reintentar
              </button>
            )}
            {!isData && (
              <button className="btn ghost sm" onClick={() => void openExternal(src)}>
                Abrir enlace
              </button>
            )}
            <button className="btn sm" onClick={change}>
              Cambiar imagen
            </button>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="b-image">
      <div ref={imgRef} className={`b-image-frame${state === "loading" ? " loading" : ""}`} style={{ width: width ? `${width}px` : undefined }}>
        <img
          key={attempt}
          src={src}
          alt={plain(block.properties.caption as never) || "Imagen"}
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
          onClick={() => selectionAtom.set([block.id])}
          onDoubleClick={() => setFull(true)}
        />
        {!readOnly && (
          <>
            <span className="resize-h left" onMouseDown={(e) => startResize(e, -1)} />
            <span className="resize-h right" onMouseDown={(e) => startResize(e, 1)} />
            <div className="b-image-tools">
              <button className="btn ghost sm" onClick={() => setFull(true)}>Ampliar</button>
              <button className="btn ghost sm" onClick={change}>Cambiar</button>
            </div>
          </>
        )}
      </div>
      {full && (
        <div className="lightbox" onClick={() => setFull(false)}>
          <img src={src} alt="" referrerPolicy="no-referrer" />
        </div>
      )}
    </div>
  );
}

export function BookmarkBlock({ block, readOnly }: { block: Block; readOnly?: boolean }) {
  const src = block.format.display_source;
  if (!src) return <MediaPlaceholder block={block} kind="bookmark" readOnly={readOnly} />;
  let host = src;
  try {
    host = new URL(/^https?:/.test(src) ? src : `https://${src}`).hostname;
  } catch {
    /* URL no válida: se muestra tal cual */
  }
  const href = /^https?:/.test(src) ? src : `https://${src}`;
  return (
    <a className="b-bookmark" href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.preventDefault(); void openExternal(href); }}>
      <div className="bm-text">
        <div className="bm-title">{host}</div>
        <div className="bm-url">{src}</div>
      </div>
      <div className="bm-icon">
        <Icon.link size={22} />
      </div>
    </a>
  );
}

function embedUrl(src: string): string | null {
  let m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{6,})/.exec(src);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(src);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return null;
}

export function VideoBlock({ block, readOnly }: { block: Block; readOnly?: boolean }) {
  const src = block.format.display_source;
  if (!src) return <MediaPlaceholder block={block} kind="video" readOnly={readOnly} />;
  const embed = embedUrl(src);
  return (
    <div className="b-video">
      {embed ? (
        <iframe src={embed} title="Vídeo" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <video src={src} controls />
      )}
    </div>
  );
}

export function PageLinkBlock({ block }: { block: Block }) {
  useStoreVersion();
  const title = A.pageTitle(block);
  const icon = A.pageIcon(block);
  return (
    <div className="b-pagelink" onClick={() => navigate(block.id)} role="link" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && navigate(block.id)}>
      <span className="pl-icon">{icon || (block.type === "collection_view_page" ? <Icon.table /> : <Icon.page />)}</span>
      <span className={`pl-title${title ? "" : " muted"}`}>{title || "Sin título"}</span>
    </div>
  );
}

export function AliasBlock({ block }: { block: Block }) {
  const target = useRecord("block", block.format.alias_pointer);
  useStoreVersion();
  if (!target) return <div className="b-pagelink muted"><Icon.arrowUpRight className="ico" size={12} /> Página eliminada</div>;
  const go = () => (A.isRow(target) ? peekAtom.set(target.id) : navigate(target.id));
  return (
    <div className={`b-pagelink${target.alive ? "" : " dead"}`} onClick={go} role="link" tabIndex={0}>
      <span className="pl-icon">{A.pageIcon(target) || <Icon.page />}</span>
      <span className="pl-arrow"><Icon.arrowUpRight className="ico" size={12} /></span>
      <span className="pl-title">{A.pageTitle(target) || "Sin título"}</span>
      {!target.alive && <span className="muted sm"> (en la papelera)</span>}
    </div>
  );
}

export function TocBlock({ pageId, block }: { pageId: ID; block: Block }) {
  useStoreVersion();
  const headings = A.visibleBlocks(pageId).filter((b) => b.type === "header" || b.type === "sub_header" || b.type === "sub_sub_header");
  const color = block.format.block_color;
  return (
    <div className={`b-toc${color ? ` c-${color}` : ""}`}>
      {headings.length === 0 && <div className="muted">Añade encabezados para crear una tabla de contenidos.</div>}
      {headings.map((h) => (
        <a
          key={h.id}
          className={`toc-item lvl-${h.type}`}
          onClick={(e) => {
            e.preventDefault();
            document.querySelector(`[data-block-id="${h.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
          href={`#/p/${pageId}#${h.id}`}
        >
          {plain(h.properties.title) || "Sin título"}
        </a>
      ))}
    </div>
  );
}

export function CalloutIcon({ block, readOnly }: { block: Block; readOnly?: boolean }) {
  const [open, setOpen] = useState<DOMRect | null>(null);
  return (
    <>
      <button className="callout-icon" contentEditable={false} disabled={readOnly} onClick={(e) => setOpen(e.currentTarget.getBoundingClientRect())} tabIndex={-1}>
        {block.format.callout_icon ?? <Icon.idea size={18} />}
      </button>
      {open && <EmojiPicker anchor={open} onPick={(e) => A.setFormat(block.id, { callout_icon: e })} onClose={() => setOpen(null)} />}
    </>
  );
}
