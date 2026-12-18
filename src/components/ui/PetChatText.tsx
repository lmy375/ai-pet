import { useI18n } from "../../i18n";
import { Markdown } from "./Markdown";
import { SparkleIcon } from "../Icons";
import { splitPetActions } from "../../utils/petAction";

/** Renders assistant text, replacing any `<system-pet-action>` tags with a
 *  small inline "the pet did X" marker so the raw tag never shows. */
export function PetChatText({ text }: { text: string }) {
  const segments = splitPetActions(text);
  return (
    <>
      {segments.map((seg, i) =>
        seg.kind === "action" ? (
          <PetActionChip key={i} action={seg.payload.action} />
        ) : seg.text.trim() ? (
          <Markdown key={i} text={seg.text} />
        ) : null,
      )}
    </>
  );
}

/** A compact chip standing in for one pet-action tag. */
function PetActionChip({ action }: { action: string }) {
  const { t } = useI18n();
  return (
    <div className="my-1">
      <span className="inline-flex items-center gap-1 rounded-full bg-surface-soft px-2 py-0.5 align-middle text-meta text-ink-soft">
        <SparkleIcon className="h-3 w-3 shrink-0" />
        {t("chat.petAction", { action })}
      </span>
    </div>
  );
}