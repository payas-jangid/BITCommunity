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
    <View className="flex-1 bg-slate-50">
      {/* Custom Channel Header */}
      <View
        style={{ paddingTop: insets.top + 8 }}
        className="bg-white border-b border-slate-200 px-4 pb-3 flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-3 flex-1 pr-2">
          <Pressable
            onPress={() => router.replace("/chatrooms")}
            className="w-10 h-10 rounded-xl bg-slate-100 items-center justify-center active:bg-slate-200"
            accessibilityLabel="Back to channels"
          >
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </Pressable>

          <View className="flex-1">
            <Text
              className="text-base font-extrabold text-slate-900"
              numberOfLines={1}
            >
              #{roomDetails ? roomDetails.name : "Loading..."}
            </Text>
            <Text className="text-xs text-slate-400" numberOfLines={1}>
              {roomDetails?.description || "BIT Mesra Campus Channel"}
            </Text>
          </View>
        </View>

        <View
          className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-full border ${
            socketConnected
              ? "bg-emerald-50 border-emerald-200"
              : "bg-amber-50 border-amber-200"
          }`}
        >
          <View
            className={`w-2 h-2 rounded-full ${
              socketConnected ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <Text
            className={`text-[11px] font-bold ${
              socketConnected ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {socketConnected ? "Live" : "Syncing"}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <View className="flex-1">
          {loading ? (
            <View className="flex-1 justify-center items-center">
              <ActivityIndicator size="large" color="#2563EB" />
              <Text className="text-slate-400 text-xs mt-2">
                Loading messages...
              </Text>
            </View>
          ) : error ? (
            <View className="flex-1 justify-center items-center px-6">
              <Ionicons name="alert-circle-outline" size={34} color="#E11D48" />
              <Text className="text-slate-900 font-bold text-base mt-2">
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
                  <View className="w-14 h-14 rounded-2xl bg-blue-50 items-center justify-center mb-3">
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={26}
                      color="#2563EB"
                    />
                  </View>
                  <Text className="text-slate-800 font-bold text-base">
                    Start the conversation
                  </Text>
                  <Text className="text-slate-400 text-xs text-center mt-1">
                    No messages in #{roomDetails?.name || "this channel"} yet.
                    Say hello to your peers!
                  </Text>
                </View>
              }
            />
          )}
        </View>

        <View
          style={{ paddingBottom: Math.max(insets.bottom, 10) }}
          className="px-3 pt-2.5 bg-white border-t border-slate-200 flex-row items-end gap-2"
        >
          <TouchableOpacity
            className="bg-slate-100 w-11 h-11 rounded-full items-center justify-center active:bg-slate-200 mb-0.5"
            onPress={sendImageMessage}
            disabled={isUploadingImage}
            accessibilityLabel="Upload image"
          >
            {isUploadingImage ? (
              <ActivityIndicator size="small" color="#2563EB" />
            ) : (
              <Ionicons name="image-outline" size={22} color="#334155" />
            )}
          </TouchableOpacity>

          <View className="flex-1 bg-slate-100 rounded-2xl px-4 py-2.5 min-h-[44px] max-h-[110px] justify-center">
            <TextInput
              className="text-slate-900 text-sm p-0 m-0"
              placeholder="Message channel..."
              placeholderTextColor="#94A3B8"
              value={inputText}
              onChangeText={setInputText}
              multiline
              onSubmitEditing={sendMessage}
            />
          </View>

          <Pressable
            className={`w-11 h-11 rounded-full items-center justify-center mb-0.5 ${
              inputText.trim() && !sending
                ? "bg-blue-600 active:bg-blue-700"
                : "bg-slate-200"
            }`}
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
                color={inputText.trim() ? "#FFFFFF" : "#94A3B8"}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
