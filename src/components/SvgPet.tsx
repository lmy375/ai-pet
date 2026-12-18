/**
 * The SVG pet's art. Bundled animations ship in `public/pet-svg/*.svg`
 * (idle / wave / happy / thinking / love / sleep): each self-contained SVG
 * embeds the 3D raster character plus CSS animation and vector accents
 * (thought bubble, sparkles, floating hearts, Zzz), so it stays as crisp as the
 * image pet while playing through an `<img>`. A user folder (`pet_svg_dir`) can
 * hold any number of `.svg` files — each file name (stem, case-insensitive) is
 * an "action" the model may trigger with a `<system-pet-action>` tag.
 *
 * Rendering picks, in order: the tag-triggered action (only if its file exists)
 * → `idle`. A missing frame falls through, so an unknown action is ignored
 * rather than blanking the pet. A triggered action may carry a `bubble` (a short
 * word or emoji) shown above the character.
 */

import { useEffect, useState } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import type { PetActionPayload } from "../utils/petAction";
import { PetBubble } from "./PetBubble";

/** Actions with shipped art under `public/pet-svg/`. */
const BUILTIN: readonly string[] = ["idle", "wave", "happy", "thinking", "love", "sleep"];

/** Directory scan result: action name (lowercased stem) → absolute file path. */
type SvgFrames = Record<string, string>;

/** List the .svg files in `dir` keyed by lowercased stem. `ready` is false until
 *  the scan settles, so callers can tell "scanning" from "nothing". */
function useSvgFrames(dir: string): { frames: SvgFrames; ready: boolean } {
  const [frames, setFrames] = useState<SvgFrames>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setFrames({});
    setReady(false);
    if (!dir.trim()) return;
    let cancelled = false;
    invoke<{ path: string; kind: string }[]>("list_gallery_media", { dir })
      .then((items) => {
        if (cancelled) return;
        const map: SvgFrames = {};
        for (const item of items) {
          if (item.kind !== "svg") continue;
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

export function SvgPet({
  action = null,
  dir = "",
}: {
  /** Tag-triggered action + optional bubble; shown only while its file exists. */
  action?: PetActionPayload | null;
  dir?: string;
}) {
  const { frames, ready } = useSvgFrames(dir);
  const configured = !!dir.trim();

  if (configured && !ready) return null;

  // Resolve a name to a displayable path, or null when unavailable.
  const fileFor = (name: string): string | null =>
    configured ? (frames[name] ?? null) : BUILTIN.includes(name) ? `/pet-svg/${name}.svg` : null;

  // A trigger only takes over when its file exists; otherwise fall through to
  // idle — so unknown actions are ignored, not blank.
  const wanted = action?.action ?? null;
  const activeName = wanted && fileFor(wanted) ? wanted : fileFor("idle") ? "idle" : null;
  if (!activeName) return null;
  const resolved = fileFor(activeName)!;
  const src = configured ? convertFileSrc(resolved) : resolved;

  // The bubble belongs to the triggered action, not to the idle fallback.
  const bubble = wanted && activeName === wanted ? action?.bubble : undefined;

  return (
    <div className="relative w-full">
      <img
        src={src}
        alt="pet"
        draggable={false}
        data-action={activeName}
        className="block h-auto w-full select-none [-webkit-user-drag:none]"
      />
      <PetBubble text={bubble} />
    </div>
  );
}