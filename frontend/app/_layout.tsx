import "@/global.css";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { Slot, useRouter, useSegments } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { UserProfileProvider } from "@/context/UserProfileContext";

const tokenCache =
  Platform.OS === "web"
    ? undefined
    : {
        async getToken(key: string) {
          try {
            return await SecureStore.getItemAsync(key);
          } catch (error) {
            console.error("❌ TokenCache retrieval failure:", error);
            await SecureStore.deleteItemAsync(key);
            return null;
          }
        },
        async saveToken(key: string, value: string) {
          try {
            await SecureStore.setItemAsync(key, value);
          } catch (err) {
            console.error("❌ TokenCache save failure:", err);
          }
        },
        async clearToken(key: string) {
          try {
            await SecureStore.deleteItemAsync(key);
          } catch (err) {
            console.error("❌ TokenCache clear failure:", err);
          }
        },
      };

function InitialLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { isDark, colors } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const firstSegment = segments[0];

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = firstSegment === "(auth)";

    if (isSignedIn && inAuthGroup) {
      router.replace("/");
    } else if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/get-started");
    }
  }, [isSignedIn, isLoaded, firstSegment, router]);

  if (!isLoaded) {
    return (
      <View
        style={{ backgroundColor: colors.bg }}
        className="flex-1 justify-center items-center px-6"
      >
        <View className="w-16 h-16 rounded-2xl bg-blue-600 items-center justify-center mb-4 shadow-md">
          <Text className="text-white font-extrabold text-2xl">BIT</Text>
        </View>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text
          style={{ color: colors.textSecondary }}
          className="text-sm font-medium mt-3"
        >
          Connecting to BIT Community...
        </Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} translucent />
      <Slot />
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ClerkProvider
        publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
        tokenCache={tokenCache}
      >
        <UserProfileProvider>
          <InitialLayout />
        </UserProfileProvider>
      </ClerkProvider>
    </ThemeProvider>
  );
}
