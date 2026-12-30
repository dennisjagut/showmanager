import { useTranslations } from "next-intl";
import { TextField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { ResetForm } from "@/components/ui/ResetForm";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { addScheduleItem } from "@/features/shows/actions";

// New schedule item in one line: time and name, Enter saves it.
// Then the form is cleared and the time field (the first field) gets the focus again for the next one.
export function ScheduleInput({ showId }: { showId: number }) {
  const t = useTranslations("show");
  const tc = useTranslations("common");
  return (
    <ResetForm action={addScheduleItem} className="grid grid-cols-[auto_1fr_auto] items-end gap-2">
      <input type="hidden" name="showId" value={showId} />
      <TextField
        label={t("time")}
        type="time"
        name="time"
        required
        // A tap opens the picker anyway, so on the phone the name gets the space of the clock icon
        inputClassName="w-28 pointer-coarse:w-20 pointer-coarse:[&::-webkit-calendar-picker-indicator]:hidden"
      />
      <TextField
        label={t("item")}
        name="item"
        required
        autoComplete="off"
        enterKeyHint="done"
        placeholder={t("itemPlaceholder")}
        className="min-w-0"
      />
      <SubmitButton aria-label={tc("add")} title={tc("add")} className="btn-primary px-2.5 pointer-coarse:py-2.5">
        <Icon name="plus" />
      </SubmitButton>
    </ResetForm>
  );
}
