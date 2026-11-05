import { useMemo, useState } from "react";
import { ALL_EMOJIS, EMOJI_GROUPS, randomEmoji } from "./emoji-data";
import { Popover, type Anchor } from "./Popover";

export function EmojiPicker({ anchor, onPick, onRemove, onClose }: { anchor: Anchor; onPick: (e: string) => void; onRemove?: () => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? ALL_EMOJIS.filter(([e, k]) => k.includes(s) || e === s) : null;
  }, [q]);
  const pick = (e: string) => {
    onPick(e);
    onClose();
  };
  return (
    <Popover anchor={anchor} onClose={onClose} width={360}>
      <div className="emoji-picker">
        <div className="emoji-top">
          <input autoFocus placeholder="Buscar emoji…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && results?.[0] && pick(results[0][0])} />
          <button className="btn" onClick={() => pick(randomEmoji())} title="Aleatorio">🎲</button>
          {onRemove && (
            <button className="btn" onClick={() => { onRemove(); onClose(); }}>Quitar</button>
          )}
        </div>
        <div className="emoji-scroll">
          {results ? (
            <div className="emoji-grid">
              {results.map(([e, k]) => (
                <button key={e} title={k} onClick={() => pick(e)}>{e}</button>
              ))}
              {results.length === 0 && <div className="muted pad">Sin resultados</div>}
            </div>
          ) : (
            EMOJI_GROUPS.map((g) => (
              <div key={g.name}>
                <div className="emoji-group">{g.name}</div>
                <div className="emoji-grid">
                  {g.items.map(([e, k]) => (
                    <button key={e} title={k} onClick={() => pick(e)}>{e}</button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Popover>
  );
}
