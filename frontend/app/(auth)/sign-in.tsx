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

export default function SignInScreen() {
  const { signIn, fetchStatus, errors } = useSignIn();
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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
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
            <Pressable
              onPress={() => router.replace("/(auth)/get-started")}
              className="w-10 h-10 rounded-xl bg-white border border-slate-200 items-center justify-center mb-8 active:bg-slate-100"
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
            </Pressable>

            <View className="w-12 h-12 rounded-2xl bg-blue-600 items-center justify-center mb-4">
              <Text className="text-white font-extrabold text-lg">BIT</Text>
            </View>

            <Text className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back
            </Text>
            <Text className="text-slate-500 text-sm mt-1.5 mb-7">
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
              <Text className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5 ml-1">
                Campus Email
              </Text>
              <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-4 h-14">
                <Ionicons name="mail-outline" size={18} color="#64748B" />
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={emailAddress}
                  placeholder="btech10001.24@bitmesra.ac.in"
                  placeholderTextColor="#94A3B8"
                  onChangeText={setEmailAddress}
                  editable={!isLoading}
                  className="flex-1 ml-3 text-slate-900 text-base"
                />
              </View>
              {errors?.fields?.identifier ? (
                <Text className="text-rose-600 text-xs mt-1.5 ml-1">
                  {errors.fields.identifier.message}
                </Text>
              ) : null}
            </View>

            <View className="mb-6">
              <Text className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5 ml-1">
                Password
              </Text>
              <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-4 h-14">
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  value={password}
                  placeholder="Enter your password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  onChangeText={setPassword}
                  editable={!isLoading}
                  className="flex-1 ml-3 text-slate-900 text-base"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  className="p-1"
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color="#64748B"
                  />
                </Pressable>
              </View>
              {errors?.fields?.password ? (
                <Text className="text-rose-600 text-xs mt-1.5 ml-1">
                  {errors.fields.password.message}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={onSignInPress}
              disabled={isLoading}
              className={`h-14 rounded-2xl justify-center items-center shadow-sm active:opacity-90 ${
                isLoading ? "bg-blue-300" : "bg-blue-600"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-white text-base font-bold">Sign In</Text>
              )}
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-center items-center gap-1.5 py-4 mt-6">
            <Text className="text-slate-500 text-sm">
              New to BIT Community?
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/sign-up")}>
              <Text className="text-blue-600 font-bold text-sm">
                Create Account
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
