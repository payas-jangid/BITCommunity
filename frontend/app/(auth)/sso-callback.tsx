import { ActivityIndicator, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";

export default function SSOCallbackScreen() {
  const { colors } = useTheme();

  return (
    <View
      style={{ backgroundColor: colors.bg }}
      className="flex-1 justify-center items-center px-6"
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <Text
        style={{ color: colors.textSecondary }}
        className="font-semibold text-sm mt-3"
      >
        Completing Google sign-in...
      </Text>
    </View>
  );
}
