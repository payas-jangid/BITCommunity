import { useSignIn } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { useTheme } from "@/context/ThemeContext";

export default function SignInScreen() {
  const { signIn, fetchStatus, errors } = useSignIn();
  const { isDark, colors, toggleTheme } = useTheme();
  const router = useRouter();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";

  const onSignInPress = async () => {
    setFormError(null);
    const trimmedEmail = emailAddress.trim();
    if (!trimmedEmail || !password) {
      setFormError("Please enter both your email and password.");
      return;
    }

    try {
      const result = await signIn.password({
        emailAddress: trimmedEmail,
        password,
      });

      if (result.error) {
        const message =
          (result.error as { longMessage?: string; message?: string })
            ?.longMessage ||
          (result.error as { message?: string })?.message ||
          "Invalid credentials. Please check your email and password.";
        setFormError(message);
        return;
      }

      if (signIn.status === "complete") {
        await signIn.finalize();
        router.replace("/");
      } else {
        setFormError(
          `Sign-in requires an additional verification step (${signIn.status}).`,
        );
      }
    } catch (err) {
      console.error("❌ Sign-in failed:", err);
      setFormError("Something went wrong signing in. Please try again.");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingVertical: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <View className="flex-row items-center justify-between mb-8">
              <Pressable
                onPress={() => router.replace("/(auth)/get-started")}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
                className="w-10 h-10 rounded-xl border items-center justify-center active:opacity-75"
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </Pressable>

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

            <View className="w-12 h-12 rounded-2xl bg-blue-600 items-center justify-center mb-4">
              <Text className="text-white font-extrabold text-lg">BIT</Text>
            </View>

            <Text
              style={{ color: colors.text }}
              className="text-3xl font-extrabold tracking-tight"
            >
              Welcome back
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-sm mt-1.5 mb-7"
            >
              Sign in to access BIT Mesra announcements, channels, and BIT AI.
            </Text>

            {formError ? (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 mb-4 flex-row items-center gap-2.5">
                <Ionicons name="alert-circle" size={18} color="#E11D48" />
                <Text className="text-rose-700 text-xs font-medium flex-1">
                  {formError}
                </Text>
              </View>
            ) : null}

            <View className="mb-4">
              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs font-bold uppercase tracking-wider mb-1.5 ml-1"
              >
                Campus Email
              </Text>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
                className="flex-row items-center border rounded-2xl px-4 h-14"
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={colors.textMuted}
                />
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={emailAddress}
                  placeholder="btech10001.24@bitmesra.ac.in"
                  placeholderTextColor={colors.placeholder}
                  onChangeText={setEmailAddress}
                  editable={!isLoading}
                  style={{ color: colors.text }}
                  className="flex-1 ml-3 text-base"
                />
              </View>
              {errors?.fields?.identifier ? (
                <Text className="text-rose-500 text-xs mt-1.5 ml-1">
                  {errors.fields.identifier.message}
                </Text>
              ) : null}
            </View>

            <View className="mb-6">
              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs font-bold uppercase tracking-wider mb-1.5 ml-1"
              >
                Password
              </Text>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
                className="flex-row items-center border rounded-2xl px-4 h-14"
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={colors.textMuted}
                />
                <TextInput
                  value={password}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  onChangeText={setPassword}
                  editable={!isLoading}
                  style={{ color: colors.text }}
                  className="flex-1 ml-3 text-base"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  className="p-1"
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>
              {errors?.fields?.password ? (
                <Text className="text-rose-500 text-xs mt-1.5 ml-1">
                  {errors.fields.password.message}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={onSignInPress}
              disabled={isLoading}
              className={`h-14 rounded-2xl justify-center items-center shadow-sm active:opacity-90 ${
                isLoading ? "bg-blue-400" : "bg-blue-600"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-white text-base font-bold">Sign In</Text>
              )}
            </TouchableOpacity>

            <View className="flex-row items-center my-5">
              <View
                style={{ backgroundColor: colors.border }}
                className="flex-1 h-[1px]"
              />
              <Text
                style={{ color: colors.textMuted }}
                className="mx-3 text-xs font-semibold uppercase tracking-wider"
              >
                or
              </Text>
              <View
                style={{ backgroundColor: colors.border }}
                className="flex-1 h-[1px]"
              />
            </View>

            <View className="gap-3">
              <GoogleAuthButton
                label="Continue with Google"
                disabled={isLoading}
                onError={setFormError}
              />

              <Pressable
                onPress={() => router.push("/(auth)/sign-up")}
                disabled={isLoading}
                style={{
                  backgroundColor: isDark ? "#1E293B" : "#0F172A",
                  borderColor: isDark ? "#334155" : "#0F172A",
                }}
                className="h-14 rounded-2xl border items-center justify-center flex-row gap-2 shadow-sm active:opacity-85"
              >
                <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-base">
                  Create Campus Account
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
