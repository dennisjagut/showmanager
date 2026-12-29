import { Page } from "@/components/ui/Page";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <Page width="medium">
      <PageSkeleton rows={6} height="h-16" />
    </Page>
  );
}
