/**
 * The pet's action art. Any `<img>`-renderable art works: the bundled 3D
 * expressions ship in `public/pet/*.svg` (idle / thinking / happy / wave /
 * love / sleep), and a user folder (`pet_image_dir`) may hold any number of
 * raster images or self-animating `.svg` files — each file name (stem,
 * case-insensitive) is an "action" the model may trigger with a
 * `<system-pet-action>` tag.
 *
 * Rendering picks, in order: the tag-triggered action (only if its file exists)
 * → `idle`. A missing frame never flashes raw: it falls through, so an unknown
 * action is simply ignored. A triggered action may carry a `bubble` shown above
 * the character.
 */

import { useEffect, useState } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import type { PetActionPayload } from "../utils/petAction";
import { PetBubble } from "./PetBubble";

/** Expressions with shipped art under `public/pet/`. */
const BUILTIN: readonly string[] = ["idle", "thinking", "happy", "wave", "love", "sleep"];

/** One frame in the action map: an absolute path (custom folder) or a bundled
 *  web path, plus whether it is an SVG so raster-only CSS motion is skipped. */
interface PetFrame {
  path: string;
  isSvg: boolean;
}

/** List the image / SVG files in `dir` keyed by lowercased stem. `ready` is
 *  false until the scan settles, so callers can tell "scanning" from "nothing". */
function usePetFrames(dir: string): { frames: Record<string, PetFrame>; ready: boolean } {
  const [frames, setFrames] = useState<Record<string, PetFrame>>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setFrames({});
    setReady(false);
    if (!dir.trim()) return;
    let cancelled = false;
    invoke<{ path: string; kind: string }[]>("list_gallery_media", { dir })
      .then((items) => {
        if (cancelled) return;
        const map: Record<string, PetFrame> = {};
        for (const item of items) {
          if (item.kind !== "image" && item.kind !== "svg") continue;
          const stem = item.path
            .split(/[\\/]/)
            .pop()!
            .replace(/\.[^.]+$/, "")
            .toLowerCase();
          map[stem] = { path: item.path, isSvg: item.kind === "svg" };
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

export function PetAvatar({
  action = null,
  dir = "",
}: {
  /** Tag-triggered action + optional bubble; shown only while its file exists. */
  action?: PetActionPayload | null;
  dir?: string;
}) {
  const { frames, ready } = usePetFrames(dir);
  const configured = !!dir.trim();

  if (configured && !ready) return null;

  // Resolve a name to a frame, or null when unavailable.
  const frameFor = (name: string): PetFrame | null =>
    configured
      ? (frames[name] ?? null)
      : BUILTIN.includes(name)
        ? { path: `/pet/${name}.svg`, isSvg: true }
        : null;

  // A trigger only takes over when its frame exists; otherwise fall through to
  // idle — so unknown actions are ignored, not blank.
  const wanted = action?.action ?? null;
  const activeName = wanted && frameFor(wanted) ? wanted : frameFor("idle") ? "idle" : null;
  if (!activeName) return null;
  const frame = frameFor(activeName)!;
  const src = configured ? convertFileSrc(frame.path) : frame.path;

  // The bubble belongs to the triggered action, not to the idle fallback.
  const bubble = wanted && activeName === wanted ? action?.bubble : undefined;

  return (
    <div className="relative w-full">
      <img
        src={src}
        alt="pet"
        draggable={false}
        data-action={activeName}
        className={`block h-auto w-full select-none [-webkit-user-drag:none] ${
          frame.isSvg ? "" : "builtin-pet"
        }`}
      />
      <PetBubble text={bubble} />
    </div>
  );
}