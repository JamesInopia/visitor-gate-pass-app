import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AppButton } from "@/components/app-button";
import { Field } from "@/components/gatepass-details";
import { counterpartOf, type HistoryRoute } from "@/components/history-list";
import { StatusBadge } from "@/components/status-badge";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { problemFor, type Status } from "@/data/problem";
import { fetchHistory, type HistoryItem } from "@/data/history";
import { useTheme } from "@/hooks/use-theme";
import { formatDateTime } from "@/lib/gatepass-time";
import {
  formatMinutes,
  formatVisitDate,
  isAllDay,
  minutesOfDay,
} from "@/lib/visit-date";

function windowText(item: HistoryItem) {
  if (!item.startsAt || !item.expiresAt) return null;
  const day = item.visitDate ? formatVisitDate(item.visitDate) : null;
  const time = isAllDay(item.startsAt, item.expiresAt)
    ? "All day"
    : `${formatMinutes(minutesOfDay(new Date(item.startsAt)))} – ${formatMinutes(
        minutesOfDay(new Date(item.expiresAt)),
      )}`;
  return day ? `${day} · ${time}` : time;
}

export function HistoryDetail({
  id,
  route,
}: {
  id: string;
  route: HistoryRoute;
}) {
  const router = useRouter();
  const theme = useTheme();
  const [status, setStatus] = useState<Status>("loading");
  const [item, setItem] = useState<HistoryItem | null>(null);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    fetchHistory()
      .then((rows) => {
        if (!live) return;
        const found = rows.find((r) => r.id === id) ?? null;
        setItem(found);
        if (found) setStatus("content");
        else {
          setProblem("That gatepass is not in your history any more.");
          setStatus("error");
        }
      })
      .catch((e) => {
        if (!live) return;
        setProblem(problemFor(e));
        setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(`/${route}` as never);

  const back = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to history"
      hitSlop={12}
      onPress={goBack}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={22} color={theme.text} />
      <ThemedText>Back</ThemedText>
    </Pressable>
  );

  if (status === "loading")
    return (
      <ThemedView style={styles.screen}>
        {back}
        <View style={styles.middle}>
          <ActivityIndicator size="large" />
        </View>
      </ThemedView>
    );

  if (status === "error" || !item)
    return (
      <ThemedView style={styles.screen}>
        {back}
        <View style={styles.middle}>
          <ThemedText>{problem}</ThemedText>
          <AppButton
            title="Try again"
            variant="outline"
            onPress={() => {
              setStatus("loading");
              setAttempt((n) => n + 1);
            }}
          />
        </View>
      </ThemedView>
    );

  const window = windowText(item);
  const isTenant = route === "manage-history";

  return (
    <ThemedView style={styles.screen}>
      {back}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ThemedText type="subtitle" style={styles.name}>
            {counterpartOf(item, route)}
          </ThemedText>
          <StatusBadge phase="expired" label="Expired" />
        </View>
        <ThemedText themeColor="textSecondary">
          This gatepass has expired
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.card}>
          {item.visitDate ? (
            <Field
              label="Date of visit"
              value={formatVisitDate(item.visitDate)}
            />
          ) : null}
          {item.purpose ? (
            <Field label="Purpose of visit" value={item.purpose} />
          ) : null}
          {isTenant && item.visitorContact ? (
            <Field label="Contact" value={item.visitorContact} />
          ) : null}
          {item.unitNo ? <Field label="Unit / Room" value={item.unitNo} /> : null}
          {item.requestedAt ? (
            <Field label="Requested" value={formatDateTime(item.requestedAt)} />
          ) : null}
          {item.respondedAt ? (
            <Field
              label={isTenant ? "Accepted" : "Approved"}
              value={formatDateTime(item.respondedAt)}
            />
          ) : null}
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Gatepass</ThemedText>
          {window ? <Field label="Valid on" value={window} /> : null}
          <Field
            label="First entry"
            value={
              item.firstEntry ? formatDateTime(item.firstEntry) : "No entry recorded"
            }
          />
          <Field
            label="Last exit"
            value={
              item.lastExit ? formatDateTime(item.lastExit) : "No exit recorded"
            }
          />
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  middle: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.three,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  content: { padding: Spacing.three, gap: Spacing.three },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  name: { flex: 1, fontSize: 28, lineHeight: 36 },
  card: { borderRadius: 12, padding: Spacing.three, gap: Spacing.three },
});
