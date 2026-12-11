import { useSignUp } from "@clerk/expo";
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

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp, fetchStatus, errors } = useSignUp();
  const { isDark, colors, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const isLoading = fetchStatus === "fetching";

  const createUser = async () => {
    setFormError(null);
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setFormError("Please enter your campus email and a password.");
      return;
    }

    if (password.length < 8) {
      setFormError("Password must be at least 8 characters long.");
      return;
    }

    try {
      const createRes = await signUp.create({
        emailAddress: trimmedEmail,
        password,
      });

      if (createRes?.error) {
        const msg =
          (createRes.error as { longMessage?: string; message?: string })
            ?.longMessage ||
          (createRes.error as { message?: string })?.message ||
          "Could not create account.";
        setFormError(msg);
        return;
      }

      const sendRes = await signUp.verifications.sendEmailCode();
      if (sendRes?.error) {
        const msg =
          (sendRes.error as { longMessage?: string; message?: string })
            ?.longMessage ||
          (sendRes.error as { message?: string })?.message ||
          "Could not send verification email.";
        setFormError(msg);
        return;
      }

      setPendingVerification(true);
    } catch (error) {
      console.error("❌ Sign up error:", error);
      setFormError("Sign up failed. Check your email or password and try again.");
    }
  };

  const resendCode = async () => {
    setFormError(null);
    setResending(true);
    try {
      await signUp.verifications.sendEmailCode();
    } catch (err) {
      console.error("❌ Resend code error:", err);
      setFormError("Could not resend verification code.");
    } finally {
      setResending(false);
    }
  };

  const verifyUser = async () => {
    setFormError(null);
    if (!code.trim()) {
      setFormError("Please enter the 6-digit verification code.");
      return;
    }

    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });

      if (error) {
        setFormError(
          error.longMessage || error.message || "Invalid verification code.",
        );
        return;
      }

      if (signUp.status === "complete") {
        await signUp.finalize({
          navigate: () => router.replace("/"),
        });
      } else {
        setFormError(`Verification incomplete (status: ${signUp.status}).`);
      }
    } catch (err) {
      console.error("❌ Verification failed:", err);
      setFormError("Failed to verify code. Please try again.");
    }
  };

  if (pendingVerification) {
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
                  onPress={() => {
                    setPendingVerification(false);
                    setCode("");
                    setFormError(null);
                  }}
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
                >
                  <Ionicons
                    name={isDark ? "sunny-outline" : "moon-outline"}
                    size={20}
                    color={isDark ? "#FBBF24" : colors.text}
                  />
                </Pressable>
              </View>

              <View
                style={{
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accentBorder,
                }}
                className="w-14 h-14 rounded-2xl border items-center justify-center mb-5"
              >
                <Ionicons
                  name="mail-unread-outline"
                  size={26}
                  color={colors.accent}
                />
              </View>

              <Text
                style={{ color: colors.text }}
                className="text-3xl font-extrabold tracking-tight"
              >
                Verify your email
              </Text>
              <Text
                style={{ color: colors.textSecondary }}
                className="text-sm mt-2 leading-relaxed mb-6"
              >
                We sent a 6-digit verification code to{" "}
                <Text style={{ color: colors.text }} className="font-semibold">
                  {email}
                </Text>
                .
              </Text>

              {formError ? (
                <View className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 mb-4 flex-row items-center gap-2.5">
                  <Ionicons name="alert-circle" size={18} color="#E11D48" />
                  <Text className="text-rose-700 text-xs font-medium flex-1">
                    {formError}
                  </Text>
                </View>
              ) : null}

              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs font-bold uppercase tracking-wider mb-1.5 ml-1"
              >
                Verification Code
              </Text>
              <TextInput
                placeholder="Enter 6-digit code"
                placeholderTextColor={colors.placeholder}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                }}
                className="h-14 border rounded-2xl px-4 text-xl font-bold tracking-[6px] mb-6"
              />

              <TouchableOpacity
                onPress={verifyUser}
                disabled={isLoading}
                className={`h-14 rounded-2xl items-center justify-center shadow-sm ${
                  isLoading ? "bg-blue-400" : "bg-blue-600"
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-white font-bold text-base">
                    Verify & Join Campus
                  </Text>
                )}
              </TouchableOpacity>

              <Pressable
                onPress={resendCode}
                disabled={resending}
                className="items-center mt-5 py-2"
              >
                <Text
                  style={{ color: colors.accentText }}
                  className="font-semibold text-sm"
                >
                  {resending
                    ? "Sending new code..."
                    : "Didn't receive it? Resend code"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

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
                onPress={() => router.replace("/(auth)/sign-in")}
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
              Join BIT Community
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-sm mt-1.5 mb-7"
            >
              Create your student account to connect with peers across BIT Mesra.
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
                  placeholder="btech10001.24@bitmesra.ac.in"
                  placeholderTextColor={colors.placeholder}
                  value={email}
                  onChangeText={setEmail}
                  editable={!isLoading}
                  style={{ color: colors.text }}
                  className="flex-1 ml-3 text-base"
                />
              </View>
              {errors?.fields?.emailAddress ? (
                <Text className="text-rose-500 text-xs mt-1.5 ml-1">
                  {errors.fields.emailAddress.message}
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
                  placeholder="Minimum 8 characters"
                  placeholderTextColor={colors.placeholder}
                  value={password}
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
              onPress={createUser}
              disabled={isLoading}
              className={`h-14 rounded-2xl justify-center items-center shadow-sm active:opacity-90 ${
                isLoading ? "bg-blue-400" : "bg-blue-600"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-white text-base font-bold">
                  Continue & Verify Email
                </Text>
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

            <GoogleAuthButton
              label="Continue with Google"
              disabled={isLoading}
              onError={setFormError}
            />
          </View>

          <View className="flex-row justify-center items-center gap-1.5 py-4 mt-6">
            <Text style={{ color: colors.textSecondary }} className="text-sm">
              Already have an account?
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/sign-in")}>
              <Text
                style={{ color: colors.accentText }}
                className="font-bold text-sm"
              >
                Sign In
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
