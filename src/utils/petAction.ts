/** Parsing helpers for the `<system-pet-action>{json}</system-pet-action>` tag
 *  the model emits to trigger a custom pet action/expression. */

/** One piece of assistant text after splitting out pet-action tags. */
export type PetActionSegment =
  | { kind: "text"; text: string }
  | { kind: "action"; action: string };

const OPEN_TAG = "<system-pet-action>";
const CLOSE_TAG = "</system-pet-action>";
const TAG_RE = /<system-pet-action>\s*(\{[\s\S]*?\})\s*<\/system-pet-action>/g;

/** Parse a tag's JSON payload into a normalized action name, or null if the
 *  JSON is invalid or carries no usable `action` string. */
export function parsePetAction(json: string): string | null {
  try {
    const value: unknown = JSON.parse(json);
    if (value && typeof value === "object" && "action" in value) {
      const action = (value as { action?: unknown }).action;
      if (typeof action === "string" && action.trim()) return action.trim().toLowerCase();
    }
    return null;
  } catch {
    return null;
  }
}

/** Index where an unterminated opening tag begins in `tail`, or -1. Covers a
 *  fully-typed-but-unclosed tag and a half-typed prefix at the very end, so a
 *  streaming tag never flashes as raw text. */
function partialTagStart(tail: string): number {
  const full = tail.indexOf(OPEN_TAG);
  if (full >= 0) return full;
  for (let len = OPEN_TAG.length - 1; len >= 1; len--) {
    if (tail.endsWith(OPEN_TAG.slice(0, len))) return tail.length - len;
  }
  return -1;
}

/** Split assistant text into plain-text and action segments. Invalid JSON is
 *  dropped; an unterminated trailing tag is cut off (still-streaming case). */
export function splitPetActions(text: string): PetActionSegment[] {
  const segments: PetActionSegment[] = [];
  let last = 0;
  TAG_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TAG_RE.exec(text))) {
    if (match.index > last) segments.push({ kind: "text", text: text.slice(last, match.index) });
    const action = parsePetAction(match[1]);
    if (action) segments.push({ kind: "action", action });
    last = match.index + match[0].length;
  }
  let tail = text.slice(last);
  const cut = partialTagStart(tail);
  if (cut >= 0) tail = tail.slice(0, cut);
  if (tail) segments.push({ kind: "text", text: tail });
  return segments;
}

/** Text with every pet-action tag removed — for copy / previews. */
export function stripPetActions(text: string): string {
  return splitPetActions(text)
    .filter((s): s is { kind: "text"; text: string } => s.kind === "text")
    .map((s) => s.text)
    .join("")
    .trim();
}

export { CLOSE_TAG };