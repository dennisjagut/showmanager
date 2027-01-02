import { Bar, DetailSkeleton } from "@/components/ui/Skeleton";

// With the date tile before the heading
export default function Loading() {
  return <DetailSkeleton lead={<Bar className="h-20 w-20" />} columns="lg:grid-cols-2" heights={["h-80", "h-64"]} />;
}
