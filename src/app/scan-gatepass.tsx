import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { AppButton } from "@/components/app-button";
import { RoleGuard } from "@/components/role-guard";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Brand, Spacing } from "@/constants/theme";
import { problemFor } from "@/data/problem";
import {
  previewScan,
  scanGatepass,
  type ScanPreview,
  type ScanResult,
} from "@/data/scan";
import { useTheme } from "@/hooks/use-theme";
import { apiUrl, authHeader } from "@/lib/api";
import { formatDateTime } from "@/lib/gatepass-time";

const GREEN = "#2e9e5b";
const RED = "#d64545";

type Phase =
  | { kind: "scanning" }
  | { kind: "checking" }
  | {
      kind: "review";
      code: string;
      preview: Extract<ScanPreview, { ok: true }>;
    }
  | { kind: "result"; result: ScanResult }
  | { kind: "failed"; message: string };

function headline(r: ScanResult) {
  if (r.ok) return r.action === "enter" ? "Entry recorded" : "Exit recorded";
  switch (r.reason) {
    case "expired":
      return "Gatepass expired";
    case "not_yet":
      return "Not valid yet";
    case "revoked":
      return "Gatepass revoked";
    default:
      return "Invalid QR code";
  }
}

function explanation(r: ScanResult) {
  if (r.ok) return formatDateTime(r.at ?? new Date());
  switch (r.reason) {
    case "expired":
      return r.expiresAt ? `Expired ${formatDateTime(r.expiresAt)}` : "Expired";
    case "not_yet":
      return r.startsAt
        ? `Valid from ${formatDateTime(r.startsAt)}`
        : "It is not the visitor's scheduled time yet";
    case "revoked":
      return "This gatepass was cancelled by the building.";
    default:
      return "This code does not match any gatepass.";
  }
}

function ResultView({
  result,
  onNext,
}: {
  result: ScanResult;
  onNext: () => void;
}) {
  // Entry: green. Exit and denied: red.
  const color = result.ok && result.action === "enter" ? GREEN : RED;
  const icon = result.ok
    ? result.action === "enter"
      ? "log-in"
      : "log-out"
    : "close-circle";

  return (
    <ScrollView contentContainerStyle={styles.resultWrap}>
      <View style={[styles.banner, { backgroundColor: color }]}>
        <Ionicons name={icon} size={64} color="#ffffff" />
        <ThemedText type="subtitle" style={styles.bannerTitle}>
          {result.ok ? headline(result) : "Access denied"}
        </ThemedText>
        {result.ok ? null : (
          <ThemedText style={styles.bannerText}>{headline(result)}</ThemedText>
        )}
      </View>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText themeColor="textSecondary">
          {explanation(result)}
        </ThemedText>
        {result.visitorName ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary">
              Visitor
            </ThemedText>
            <ThemedText
              type="smallBold"
              style={{ fontSize: 20, lineHeight: 28 }}
            >
              {result.visitorName}
            </ThemedText>
          </View>
        ) : null}
        {result.hostName ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary">
              Visiting
            </ThemedText>
            <ThemedText>
              {result.hostName}
              {result.unitNo ? ` · Unit ${result.unitNo}` : ""}
            </ThemedText>
          </View>
        ) : null}
        {result.purpose ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary">
              Purpose of visit
            </ThemedText>
            <ThemedText>{result.purpose}</ThemedText>
          </View>
        ) : null}
      </ThemedView>

      <AppButton title="Scan next" onPress={onNext} />
    </ScrollView>
  );
}

function ReviewView({
  preview,
  onAllow,
  onDeny,
}: {
  preview: Extract<ScanPreview, { ok: true }>;
  onAllow: () => void;
  onDeny: () => void;
}) {
  const theme = useTheme();
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    authHeader()
      .then(setHeaders)
      .catch(() => setHeaders({}));
  }, []);

  const url = preview.idImageUrl ? apiUrl(preview.idImageUrl) : null;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.resultWrap}>
        <ThemedText style={styles.reviewTitle}>Verify Visitor ID</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: "center" }}>
          First entry. Check that the ID matches the person at the gate.
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="small" themeColor="textSecondary">
            Submitted ID
          </ThemedText>
          <View style={styles.idFrame}>
            {url && headers && !imageFailed ? (
              <Image
                source={{ uri: url, headers }}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
                onError={() => setImageFailed(true)}
              />
            ) : url && !headers ? (
              <ActivityIndicator />
            ) : (
              <View style={styles.idEmpty}>
                <Ionicons name="id-card-outline" size={40} color="#888888" />
                <ThemedText type="small" themeColor="textSecondary">
                  {imageFailed
                    ? "Could not load the ID image"
                    : "No ID image on file"}
                </ThemedText>
              </View>
            )}
          </View>
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.card}>
          {preview.visitorName ? (
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Visitor
              </ThemedText>
              <ThemedText
                type="smallBold"
                style={{ fontSize: 20, lineHeight: 28 }}
              >
                {preview.visitorName}
              </ThemedText>
            </View>
          ) : null}
          {preview.hostName ? (
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Visiting
              </ThemedText>
              <ThemedText>
                {preview.hostName}
                {preview.unitNo ? ` · Unit ${preview.unitNo}` : ""}
              </ThemedText>
            </View>
          ) : null}
          {preview.purpose ? (
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Purpose of visit
              </ThemedText>
              <ThemedText>{preview.purpose}</ThemedText>
            </View>
          ) : null}
        </ThemedView>
      </ScrollView>

      <View
        style={[styles.actions, { borderTopColor: theme.backgroundSelected }]}
      >
        <AppButton
          variant="brand"
          icon="checkmark"
          title="Let them in"
          onPress={onAllow}
        />
        <AppButton variant="danger" title="Do not allow" onPress={onDeny} />
      </View>
    </View>
  );
}

function Scanner() {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ kind: "scanning" });
  const [focused, setFocused] = useState(true);
  const [manual, setManual] = useState("");
  const busy = useRef(false);

  // An entry log row was tapped: put its code in the box, ready to check.
  // `n` changes on every tap so tapping the same row again still works.
  const { code: sentCode, n: sentAt } = useLocalSearchParams<{
    code?: string;
    n?: string;
  }>();
  const phaseKind = phase.kind;
  useEffect(() => {
    if (!sentCode || phaseKind === "checking") return;
    busy.current = false;
    setManual(sentCode);
    setPhase({ kind: "scanning" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentCode, sentAt]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const record = useCallback((code: string, confirmed = false) => {
    setPhase({ kind: "checking" });
    scanGatepass(code, confirmed)
      .then((result) => setPhase({ kind: "result", result }))
      .catch((e) =>
        setPhase({
          kind: "failed",
          message: problemFor(e, "Scanner is not set up on the server."),
        }),
      );
  }, []);

  const check = useCallback(
    (raw: string) => {
      const code = raw.trim();
      if (!code || busy.current) return;
      busy.current = true;
      setPhase({ kind: "checking" });
      previewScan(code)
        .then((preview) => {
          if (!preview.ok) setPhase({ kind: "result", result: preview });
          // Exit or re-entry: no ID check, record straight away.
          else if (!preview.firstEntry) record(code);
          else setPhase({ kind: "review", code, preview });
        })
        .catch((e) =>
          setPhase({
            kind: "failed",
            message: problemFor(e, "Scanner is not set up on the server."),
          }),
        );
    },
    [record],
  );

  const next = () => {
    busy.current = false;
    setManual("");
    setPhase({ kind: "scanning" });
  };

  if (phase.kind === "checking")
    return (
      <ThemedView style={styles.middle}>
        <ActivityIndicator size="large" />
        <ThemedText themeColor="textSecondary">Checking gatepass</ThemedText>
      </ThemedView>
    );

  if (phase.kind === "failed")
    return (
      <ThemedView style={styles.middle}>
        <ThemedText>{phase.message}</ThemedText>
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={{ textAlign: "center" }}
        >
          Nothing was recorded. Scan the pass again.
        </ThemedText>
        <AppButton title="Scan again" onPress={next} />
      </ThemedView>
    );

  if (phase.kind === "review")
    return (
      <ReviewView
        preview={phase.preview}
        onAllow={() => record(phase.code, true)}
        onDeny={next}
      />
    );

  if (phase.kind === "result")
    return <ResultView result={phase.result} onNext={next} />;

  if (!permission)
    return (
      <ThemedView style={styles.middle}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );

  if (!permission.granted)
    return (
      <ThemedView style={styles.middle}>
        <ThemedText style={{ textAlign: "center" }}>
          Camera access is needed to scan gatepass QR codes.
        </ThemedText>
        <AppButton
          title={permission.canAskAgain ? "Allow camera" : "Open settings"}
          onPress={() =>
            permission.canAskAgain
              ? requestPermission()
              : Linking.openSettings()
          }
        />
      </ThemedView>
    );

  return (
    <View style={styles.scanScreen}>
      <ThemedText style={styles.scanTitle}>Gatepass Scanner</ThemedText>

      <View style={styles.scanCenter}>
        <View style={styles.viewfinder}>
          <View style={styles.cameraClip}>
            {focused && (
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={({ data }) => check(data)}
              />
            )}
          </View>
          <View pointerEvents="none" style={[styles.corner, styles.tl]} />
          <View pointerEvents="none" style={[styles.corner, styles.tr]} />
          <View pointerEvents="none" style={[styles.corner, styles.bl]} />
          <View pointerEvents="none" style={[styles.corner, styles.br]} />
        </View>
      </View>

      <View style={styles.manual}>
        <ThemedText type="small" style={{ color: "#444444" }}>
          Or type the code
        </ThemedText>
        <View style={styles.manualRow}>
          <TextInput
            value={manual}
            onChangeText={setManual}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="XXXX-XXXX"
            placeholderTextColor="#888888"
            style={[
              styles.input,
              { color: "#000000", backgroundColor: "#ffffff" },
            ]}
          />
          <AppButton
            variant="brand"
            title="Check"
            disabled={manual.trim() === ""}
            onPress={() => check(manual)}
          />
        </View>
      </View>
    </View>
  );
}

export default function ScanGatepassScreen() {
  return (
    <RoleGuard route="scan-gatepass">
      <Scanner />
    </RoleGuard>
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
  scanScreen: { flex: 1, backgroundColor: Brand.scanBg },
  scanTitle: {
    color: "#000000",
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "800",
    textAlign: "center",
    marginTop: Spacing.five,
  },
  scanCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  viewfinder: { width: "68%", maxWidth: 280, aspectRatio: 1 },
  cameraClip: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#ffffff",
    borderRadius: 28,
    overflow: "hidden",
  },
  corner: {
    position: "absolute",
    width: 44,
    height: 44,
    borderColor: Brand.bracket,
  },
  tl: {
    top: -4,
    left: -4,
    borderTopWidth: 6,
    borderLeftWidth: 6,
    borderTopLeftRadius: 28,
  },
  tr: {
    top: -4,
    right: -4,
    borderTopWidth: 6,
    borderRightWidth: 6,
    borderTopRightRadius: 28,
  },
  bl: {
    bottom: -4,
    left: -4,
    borderBottomWidth: 6,
    borderLeftWidth: 6,
    borderBottomLeftRadius: 28,
  },
  br: {
    bottom: -4,
    right: -4,
    borderBottomWidth: 6,
    borderRightWidth: 6,
    borderBottomRightRadius: 28,
  },
  manual: { padding: Spacing.three, gap: Spacing.two },
  manualRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  input: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
    letterSpacing: 1,
  },
  resultWrap: { padding: Spacing.three, gap: Spacing.three },
  banner: {
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: "center",
    gap: Spacing.two,
  },
  bannerTitle: { color: "#ffffff", fontSize: 28, lineHeight: 36 },
  bannerText: { color: "#ffffff" },
  card: { borderRadius: 12, padding: Spacing.three, gap: Spacing.three },
  reviewTitle: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "800",
    textAlign: "center",
  },
  idFrame: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#00000012",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    padding: Spacing.three,
    gap: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  idEmpty: { alignItems: "center", gap: Spacing.two },
});
