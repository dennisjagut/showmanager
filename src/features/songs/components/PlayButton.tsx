import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Spinner";

export function PlayButton({
  playing,
  loading,
  onClick,
}: {
  playing: boolean;
  // The file is not there yet
  loading: boolean;
  onClick: () => void;
}) {
  const t = useTranslations("songPlayer");
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      aria-label={t(loading ? "loading" : playing ? "pause" : "play")}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
    >
      {loading ? (
        <Spinner className="h-5 w-5" />
      ) : (
        <Icon name={playing ? "pause" : "play"} className={playing ? "h-6 w-6" : "ml-0.5 h-6 w-6 fill-current"} />
      )}
    </button>
  );
}
