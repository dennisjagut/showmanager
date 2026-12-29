import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";

export function PlayButton({ playing, onClick }: { playing: boolean; onClick: () => void }) {
  const t = useTranslations("songPlayer");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(playing ? "pause" : "play")}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700"
    >
      <Icon name={playing ? "pause" : "play"} className={playing ? "h-6 w-6" : "ml-0.5 h-6 w-6 fill-current"} />
    </button>
  );
}
