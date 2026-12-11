import { isClerkAPIResponseError, useSSO } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as AuthSession from "expo-auth-session";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";

WebBrowser.maybeCompleteAuthSession();

interface GoogleAuthButtonProps {
  label?: string;
  disabled?: boolean;
  onError?: (message: string | null) => void;
}

export default function GoogleAuthButton({
  label = "Continue with Google",
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const { startSSOFlow } = useSSO();
  const { colors } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    if (loading || disabled) return;
    onError?.(null);
    setLoading(true);

    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        path: "sso-callback",
      });

      const { createdSessionId, setActive, authSessionResult, signUp } =
        await startSSOFlow({
          strategy: "oauth_google",
          redirectUrl,
        });

      if (createdSessionId) {
        if (setActive) {
          await setActive({ session: createdSessionId });
        }
        router.replace("/");
        return;
      }

      if (
        authSessionResult?.type === "cancel" ||
        authSessionResult?.type === "dismiss"
      ) {
        return;
      }

      if (signUp?.status === "missing_requirements") {
        const msg =
          "Additional account details are required in Clerk to finish Google sign-up.";
        if (onError) onError(msg);
        else Alert.alert("Almost Done", msg);
        return;
      }

      const fallbackMsg =
        "Google sign-in did not complete. Please verify Google OAuth and redirect URLs are enabled in Clerk.";
      if (onError) onError(fallbackMsg);
      else Alert.alert("Sign-In Incomplete", fallbackMsg);
    } catch (err) {
      console.error("❌ Google SSO Error:", err);
      let message = "Could not sign in with Google. Please try again.";
      if (isClerkAPIResponseError(err)) {
        message =
          err.errors?.[0]?.longMessage ||
          err.errors?.[0]?.message ||
          message;
      } else if (err instanceof Error && err.message) {
        message = err.message;
      }
      if (onError) onError(message);
      else Alert.alert("Google Sign-In Failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      onPress={handleGoogleSignIn}
      disabled={loading || disabled}
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
      className={`h-14 rounded-2xl border flex-row items-center justify-center gap-3 shadow-sm ${
        loading || disabled ? "opacity-60" : "active:opacity-80"
      }`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        <View
          style={{ backgroundColor: colors.surfaceMuted }}
          className="w-7 h-7 rounded-full items-center justify-center"
        >
          <Ionicons name="logo-google" size={16} color="#EA4335" />
        </View>
      )}
      <Text style={{ color: colors.text }} className="font-bold text-base">
        {loading ? "Connecting to Google..." : label}
      </Text>
    </Pressable>
  );
}
