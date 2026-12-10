import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { DrawerHeaderProps } from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
      style={{ paddingTop: insets.top + 8 }}
      className="flex-row justify-between items-center px-4 pb-3.5 bg-white border-b border-slate-200"
    >
      <View className="flex-row items-center gap-3 flex-1 pr-2">
        <TouchableOpacity
          onPress={() => navigation.toggleDrawer()}
          className="h-10 w-10 rounded-xl bg-slate-100 items-center justify-center active:bg-slate-200"
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/profile")}
          className="flex-row items-center gap-2.5 flex-1 active:opacity-80"
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              className="h-10 w-10 rounded-full bg-slate-200 border border-slate-200"
            />
          ) : (
            <View className="h-10 w-10 rounded-full bg-blue-600 justify-center items-center">
              <Text className="text-white font-bold text-base">{initial}</Text>
            </View>
          )}

          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider"
                numberOfLines={1}
              >
                {isAnnouncementsRoute ? getTimeGreeting() : screenTitle}
              </Text>
              {branch ? (
                <View className="bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-md">
                  <Text className="text-blue-700 text-[10px] font-bold">
                    {branch}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              className="text-slate-900 font-bold text-base"
              numberOfLines={1}
            >
              {displayName}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          onPress={() => router.push("/chatbot")}
          className="h-10 w-10 bg-violet-50 rounded-xl justify-center items-center border border-violet-200 active:bg-violet-100"
          accessibilityLabel="Open BIT AI Assistant"
        >
          <Ionicons name="sparkles" size={18} color="#7C3AED" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/")}
          className="h-10 w-10 bg-slate-50 rounded-xl justify-center items-center border border-slate-200 active:bg-slate-100"
          accessibilityLabel="Campus Announcements"
        >
          <Ionicons name="notifications-outline" size={20} color="#0F172A" />
          {announcementCount > 0 ? (
            <View className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-600 rounded-full items-center justify-center border border-white">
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
