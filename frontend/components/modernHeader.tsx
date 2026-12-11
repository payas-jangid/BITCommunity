import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { DrawerHeaderProps } from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

const ModernHeader = ({ navigation, options, route }: DrawerHeaderProps) => {
  const { user } = useUser();
  const { profile, announcementCount } = useUserProfile();
  const { isDark, colors, toggleTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const displayName =
    profile?.name?.trim() ||
    user?.fullName?.trim() ||
    user?.firstName?.trim() ||
    "BIT Student";
  const avatarUrl = profile?.avatarUrl || user?.imageUrl || null;
  const branch =
    profile?.branch && profile.branch !== "Unassigned"
      ? profile.branch
      : null;
  const initial = displayName.charAt(0).toUpperCase() || "B";

  const isAnnouncementsRoute = route.name === "index";
  const screenTitle = options.title || "BIT Community";

  return (
    <View
      style={{
        paddingTop: insets.top + 8,
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
      }}
      className="flex-row justify-between items-center px-4 pb-3.5 border-b"
    >
      <View className="flex-row items-center gap-3 flex-1 pr-2">
        <TouchableOpacity
          onPress={() => navigation.toggleDrawer()}
          style={{ backgroundColor: colors.surfaceMuted }}
          className="h-10 w-10 rounded-xl items-center justify-center active:opacity-75"
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu" size={22} color={colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/profile")}
          className="flex-row items-center gap-2.5 flex-1 active:opacity-80"
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{ borderColor: colors.border }}
              className="h-10 w-10 rounded-full bg-slate-200 border"
            />
          ) : (
            <View className="h-10 w-10 rounded-full bg-blue-600 justify-center items-center">
              <Text className="text-white font-bold text-base">{initial}</Text>
            </View>
          )}

          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                style={{ color: colors.textMuted }}
                className="text-[11px] font-semibold uppercase tracking-wider"
                numberOfLines={1}
              >
                {isAnnouncementsRoute ? getTimeGreeting() : screenTitle}
              </Text>
              {branch ? (
                <View
                  style={{
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                  }}
                  className="border px-1.5 py-0.5 rounded-md"
                >
                  <Text
                    style={{ color: colors.accentText }}
                    className="text-[10px] font-bold"
                  >
                    {branch}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={{ color: colors.text }}
              className="font-bold text-base"
              numberOfLines={1}
            >
              {displayName}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          onPress={toggleTheme}
          style={{
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
          }}
          className="h-10 w-10 rounded-xl justify-center items-center border active:opacity-75"
          accessibilityLabel="Toggle dark or light theme"
        >
          <Ionicons
            name={isDark ? "sunny-outline" : "moon-outline"}
            size={19}
            color={isDark ? "#FBBF24" : colors.text}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/chatbot")}
          style={{
            backgroundColor: isDark ? "rgba(124, 58, 237, 0.16)" : "#F5F3FF",
            borderColor: isDark ? "rgba(167, 139, 250, 0.35)" : "#DDD6FE",
          }}
          className="h-10 w-10 rounded-xl justify-center items-center border active:opacity-75"
          accessibilityLabel="Open BIT AI Assistant"
        >
          <Ionicons
            name="sparkles"
            size={18}
            color={isDark ? "#A78BFA" : "#7C3AED"}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/")}
          style={{
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
          }}
          className="h-10 w-10 rounded-xl justify-center items-center border active:opacity-75"
          accessibilityLabel="Campus Announcements"
        >
          <Ionicons
            name="notifications-outline"
            size={20}
            color={colors.text}
          />
          {announcementCount > 0 ? (
            <View
              style={{ borderColor: colors.surface }}
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-600 rounded-full items-center justify-center border"
            >
              <Text className="text-white text-[10px] font-bold">
                {announcementCount > 9 ? "9+" : announcementCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ModernHeader;
