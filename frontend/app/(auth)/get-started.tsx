import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";

const FEATURES = [
  {
    icon: "megaphone-outline" as const,
    color: "#2563EB",
    lightBg: "#EFF6FF",
    darkBg: "rgba(37, 99, 235, 0.16)",
    title: "Campus Feed & Events",
    desc: "Stay ahead on hackathons, club workshops, placement notices, and academic alerts.",
  },
  {
    icon: "chatbubbles-outline" as const,
    color: "#0284C7",
    lightBg: "#F0F9FF",
    darkBg: "rgba(2, 132, 199, 0.16)",
    title: "Real-Time Batch & Branch Chats",
    desc: "Join #global, K-batch, and branch channels to share notes, images, and team up.",
  },
  {
    icon: "sparkles-outline" as const,
    color: "#7C3AED",
    lightBg: "#F5F3FF",
    darkBg: "rgba(124, 58, 237, 0.16)",
    title: "BIT AI Campus Assistant",
    desc: "Get instant help with coding, DSA prep, assignments, and campus brainstorming.",
  },
];

export default function GetStartedScreen() {
  const router = useRouter();
  const { isDark, colors, toggleTheme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-between",
          paddingHorizontal: 24,
          paddingVertical: 24,
        }}
      >
        <View>
          <View className="flex-row items-center justify-between mb-6">
            <View
              style={{
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
              }}
              className="flex-row items-center gap-2 border px-3 py-1.5 rounded-full"
            >
              <View className="w-2 h-2 rounded-full bg-blue-600" />
              <Text
                style={{ color: colors.accentText }}
                className="font-bold text-xs tracking-wide uppercase"
              >
                BIT Mesra Student Network
              </Text>
            </View>

            <Pressable
              onPress={toggleTheme}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
              className="w-10 h-10 rounded-xl border items-center justify-center active:opacity-75"
              accessibilityLabel="Toggle dark or light theme"
            >
              <Ionicons
                name={isDark ? "sunny-outline" : "moon-outline"}
                size={20}
                color={isDark ? "#FBBF24" : colors.text}
              />
            </Pressable>
          </View>

          <View
            style={{ backgroundColor: isDark ? "#2563EB" : "#0F172A" }}
            className="w-16 h-16 rounded-2xl items-center justify-center mb-5 shadow-md"
          >
            <Text className="text-white font-extrabold text-2xl tracking-tight">
              BIT
            </Text>
          </View>

          <Text
            style={{ color: colors.text }}
            className="text-4xl font-extrabold leading-tight tracking-tight"
          >
            Your Campus.{"\n"}Connected.
          </Text>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-base mt-3 leading-relaxed"
          >
            One unified space for BIT Mesra announcements, real-time student
            channels, and AI-powered study support.
          </Text>

          <View className="mt-8 gap-3.5">
            {FEATURES.map((item) => (
              <View
                key={item.title}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
                className="flex-row items-start gap-3.5 border rounded-2xl p-4 shadow-sm"
              >
                <View
                  style={{
                    backgroundColor: isDark ? item.darkBg : item.lightBg,
                  }}
                  className="w-11 h-11 rounded-xl items-center justify-center"
                >
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View className="flex-1">
                  <Text
                    style={{ color: colors.text }}
                    className="font-bold text-base"
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={{ color: colors.textSecondary }}
                    className="text-xs mt-1 leading-relaxed"
                  >
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-8">
          <Pressable
            onPress={() => router.push("/(auth)/sign-in")}
            className="h-14 rounded-2xl bg-blue-600 items-center justify-center flex-row gap-2 shadow-sm active:bg-blue-700"
          >
            <Text className="text-white font-bold text-base">Sign In</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
