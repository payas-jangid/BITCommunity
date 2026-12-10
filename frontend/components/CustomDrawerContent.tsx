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
import { useUserProfile } from "@/context/UserProfileContext";

export default function CustomDrawerContent(
  props: DrawerContentComponentProps,
) {
  const { signOut } = useAuth();
  const { user } = useUser();
  const { profile } = useUserProfile();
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
    Alert.alert("Sign Out", "Are you sure you want to sign out of BIT Community?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => signOut(),
      },
    ]);
  };

  return (
    <View className="flex-1 bg-slate-950">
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
            <Text className="text-white font-bold text-base tracking-tight">
              BIT Community
            </Text>
            <Text className="text-slate-400 text-xs">
              BIT Mesra Student Hub
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            props.navigation.closeDrawer();
            router.push("/profile");
          }}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 mb-5 active:bg-slate-800"
        >
          <View className="flex-row items-center gap-3">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700"
              />
            ) : (
              <View className="w-12 h-12 rounded-full bg-blue-600 items-center justify-center">
                <Text className="text-white font-bold text-lg">{initial}</Text>
              </View>
            )}
            <View className="flex-1">
              <Text
                className="text-white font-bold text-sm"
                numberOfLines={1}
              >
                {name}
              </Text>
              <Text
                className="text-slate-400 text-xs mt-0.5"
                numberOfLines={1}
              >
                {email}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 mt-3">
            <View className="bg-blue-500/20 border border-blue-500/30 px-2.5 py-1 rounded-lg">
              <Text className="text-blue-300 text-[11px] font-semibold">
                {branch === "Unassigned" ? "Set Branch" : branch}
              </Text>
            </View>
            <View className="bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
              <Text className="text-emerald-300 text-[11px] font-semibold">
                {roleLabel}
              </Text>
            </View>
          </View>
        </Pressable>

        <Text className="text-slate-500 text-[11px] font-bold uppercase tracking-wider px-2 mb-2">
          Campus Navigation
        </Text>

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-4 pt-3 border-t border-slate-800"
      >
        <Pressable
          onPress={handleSignOut}
          className="flex-row items-center gap-3 px-3.5 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 active:bg-rose-500/20"
        >
          <Ionicons name="log-out-outline" size={20} color="#FB7185" />
          <Text className="text-rose-300 font-semibold text-sm">Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}
