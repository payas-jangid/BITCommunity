import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { DrawerHeaderProps } from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";

const ModernHeader = ({ navigation, options, route }: DrawerHeaderProps) => {
  const { user } = useUser();
  const { profile } = useUserProfile();
  const { isDark, colors, toggleTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const fullName =
    profile?.name?.trim() ||
    user?.fullName?.trim() ||
    user?.firstName?.trim() ||
    "BIT Student";
  const firstName = fullName.split(" ")[0] || "Student";
  const avatarUrl = profile?.avatarUrl || user?.imageUrl || null;
  const branch =
    profile?.branch && profile.branch !== "Unassigned"
      ? profile.branch
      : null;
  const initial = fullName.charAt(0).toUpperCase() || "B";

  const isFeed = route.name === "index";
  const headerTitle = isFeed ? "BIT Community" : options.title || "BIT Community";

  return (
    <View
      style={{
        paddingTop: insets.top + 6,
        paddingBottom: 12,
        paddingHorizontal: 16,
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      }}
      className="flex-row items-center justify-between"
    >
      <View className="flex-row items-center gap-3 flex-1 pr-3">
        <TouchableOpacity
          onPress={() => navigation.toggleDrawer()}
          hitSlop={8}
          className="w-9 h-9 rounded-full items-center justify-center active:opacity-60"
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu-outline" size={24} color={colors.text} />
        </TouchableOpacity>

        <View className="flex-1">
          <Text
            style={{ color: colors.text }}
            className="text-[18px] font-extrabold tracking-tight"
            numberOfLines={1}
          >
            {headerTitle}
          </Text>
          {isFeed ? (
            <Text
              style={{ color: colors.textMuted }}
              className="text-[11px] font-medium"
              numberOfLines={1}
            >
              {branch ? `Hi ${firstName} • ${branch}` : `Hi ${firstName} • BIT Mesra`}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center gap-2.5">
        <TouchableOpacity
          onPress={toggleTheme}
          hitSlop={6}
          style={{
            backgroundColor: colors.surfaceMuted,
          }}
          className="w-9 h-9 rounded-full items-center justify-center active:opacity-70"
          accessibilityLabel="Toggle dark or light theme"
        >
          <Ionicons
            name={isDark ? "sunny-outline" : "moon-outline"}
            size={18}
            color={isDark ? "#FBBF24" : colors.textSecondary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/profile")}
          className="active:opacity-80"
          accessibilityLabel="Open student profile"
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{ borderColor: colors.border }}
              className="w-9 h-9 rounded-full bg-slate-200 border"
            />
          ) : (
            <View className="w-9 h-9 rounded-full bg-blue-600 items-center justify-center">
              <Text className="text-white font-bold text-sm">{initial}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ModernHeader;
