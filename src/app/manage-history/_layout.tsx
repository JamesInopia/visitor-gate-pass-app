import { Stack } from "expo-router";

import { RoleGuard } from "@/components/role-guard";

export default function HistoryLayout() {
  return (
    <RoleGuard route="manage-history">
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
