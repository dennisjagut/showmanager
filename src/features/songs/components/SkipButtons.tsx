import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";

// Seconds
const STEPS = [-15, -5, 5, 15];

// Go back or forward a little. On the phone they have a row of their own, with buttons that are easy to hit
export function SkipButtons({ onSkip }: { onSkip: (seconds: number) => void }) {
  const t = useTranslations("songPlayer");
  return (
    <div role="group" aria-label={t("skip")} className="grid w-full grid-cols-4 gap-2 sm:w-auto">
      {STEPS.map((step) => (
        <button
          key={step}
          type="button"
          onClick={() => onSkip(step)}
          aria-label={t(step < 0 ? "back" : "forward", { seconds: Math.abs(step) })}
          className="btn-secondary min-h-11 gap-1 px-2.5 py-1.5 tabular-nums"
        >
          {step < 0 && <Icon name="rewind" className="h-4 w-4" />}
          {/* Without the space the font leaves below the digits, so they are level with the arrows */}
          <span className="[text-box:trim-both_cap_alphabetic]">{Math.abs(step)}</span>
          {step > 0 && <Icon name="forward" className="h-4 w-4" />}
        </button>
      ))}
    </div>
  );
}
