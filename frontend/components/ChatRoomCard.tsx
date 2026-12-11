import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";

export interface ChatRoomSummary {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  messageCount?: number;
  lastMessage?: {
    id: number;
    content: string | null;
    imageUrl: string | null;
    createdAt: string;
    senderName: string;
  } | null;
}

interface ChatRoomCardProps {
  room: ChatRoomSummary;
  onPress: () => void;
}

function getChannelTheme(
  name: string,
  isDark: boolean,
): {
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  color: string;
} {
  const lower = name.toLowerCase();
  if (lower.includes("global")) {
    return {
      icon: "earth-outline",
      bg: isDark ? "rgba(37, 99, 235, 0.18)" : "#EFF6FF",
      color: isDark ? "#60A5FA" : "#2563EB",
    };
  }
  if (lower.startsWith("branch")) {
    return {
      icon: "code-slash-outline",
      bg: isDark ? "rgba(2, 132, 199, 0.18)" : "#F0F9FF",
      color: isDark ? "#38BDF8" : "#0284C7",
    };
  }
  if (lower.includes("placement") || lower.includes("intern")) {
    return {
      icon: "briefcase-outline",
      bg: isDark ? "rgba(16, 185, 129, 0.18)" : "#ECFDF5",
      color: isDark ? "#34D399" : "#059669",
    };
  }
  if (lower.includes("hack")) {
    return {
      icon: "rocket-outline",
      bg: isDark ? "rgba(124, 58, 237, 0.18)" : "#F5F3FF",
      color: isDark ? "#A78BFA" : "#7C3AED",
    };
  }
  if (/^k\d{2}/i.test(lower)) {
    return {
      icon: "people-outline",
      bg: isDark ? "rgba(245, 158, 11, 0.18)" : "#FEF3C7",
      color: isDark ? "#FBBF24" : "#D97706",
    };
  }
  return {
    icon: "chatbubble-ellipses-outline",
    bg: isDark ? "#1E293B" : "#F1F5F9",
    color: isDark ? "#94A3B8" : "#475569",
  };
}

function formatShortTime(dateStr: string): string {
  const date = new Date(dateStr);
  const diffHours = (Date.now() - date.getTime()) / (1000 * 60 * 60);
  if (diffHours < 24) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function ChatRoomCard({ room, onPress }: ChatRoomCardProps) {
  const { isDark, colors } = useTheme();
  const theme = getChannelTheme(room.name, isDark);
  const last = room.lastMessage;

  const previewText = last
    ? last.content
      ? `${last.senderName}: ${last.content}`
      : `${last.senderName}: Sent an image`
    : room.description || "Campus discussion channel";

  return (
    <Pressable
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
      className="p-4 mb-3 rounded-2xl border active:opacity-85 flex-row items-center shadow-sm"
      onPress={onPress}
    >
      <View
        style={{ backgroundColor: theme.bg }}
        className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5"
      >
        <Ionicons name={theme.icon} size={22} color={theme.color} />
      </View>

      <View className="flex-1 pr-2">
        <View className="flex-row items-center justify-between mb-1">
          <Text
            style={{ color: colors.text }}
            className="text-base font-extrabold flex-1 mr-2"
            numberOfLines={1}
          >
            #{room.name}
          </Text>
          {last ? (
            <Text
              style={{ color: colors.textMuted }}
              className="text-[11px] font-medium"
            >
              {formatShortTime(last.createdAt)}
            </Text>
          ) : null}
        </View>

        <Text
          style={{ color: colors.textSecondary }}
          className="text-xs"
          numberOfLines={1}
        >
          {previewText}
        </Text>

        {room.description && last ? (
          <Text
            style={{ color: colors.textMuted }}
            className="text-[11px] mt-1"
            numberOfLines={1}
          >
            {room.description}
          </Text>
        ) : null}
      </View>

      <View className="items-end gap-1.5 ml-1">
        {typeof room.messageCount === "number" && room.messageCount > 0 ? (
          <View
            style={{ backgroundColor: colors.surfaceMuted }}
            className="px-2 py-0.5 rounded-full"
          >
            <Text
              style={{ color: colors.textSecondary }}
              className="text-[10px] font-bold"
            >
              {room.messageCount}
            </Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}
