import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";

export interface ChatBubbleMessage {
  id: number;
  content: string | null;
  createdAt: string;
  imageUrl: string | null;
  sender: {
    id?: number;
    name: string;
    branch: string;
    role?: string;
    ClerkId?: string;
    avatarUrl?: string | null;
  };
}

interface ChatMessageBubbleProps {
  message: ChatBubbleMessage;
  isMe: boolean;
  onLongPress?: () => void;
}

export default function ChatMessageBubble({
  message,
  isMe,
  onLongPress,
}: ChatMessageBubbleProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const { isDark, colors } = useTheme();

  const senderName = message.sender?.name || "Student";
  const senderBranch =
    message.sender?.branch && message.sender.branch !== "Unassigned"
      ? message.sender.branch
      : "BIT";
  const senderAvatar = message.sender?.avatarUrl || null;
  const senderInitial = senderName.charAt(0).toUpperCase();
  const timeLabel = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View
      className={`flex-row w-full mb-3 items-end ${
        isMe ? "justify-end" : "justify-start"
      }`}
    >
      {!isMe ? (
        senderAvatar ? (
          <Image
            source={{ uri: senderAvatar }}
            className="w-8 h-8 rounded-full bg-slate-200 mr-2 mb-0.5"
          />
        ) : (
          <View
            style={{ backgroundColor: isDark ? "#334155" : "#0F172A" }}
            className="w-8 h-8 rounded-full items-center justify-center mr-2 mb-0.5"
          >
            <Text className="text-white text-xs font-bold">{senderInitial}</Text>
          </View>
        )
      ) : null}

      <Pressable
        onLongPress={onLongPress}
        delayLongPress={350}
        style={
          isMe
            ? { backgroundColor: "#2563EB" }
            : {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }
        }
        className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl ${
          isMe ? "rounded-br-sm" : "border rounded-bl-sm shadow-sm"
        }`}
      >
        <View className="flex-row items-center justify-between gap-2 mb-1">
          <View className="flex-row items-center gap-1.5 flex-shrink">
            <Text
              style={{ color: isMe ? "#DBEAFE" : colors.text }}
              className="text-[11px] font-bold"
              numberOfLines={1}
            >
              {isMe ? "You" : senderName}
            </Text>
            <View
              style={{
                backgroundColor: isMe ? "#1D4ED8" : colors.accentSoft,
              }}
              className="px-1.5 py-0.5 rounded"
            >
              <Text
                style={{
                  color: isMe ? "#DBEAFE" : colors.accentText,
                }}
                className="text-[9px] font-bold"
              >
                {senderBranch}
              </Text>
            </View>
          </View>
        </View>

        {message.imageUrl ? (
          <Pressable onPress={() => setPreviewOpen(true)}>
            <Image
              source={{ uri: message.imageUrl }}
              className="w-52 h-52 rounded-xl bg-slate-200 mb-1.5"
              resizeMode="cover"
            />
          </Pressable>
        ) : null}

        {message.content ? (
          <Text
            style={{ color: isMe ? "#FFFFFF" : colors.text }}
            className="text-[15px] leading-[21px]"
          >
            {message.content}
          </Text>
        ) : null}

        <Text
          style={{ color: isMe ? "#BFDBFE" : colors.textMuted }}
          className="text-[10px] mt-1 text-right"
        >
          {timeLabel}
        </Text>
      </Pressable>

      {message.imageUrl ? (
        <Modal
          visible={previewOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewOpen(false)}
        >
          <View className="flex-1 bg-black/95 justify-center items-center p-4">
            <Pressable
              onPress={() => setPreviewOpen(false)}
              className="absolute top-12 right-6 z-10 w-10 h-10 rounded-full bg-white/15 items-center justify-center"
            >
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </Pressable>
            <Image
              source={{ uri: message.imageUrl }}
              className="w-full h-[75%]"
              resizeMode="contain"
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
