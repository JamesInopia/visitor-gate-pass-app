import { ScrollView, StyleSheet } from "react-native";

import {
  ActiveGatepassCard,
  GatepassStatusCard,
  IncomingRequestsCard,
  ProfileCard,
  UpcomingGatepassCard,
} from "@/components/home-cards";
import { NoticeList } from "@/components/notice-list";
import { ThemedView } from "@/components/themed-view";
import { MaxContentWidth, Spacing } from "@/constants/theme";
import { useProfile } from "@/hooks/use-profile";

export default function HomeScreen() {
  const profile = useProfile();

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        {profile.role === "visitor" && <NoticeList />}
        <ProfileCard profile={profile} />
        {profile.role === "visitor" && <GatepassStatusCard />}
        {profile.role === "tenant" && (
          <>
            <IncomingRequestsCard />
            <ActiveGatepassCard />
            <UpcomingGatepassCard />
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
});
