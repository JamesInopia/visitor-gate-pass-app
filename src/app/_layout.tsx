import { ActivityIndicator, StyleSheet, View } from "react-native";

import AppTabs from "@/components/app-tabs";
import { AppButton } from "@/components/app-button";
import { Login } from "@/components/login";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { ProfileProvider } from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/lib/supabase";

export default function RootLayout() {
  const session = useSession();

  // Still reading the saved session.
  if (session === undefined) {
    return (
      <ThemedView style={styles.middle}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (!session) return <Login />;

  // Everything below (tabs, RoleGuard, header) calls useProfile(), which only
  // works once the profile has loaded, so the tabs are rendered only when ready.
  return (
    <ProfileProvider>
      {(state) => {
        if (state.status === "loading") {
          return (
            <ThemedView style={styles.middle}>
              <ActivityIndicator size="large" />
              <ThemedText themeColor="textSecondary">Loading profile</ThemedText>
            </ThemedView>
          );
        }
        if (state.status === "error") {
          return (
            <ThemedView style={styles.middle}>
              <ThemedText>Could not load your profile.</ThemedText>
              <AppButton title="Try again" onPress={state.retry} />
              <AppButton
                title="Sign out"
                variant="outline"
                onPress={() => supabase.auth.signOut()}
              />
            </ThemedView>
          );
        }
        return <AppTabs />;
      }}
    </ProfileProvider>
  );
}

const styles = StyleSheet.create({
  middle: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.three,
    padding: Spacing.three,
  },
});
