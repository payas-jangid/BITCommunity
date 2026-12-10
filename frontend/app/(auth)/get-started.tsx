import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const FEATURES = [
  {
    icon: "megaphone-outline" as const,
    color: "#2563EB",
    bg: "#EFF6FF",
    title: "Campus Feed & Events",
    desc: "Stay ahead on hackathons, club workshops, placement notices, and academic alerts.",
  },
  {
    icon: "chatbubbles-outline" as const,
    color: "#0284C7",
    bg: "#F0F9FF",
    title: "Real-Time Batch & Branch Chats",
    desc: "Join #global, K-batch, and branch channels to share notes, images, and team up.",
  },
  {
    icon: "sparkles-outline" as const,
    color: "#7C3AED",
    bg: "#F5F3FF",
    title: "BIT AI Campus Assistant",
    desc: "Get instant help with coding, DSA prep, assignments, and campus brainstorming.",
  },
];

export default function GetStartedScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between" }}
        className="px-6 py-8"
      >
        <View>
          <View className="flex-row items-center gap-2 self-start bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-full mb-6">
            <View className="w-2 h-2 rounded-full bg-blue-600" />
            <Text className="text-blue-700 font-bold text-xs tracking-wide uppercase">
              BIT Mesra Student Network
            </Text>
          </View>

          <View className="w-16 h-16 rounded-2xl bg-slate-900 items-center justify-center mb-5 shadow-md">
            <Text className="text-white font-extrabold text-2xl tracking-tight">
              BIT
            </Text>
          </View>

          <Text className="text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
            Your Campus.{"\n"}Connected.
          </Text>
          <Text className="text-slate-500 text-base mt-3 leading-relaxed">
            One unified space for BIT Mesra announcements, real-time student
            channels, and AI-powered study support.
          </Text>

          <View className="mt-8 gap-3.5">
            {FEATURES.map((item) => (
              <View
                key={item.title}
                className="flex-row items-start gap-3.5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
              >
                <View
                  style={{ backgroundColor: item.bg }}
                  className="w-11 h-11 rounded-xl items-center justify-center"
                >
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View className="flex-1">
                  <Text className="text-slate-900 font-bold text-base">
                    {item.title}
                  </Text>
                  <Text className="text-slate-500 text-xs mt-1 leading-relaxed">
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-8 gap-3">
          <Pressable
            onPress={() => router.push("/(auth)/sign-up")}
            className="h-14 rounded-2xl bg-blue-600 items-center justify-center flex-row gap-2 shadow-sm active:bg-blue-700"
          >
            <Text className="text-white font-bold text-base">
              Create Campus Account
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/(auth)/sign-in")}
            className="h-14 rounded-2xl bg-white border border-slate-200 items-center justify-center active:bg-slate-100"
          >
            <Text className="text-slate-800 font-bold text-base">
              I already have an account
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
