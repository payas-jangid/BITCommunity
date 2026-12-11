import { useAuth, useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItemList,
} from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatRoleLabel } from "@/constants/campus";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";

export default function CustomDrawerContent(
  props: DrawerContentComponentProps,
) {
  const { signOut } = useAuth();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const { isDark, colors, toggleTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const name =
    profile?.name?.trim() || user?.fullName?.trim() || "BIT Mesra Student";
  const email =
    profile?.email ||
    user?.primaryEmailAddress?.emailAddress ||
    "bitmesra.ac.in";
  const branch = profile?.branch || "Unassigned";
  const roleLabel = formatRoleLabel(profile?.role);
  const avatarUrl = profile?.avatarUrl || user?.imageUrl || null;
  const initial = name.charAt(0).toUpperCase() || "B";

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out of BIT Community?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => signOut(),
        },
      ],
    );
  };

  return (
    <View
      style={{ backgroundColor: isDark ? "#05080F" : colors.surface }}
      className="flex-1"
    >
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 14,
          paddingBottom: 20,
        }}
      >
        <View className="flex-row items-center gap-3 px-2 mb-5">
          <View className="w-10 h-10 rounded-xl bg-blue-600 items-center justify-center">
            <Text className="text-white font-extrabold text-base">BIT</Text>
          </View>
          <View>
            <Text
              style={{ color: colors.text }}
              className="font-bold text-base tracking-tight"
            >
              BIT Community
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-xs">
              BIT Mesra Student Hub
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            props.navigation.closeDrawer();
            router.push("/profile");
          }}
          style={{
            backgroundColor: isDark ? "#111827" : colors.surfaceMuted,
            borderColor: colors.border,
          }}
          className="border rounded-2xl p-3.5 mb-5 active:opacity-85"
        >
          <View className="flex-row items-center gap-3">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ borderColor: colors.border }}
                className="w-12 h-12 rounded-full bg-slate-700 border"
              />
            ) : (
              <View className="w-12 h-12 rounded-full bg-blue-600 items-center justify-center">
                <Text className="text-white font-bold text-lg">{initial}</Text>
              </View>
            )}
            <View className="flex-1">
              <Text
                style={{ color: colors.text }}
                className="font-bold text-sm"
                numberOfLines={1}
              >
                {name}
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs mt-0.5"
                numberOfLines={1}
              >
                {email}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 mt-3">
            <View
              style={{
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
              }}
              className="border px-2.5 py-1 rounded-lg"
            >
              <Text
                style={{ color: colors.accentText }}
                className="text-[11px] font-semibold"
              >
                {branch === "Unassigned" ? "Set Branch" : branch}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(16, 185, 129, 0.16)"
                  : "#ECFDF5",
                borderColor: isDark
                  ? "rgba(16, 185, 129, 0.35)"
                  : "#A7F3D0",
              }}
              className="border px-2.5 py-1 rounded-lg"
            >
              <Text
                style={{ color: isDark ? "#6EE7B7" : "#047857" }}
                className="text-[11px] font-semibold"
              >
                {roleLabel}
              </Text>
            </View>
          </View>
        </Pressable>

        <Text
          style={{ color: colors.textMuted }}
          className="text-[11px] font-bold uppercase tracking-wider px-2 mb-2"
        >
          Campus Navigation
        </Text>

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopColor: colors.border,
        }}
        className="px-4 pt-3 border-t gap-2.5"
      >
        <Pressable
          onPress={toggleTheme}
          style={{
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
          }}
          className="flex-row items-center justify-between px-3.5 py-3 rounded-xl border active:opacity-80"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={20}
              color={isDark ? "#FBBF24" : colors.text}
            />
            <Text
              style={{ color: colors.text }}
              className="font-semibold text-sm"
            >
              {isDark ? "Light Mode" : "Dark Mode"}
            </Text>
          </View>
          <View
            className={`px-2 py-0.5 rounded-full ${
              isDark ? "bg-amber-500/20" : "bg-slate-200"
            }`}
          >
            <Text
              style={{ color: isDark ? "#FCD34D" : "#475569" }}
              className="text-[10px] font-bold uppercase"
            >
              {isDark ? "Dark" : "Light"}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={handleSignOut}
          style={{
            backgroundColor: isDark ? "rgba(244, 63, 94, 0.12)" : "#FFF1F2",
            borderColor: isDark ? "rgba(244, 63, 94, 0.3)" : "#FECDD3",
          }}
          className="flex-row items-center gap-3 px-3.5 py-3 rounded-xl border active:opacity-80"
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color={isDark ? "#FB7185" : "#E11D48"}
          />
          <Text
            style={{ color: isDark ? "#FDA4AF" : "#E11D48" }}
            className="font-semibold text-sm"
          >
            Sign Out
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
