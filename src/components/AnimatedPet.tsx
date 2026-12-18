/**
 * The image pet's art. Bundled raster art ships in `public/pet/*.png` (idle /
 * thinking / happy / wave / love / sleep). A user folder (`pet_image_dir`) can
 * hold any number of images — each file name (stem, case-insensitive, any image
 * extension) is an "action" the model may trigger with a `<system-pet-action>`
 * tag, alongside the automatic idle / thinking / happy states.
 *
 * Rendering picks, in order: the tag-triggered action (only if its image exists)
 * → the base chat-state expression → `idle`. A missing frame never flashes raw:
 * it falls through to the next choice, so an unknown action is simply ignored.
 * A triggered action may carry a `bubble` shown above the character.
 */

import { useEffect, useState } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import type { PetActionPayload } from "../utils/petAction";
import { PetBubble } from "./PetBubble";

/** Expressions with shipped art under `public/pet/`. */
const BUILTIN: readonly string[] = ["idle", "thinking", "happy", "wave", "love", "sleep"];

/** Directory scan result: action name (lowercased stem) → absolute file path. */
type PetFrames = Record<string, string>;

/** List the image files in `dir` keyed by lowercased stem. `ready` is false
 *  until the scan settles, so callers can tell "scanning" from "nothing". */
function usePetFrames(dir: string): { frames: PetFrames; ready: boolean } {
  const [frames, setFrames] = useState<PetFrames>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setFrames({});
    setReady(false);
    if (!dir.trim()) return;
    let cancelled = false;
    invoke<{ path: string; kind: string }[]>("list_gallery_media", { dir })
      .then((items) => {
        if (cancelled) return;
        const map: PetFrames = {};
        for (const item of items) {
          if (item.kind !== "image") continue;
          const stem = item.path
            .split(/[\\/]/)
            .pop()!
            .replace(/\.[^.]+$/, "")
            .toLowerCase();
          map[stem] = item.path;
        }
        setFrames(map);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [dir]);
  return { frames, ready };
}

export function AnimatedPet({
  base = "idle",
  action = null,
  dir = "",
}: {
  /** Resting expression when no action is active. Defaults to "idle". */
  base?: string;
  /** Tag-triggered action + optional bubble; shown only while its image exists. */
  action?: PetActionPayload | null;
  dir?: string;
}) {
  const { frames, ready } = usePetFrames(dir);
  const configured = !!dir.trim();

  if (configured && !ready) return null;

  // Resolve a name to a displayable path, or null when unavailable.
  const fileFor = (name: string): string | null =>
    configured ? (frames[name] ?? null) : BUILTIN.includes(name) ? `/pet/${name}.png` : null;

  // A trigger only takes over when its frame exists; otherwise fall through to
  // the base expression, then idle — so unknown actions are ignored, not blank.
  const wanted = action?.action ?? null;
  const activeName =
    wanted && fileFor(wanted) ? wanted : fileFor(base) ? base : fileFor("idle") ? "idle" : null;
  if (!activeName) return null;
  const resolved = fileFor(activeName)!;
  const src = configured ? convertFileSrc(resolved) : resolved;

  // The bubble belongs to the triggered action, not to the resting expression.
  const bubble = wanted && activeName === wanted ? action?.bubble : undefined;

  return (
    <div className="relative w-full">
      <img
        src={src}
        alt="pet"
        draggable={false}
        data-action={activeName}
        className="builtin-pet block h-auto w-full select-none"
      />
      <PetBubble text={bubble} />
    </div>
  );
}
