/** Parsing helpers for the `<system-pet-action>{json}</system-pet-action>` tag
 *  the model emits to trigger a custom pet action/expression. */

/** A triggered pet action: the action name plus an optional speech bubble. */
export interface PetActionPayload {
  /** Action / expression name, lowercased (matches a frame file stem). */
  action: string;
  /** Optional short word or emoji shown in a bubble above the pet. */
  bubble?: string;
}

/** One piece of assistant text after splitting out pet-action tags. */
export type PetActionSegment =
  | { kind: "text"; text: string }
  | { kind: "action"; payload: PetActionPayload };

const OPEN_TAG = "<system-pet-action>";
const CLOSE_TAG = "</system-pet-action>";
const TAG_RE = /<system-pet-action>\s*(\{[\s\S]*?\})\s*<\/system-pet-action>/g;

/** Parse a tag's JSON payload into an action plus optional bubble text, or null
 *  if the JSON is invalid or carries no usable `action` string. */
export function parsePetAction(json: string): PetActionPayload | null {
  try {
    const value: unknown = JSON.parse(json);
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    const action = typeof record.action === "string" ? record.action.trim().toLowerCase() : "";
    if (!action) return null;
    const bubble = typeof record.bubble === "string" ? record.bubble.trim() : "";
    return bubble ? { action, bubble } : { action };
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
    const payload = parsePetAction(match[1]);
    if (payload) segments.push({ kind: "action", payload });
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