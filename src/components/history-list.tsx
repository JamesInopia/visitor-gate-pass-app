import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AppButton } from "@/components/app-button";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { fetchHistory, type HistoryItem } from "@/data/history";
import { useFocusList } from "@/hooks/use-focus-list";
import { useTheme } from "@/hooks/use-theme";
import { formatVisitDate } from "@/lib/visit-date";

export type HistoryRoute = "visit-history" | "manage-history";

// Visitors see who they visited; tenants see who visited them.
export const counterpartOf = (item: HistoryItem, route: HistoryRoute) =>
  route === "visit-history" ? item.hostName : item.visitorName;

function Row({ item, route }: { item: HistoryItem; route: HistoryRoute }) {
  const theme = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/${route}/${item.id}` as never)}
      style={({ pressed }) => [
        styles.row,
        styles.card,
        {
          backgroundColor: pressed ? theme.backgroundSelected : theme.background,
        },
      ]}
    >
      <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
        {counterpartOf(item, route)}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {item.visitDate ? formatVisitDate(item.visitDate) : "—"}
      </ThemedText>
    </Pressable>
  );
}

export function HistoryList({ route }: { route: HistoryRoute }) {
  const theme = useTheme();
  const history = useFocusList(fetchHistory);

  if (history.status === "loading")
    return (
      <ThemedView style={styles.middle}>
        <ActivityIndicator size="large" />
        <ThemedText themeColor="textSecondary">Loading history</ThemedText>
      </ThemedView>
    );

  if (history.status === "error")
    return (
      <ThemedView style={styles.middle}>
        <ThemedText>{history.problem}</ThemedText>
        <AppButton title="Try again" variant="outline" onPress={history.retry} />
      </ThemedView>
    );

  if (history.items.length === 0)
    return (
      <ThemedView style={styles.middle}>
        <ThemedText type="subtitle" style={styles.emptyTitle}>
          There is no history yet
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: "center" }}>
          Gatepasses show up here once they expire.
        </ThemedText>
      </ThemedView>
    );

  const sentTo =
    route === "visit-history" ? "Request sent to:" : "Request sent from:";

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.list}>
        <View
          style={[
            styles.row,
            styles.headerRow,
            { borderColor: theme.backgroundSelected },
          ]}
        >
          <ThemedText type="smallBold" style={{ flex: 1 }}>
            {sentTo}
          </ThemedText>
          <ThemedText type="smallBold">Date:</ThemedText>
        </View>
        {history.items.map((item) => (
          <Row key={item.id} item={item} route={route} />
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  middle: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.three,
    padding: Spacing.four,
  },
  emptyTitle: { fontSize: 24, lineHeight: 32, textAlign: "center" },
  list: { padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  headerRow: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  card: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
