import { useTranslations } from "next-intl";
import { TextField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { ResetForm } from "@/components/ui/ResetForm";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { addGuest } from "@/features/shows/actions";

// New guest in one line: name and how many people come along, Enter saves it. The API adds who is logged in.
export function GuestInput({ showId }: { showId: number }) {
  const t = useTranslations("show");
  const tc = useTranslations("common");
  return (
    <ResetForm action={addGuest} className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
      <input type="hidden" name="showId" value={showId} />
      <TextField label={tc("name")} name="name" required autoComplete="off" enterKeyHint="done" className="min-w-0" />
      <TextField
        label={t("plusOnes")}
        name="plusOnes"
        type="number"
        min={0}
        max={10}
        defaultValue={0}
        inputMode="numeric"
        inputClassName="w-20"
      />
      <SubmitButton aria-label={tc("add")} title={tc("add")} className="btn-primary px-2.5 pointer-coarse:py-2.5">
        <Icon name="plus" />
      </SubmitButton>
    </ResetForm>
  );
}
