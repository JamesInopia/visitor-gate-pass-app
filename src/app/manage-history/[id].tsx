import { useLocalSearchParams } from "expo-router";

import { HistoryDetail } from "@/components/history-detail";

export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HistoryDetail id={id} route="manage-history" />;
}
