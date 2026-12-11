import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { io } from "socket.io-client";
import ChatMessageBubble, {
  ChatBubbleMessage,
} from "@/components/ChatMessageBubble";
import { SOCKET_URL, useAuthenticated } from "@/config/api";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";
import { pickAndUploadImage } from "@/utils/cloudinary";

interface RoomDetails {
  id: number;
  name: string;
  description: string | null;
}

export default function ChatRoomDetails() {
  const flatListRef = useRef<FlatList<ChatBubbleMessage>>(null);
  const router = useRouter();
  const authApi = useAuthenticated();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const { isDark, colors, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();

  const [messages, setMessages] = useState<ChatBubbleMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [roomDetails, setRoomDetails] = useState<RoomDetails | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const appendUniqueMessage = useCallback((incoming: ChatBubbleMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) return prev;
      return [...prev, incoming];
    });
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!roomId || roomId === "undefined") return;
    try {
      setLoading(true);
      setError(false);

      const response = await authApi.get<{
        room: RoomDetails;
        messages: ChatBubbleMessage[];
      }>(`/chatrooms/${roomId}`);

      setMessages(
        Array.isArray(response.data.messages) ? response.data.messages : [],
      );
      setRoomDetails(response.data.room);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 100);
    } catch (err) {
      console.error("Failed to load channel logs:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [authApi, roomId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (!roomId || roomId === "undefined") return;

    const newSocket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      setSocketConnected(true);
      newSocket.emit("join_room", roomId);
    });

    newSocket.on("disconnect", () => {
      setSocketConnected(false);
    });

    newSocket.on("receive_message", (newMessage: ChatBubbleMessage) => {
      appendUniqueMessage(newMessage);
    });

    newSocket.on(
      "message_deleted",
      (payload: { messageId: number; roomId: number }) => {
        setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
      },
    );

    return () => {
      newSocket.emit("leave_room", roomId);
      newSocket.disconnect();
    };
  }, [roomId, appendUniqueMessage]);

  const sendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || sending || !roomId) return;

    try {
      setSending(true);
      setInputText("");
      const response = await authApi.post<ChatBubbleMessage>(
        `/chatrooms/${roomId}/messages`,
        {
          content: trimmed,
          imageUrl: null,
        },
      );
      appendUniqueMessage(response.data);
    } catch (err) {
      console.error("Failed to send text message:", err);
      setInputText(trimmed);
      Alert.alert("Send Failed", "Could not deliver your message.");
    } finally {
      setSending(false);
    }
  };

  const sendImageMessage = async () => {
    if (isUploadingImage || !roomId) return;

    setIsUploadingImage(true);
    try {
      const uploadedUrl = await pickAndUploadImage();
      if (!uploadedUrl) return;

      const response = await authApi.post<ChatBubbleMessage>(
        `/chatrooms/${roomId}/messages`,
        {
          content: null,
          imageUrl: uploadedUrl,
        },
      );
      appendUniqueMessage(response.data);
    } catch (err) {
      console.error("Failed to send image message:", err);
      Alert.alert("Send Failed", "Could not send the selected image.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeleteMessage = (item: ChatBubbleMessage) => {
    const isMe =
      item.sender?.ClerkId === user?.id || item.sender?.id === profile?.id;
    const isAdmin =
      profile?.role?.toUpperCase() === "CLUB_ADMIN" ||
      profile?.role?.toUpperCase() === "ADMIN";
    if (!isMe && !isAdmin) return;

    Alert.alert("Delete Message", "Remove this message from the channel?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await authApi.delete(`/chatrooms/${roomId}/messages/${item.id}`);
            setMessages((prev) => prev.filter((m) => m.id !== item.id));
          } catch (err) {
            console.error("Failed to delete message:", err);
            Alert.alert("Error", "Could not delete message.");
          }
        },
      },
    ]);
  };

  return (
    <View style={{ backgroundColor: colors.bg }} className="flex-1">
      {/* Custom Channel Header */}
      <View
        style={{
          paddingTop: insets.top + 8,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        }}
        className="border-b px-4 pb-3 flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-3 flex-1 pr-2">
          <Pressable
            onPress={() => router.replace("/chatrooms")}
            style={{ backgroundColor: colors.surfaceMuted }}
            className="w-10 h-10 rounded-xl items-center justify-center active:opacity-75"
            accessibilityLabel="Back to channels"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View className="flex-1">
            <Text
              style={{ color: colors.text }}
              className="text-base font-extrabold"
              numberOfLines={1}
            >
              #{roomDetails ? roomDetails.name : "Loading..."}
            </Text>
            <Text
              style={{ color: colors.textMuted }}
              className="text-xs"
              numberOfLines={1}
            >
              {roomDetails?.description || "BIT Mesra Campus Channel"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={toggleTheme}
            style={{
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
            }}
            className="w-9 h-9 rounded-xl border items-center justify-center active:opacity-75"
            accessibilityLabel="Toggle dark or light theme"
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={17}
              color={isDark ? "#FBBF24" : colors.text}
            />
          </Pressable>

          <View
            style={{
              backgroundColor: socketConnected
                ? isDark
                  ? "rgba(16, 185, 129, 0.16)"
                  : "#ECFDF5"
                : isDark
                  ? "rgba(245, 158, 11, 0.16)"
                  : "#FFFBEB",
              borderColor: socketConnected
                ? isDark
                  ? "rgba(16, 185, 129, 0.35)"
                  : "#A7F3D0"
                : isDark
                  ? "rgba(245, 158, 11, 0.35)"
                  : "#FDE68A",
            }}
            className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full border"
          >
            <View
              className={`w-2 h-2 rounded-full ${
                socketConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <Text
              style={{
                color: socketConnected
                  ? isDark
                    ? "#6EE7B7"
                    : "#047857"
                  : isDark
                    ? "#FCD34D"
                    : "#B45309",
              }}
              className="text-[11px] font-bold"
            >
              {socketConnected ? "Live" : "Syncing"}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <View className="flex-1">
          {loading ? (
            <View className="flex-1 justify-center items-center">
              <ActivityIndicator size="large" color={colors.accent} />
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs mt-2"
              >
                Loading messages...
              </Text>
            </View>
          ) : error ? (
            <View className="flex-1 justify-center items-center px-6">
              <Ionicons name="alert-circle-outline" size={34} color="#E11D48" />
              <Text
                style={{ color: colors.text }}
                className="font-bold text-base mt-2"
              >
                Failed to load channel
              </Text>
              <Pressable
                onPress={fetchMessages}
                className="mt-4 bg-blue-600 px-5 py-2.5 rounded-xl"
              >
                <Text className="text-white font-bold text-xs">Retry</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => {
                const isMe =
                  item.sender?.ClerkId === user?.id ||
                  item.sender?.id === profile?.id;
                return (
                  <ChatMessageBubble
                    message={item}
                    isMe={isMe}
                    onLongPress={() => handleDeleteMessage(item)}
                  />
                );
              }}
              contentContainerStyle={{
                paddingHorizontal: 14,
                paddingTop: 14,
                paddingBottom: 16,
              }}
              onContentSizeChange={() => {
                if (messages.length > 0) {
                  flatListRef.current?.scrollToEnd({ animated: false });
                }
              }}
              ListEmptyComponent={
                <View className="py-16 items-center px-6">
                  <View
                    style={{ backgroundColor: colors.accentSoft }}
                    className="w-14 h-14 rounded-2xl items-center justify-center mb-3"
                  >
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={26}
                      color={colors.accent}
                    />
                  </View>
                  <Text
                    style={{ color: colors.text }}
                    className="font-bold text-base"
                  >
                    Start the conversation
                  </Text>
                  <Text
                    style={{ color: colors.textMuted }}
                    className="text-xs text-center mt-1"
                  >
                    No messages in #{roomDetails?.name || "this channel"} yet.
                    Say hello to your peers!
                  </Text>
                </View>
              }
            />
          )}
        </View>

        <View
          style={{
            paddingBottom: Math.max(insets.bottom, 10),
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          }}
          className="px-3 pt-2.5 border-t flex-row items-end gap-2"
        >
          <TouchableOpacity
            style={{ backgroundColor: colors.surfaceMuted }}
            className="w-11 h-11 rounded-full items-center justify-center active:opacity-75 mb-0.5"
            onPress={sendImageMessage}
            disabled={isUploadingImage}
            accessibilityLabel="Upload image"
          >
            {isUploadingImage ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons
                name="image-outline"
                size={22}
                color={colors.textSecondary}
              />
            )}
          </TouchableOpacity>

          <View
            style={{ backgroundColor: colors.surfaceMuted }}
            className="flex-1 rounded-2xl px-4 py-2.5 min-h-[44px] max-h-[110px] justify-center"
          >
            <TextInput
              style={{ color: colors.text }}
              className="text-sm p-0 m-0"
              placeholder="Message channel..."
              placeholderTextColor={colors.placeholder}
              value={inputText}
              onChangeText={setInputText}
              multiline
              onSubmitEditing={sendMessage}
            />
          </View>

          <Pressable
            style={{
              backgroundColor:
                inputText.trim() && !sending
                  ? colors.accent
                  : colors.surfaceMuted,
            }}
            className="w-11 h-11 rounded-full items-center justify-center mb-0.5"
            onPress={sendMessage}
            disabled={!inputText.trim() || sending}
            accessibilityLabel="Send message"
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons
                name="send"
                size={18}
                color={inputText.trim() ? "#FFFFFF" : colors.textMuted}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
