/**
 * A short speech bubble shown near the pet (image / svg kinds). Renders
 * nothing when there's no text. The caller supplies the positioned container
 * (`relative`); the bubble sits at the pet's upper-right, close to the head so
 * it reads like the character is talking.
 */
export function PetBubble({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="pointer-events-none absolute right-1 top-[14%] z-10">
      <div className="animate-pet-bubble relative max-w-[150px] break-words rounded-[14px] bg-surface px-2.5 py-1.5 text-center text-note font-medium leading-snug text-ink shadow-card ring-1 ring-line">
        {text}
        {/* Tail pointing down-left toward the pet's head (bubble sits above-right). */}
        <span className="absolute -bottom-2 left-4 block h-2 w-3">
          <svg viewBox="0 0 12 8" className="h-full w-full" aria-hidden="true">
            <path d="M0 0 H12 L3 8 Z" fill="var(--color-surface)" stroke="var(--color-line)" strokeWidth="1" />
          </svg>
        </span>
      </div>
    </div>
  );
}