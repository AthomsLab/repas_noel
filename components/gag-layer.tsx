import type { GagKind } from "@/lib/gags";

export type { GagKind };

export type Gag = {
  id: number;
  kind: GagKind;
  message: string;
};

export function GagLayer({ gag }: { gag: Gag | null }) {
  return (
    <>
      <div className="toast" role="status" aria-live="polite">
        {gag?.message ?? ""}
      </div>
      {gag ? (
        <div key={gag.id} className={`gag gag-${gag.kind}`} aria-hidden="true">
          {gag.kind === "santa" ? (
            <div className="actor santa-actor">
              <span className="emoji-xl">🎅</span>
              <span className="butt">🍑</span>
            </div>
          ) : null}
          {gag.kind === "elf" ? (
            <div className="chase-track">
              <span className="slip">🩲</span>
              <span className="elf">🧝</span>
            </div>
          ) : null}
          {gag.kind === "burp" ? (
            <div className="actor">
              <span className="emoji-xl">🦌</span>
              <span className="cloud">BRROOOT</span>
            </div>
          ) : null}
          {gag.kind === "sprout" ? (
            <div className="actor sprout-actor">
              <span className="emoji-xl">🥦</span>
              <span className="cloud">beurk</span>
            </div>
          ) : null}
          {gag.kind === "pop" ? (
            <div className="actor">
              <span className="emoji-xl">🎁</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
