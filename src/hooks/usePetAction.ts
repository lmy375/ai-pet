import { useEffect, useRef, useState } from "react";
import { parsePetAction, type PetActionPayload } from "../utils/petAction";

const TAG_RE = /<system-pet-action>\s*(\{[\s\S]*?\})\s*<\/system-pet-action>/g;
/** How long a triggered action stays on the pet before reverting to normal. */
const DISPLAY_MS = 5000;

/**
 * Watch the streaming assistant text and return the action to display right
 * now (or null). Each newly completed tag shows its payload for 5s; a newer tag
 * within that window replaces it. Tags with invalid JSON or no usable `action`
 * are ignored. Scans only the text added since the last pass (and rescans from
 * zero when a new turn resets the stream), so a tag fires exactly once.
 */
export function usePetAction(text: string): PetActionPayload | null {
  const [action, setAction] = useState<PetActionPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevRef = useRef("");
  const cursorRef = useRef(0);

  useEffect(() => {
    // A shrinking/rewritten stream (new turn) starts over; an append continues.
    if (!text.startsWith(prevRef.current)) cursorRef.current = 0;
    const from = cursorRef.current;

    let latest: PetActionPayload | null = null;
    let consumed = from;
    const re = new RegExp(TAG_RE.source, "g");
    let match: RegExpExecArray | null;
    while ((match = re.exec(text))) {
      if (match.index < from) continue;
      const parsed = parsePetAction(match[1]);
      if (parsed) latest = parsed;
      consumed = match.index + match[0].length;
    }
    cursorRef.current = consumed;
    prevRef.current = text;

    if (latest) {
      setAction(latest);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setAction(null), DISPLAY_MS);
    }
  }, [text]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return action;
}