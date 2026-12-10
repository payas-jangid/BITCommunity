import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";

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

function getChannelTheme(name: string): {
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  color: string;
} {
  const lower = name.toLowerCase();
  if (lower.includes("global")) {
    return { icon: "earth-outline", bg: "#EFF6FF", color: "#2563EB" };
  }
  if (lower.startsWith("branch")) {
    return { icon: "code-slash-outline", bg: "#F0F9FF", color: "#0284C7" };
  }
  if (lower.includes("placement") || lower.includes("intern")) {
    return { icon: "briefcase-outline", bg: "#ECFDF5", color: "#059669" };
  }
  if (lower.includes("hack")) {
    return { icon: "rocket-outline", bg: "#F5F3FF", color: "#7C3AED" };
  }
  if (/^k\d{2}/i.test(lower)) {
    return { icon: "people-outline", bg: "#FEF3C7", color: "#D97706" };
  }
  return { icon: "chatbubble-ellipses-outline", bg: "#F1F5F9", color: "#475569" };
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
  const theme = getChannelTheme(room.name);
  const last = room.lastMessage;

  const previewText = last
    ? last.content
      ? `${last.senderName}: ${last.content}`
      : `${last.senderName}: Sent an image`
    : room.description || "Campus discussion channel";

  return (
    <Pressable
      className="bg-white p-4 mb-3 rounded-2xl border border-slate-200 active:bg-slate-50 flex-row items-center shadow-sm"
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
            className="text-base font-extrabold text-slate-900 flex-1 mr-2"
            numberOfLines={1}
          >
            #{room.name}
          </Text>
          {last ? (
            <Text className="text-[11px] font-medium text-slate-400">
              {formatShortTime(last.createdAt)}
            </Text>
          ) : null}
        </View>

        <Text className="text-xs text-slate-500" numberOfLines={1}>
          {previewText}
        </Text>

        {room.description && last ? (
          <Text className="text-[11px] text-slate-400 mt-1" numberOfLines={1}>
            {room.description}
          </Text>
        ) : null}
      </View>

      <View className="items-end gap-1.5 ml-1">
        {typeof room.messageCount === "number" && room.messageCount > 0 ? (
          <View className="bg-slate-100 px-2 py-0.5 rounded-full">
            <Text className="text-[10px] font-bold text-slate-600">
              {room.messageCount}
            </Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
      </View>
    </Pressable>
  );
}
