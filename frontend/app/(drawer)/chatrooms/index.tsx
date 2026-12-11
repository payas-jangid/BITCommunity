import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { io } from "socket.io-client";
import ChatRoomCard, { ChatRoomSummary } from "@/components/ChatRoomCard";
import { SOCKET_URL, useAuthenticated } from "@/config/api";
import { useTheme } from "@/context/ThemeContext";

export default function ChatRooms() {
  const { isLoaded, isSignedIn } = useAuth();
  const authApi = useAuthenticated();
  const router = useRouter();
  const { isDark, colors } = useTheme();

  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchChatRooms = useCallback(async () => {
    try {
      setError(false);
      const response = await authApi.get<ChatRoomSummary[]>("/chatrooms");
      setRooms(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch chatrooms:", err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authApi]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    fetchChatRooms();
  }, [isLoaded, isSignedIn, fetchChatRooms]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("room_created", (createdRoom: ChatRoomSummary) => {
      setRooms((prev) => {
        if (prev.some((r) => r.id === createdRoom.id)) return prev;
        return [createdRoom, ...prev];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [isLoaded, isSignedIn]);

  const filteredRooms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rooms;
    return rooms.filter(
      (room) =>
        room.name?.toLowerCase().includes(query) ||
        room.description?.toLowerCase().includes(query),
    );
  }, [rooms, searchQuery]);

  const handleCreateRoom = async () => {
    setCreateError(null);
    if (!newRoomName.trim()) {
      setCreateError("Please enter a channel name.");
      return;
    }

    try {
      setCreating(true);
      const response = await authApi.post<ChatRoomSummary>("/chatrooms", {
        roomName: newRoomName.trim(),
        description: newRoomDesc.trim(),
      });

      setRooms((prevRooms) => {
        if (prevRooms.some((r) => r.id === response.data.id)) return prevRooms;
        return [response.data, ...prevRooms];
      });

      setModalVisible(false);
      setNewRoomDesc("");
      setNewRoomName("");
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setCreateError(
        apiErr.response?.data?.error || "Could not create channel right now.",
      );
    } finally {
      setCreating(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchChatRooms();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{ backgroundColor: colors.bg }}
        className="px-4 pt-4 pb-2"
      >
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text
              style={{ color: colors.text }}
              className="text-xl font-extrabold"
            >
              Campus Chat Channels
            </Text>
            <Text
              style={{ color: colors.textMuted }}
              className="text-xs mt-0.5"
            >
              Connect in real time by batch, branch, or interest
            </Text>
          </View>
          <View
            style={{
              backgroundColor: colors.accentSoft,
              borderColor: colors.accentBorder,
            }}
            className="border px-2.5 py-1 rounded-full"
          >
            <Text
              style={{ color: colors.accentText }}
              className="font-bold text-xs"
            >
              {rooms.length} rooms
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
          className="flex-row items-center border rounded-2xl px-3.5 h-12"
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            placeholder="Search channels (e.g. k24, cse, hackathons)..."
            placeholderTextColor={colors.placeholder}
            style={{ color: colors.text }}
            className="flex-1 ml-2.5 text-sm"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} className="p-1">
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={colors.accent} />
          <Text
            style={{ color: colors.textMuted }}
            className="text-xs font-medium mt-3"
          >
            Loading campus channels...
          </Text>
        </View>
      ) : error ? (
        <View className="flex-1 justify-center items-center px-6">
          <Ionicons name="cloud-offline-outline" size={36} color="#E11D48" />
          <Text
            style={{ color: colors.text }}
            className="font-bold text-base mt-3"
          >
            Server Unreachable
          </Text>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-center mt-1 mb-4"
          >
            Make sure the backend server is running and reachable.
          </Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              fetchChatRooms();
            }}
            className="bg-blue-600 px-5 py-2.5 rounded-xl"
          >
            <Text className="text-white font-bold text-xs">Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredRooms}
          extraData={isDark}
          style={{ flex: 1, backgroundColor: colors.bg }}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ChatRoomCard
              room={item}
              onPress={() => router.push(`/chatrooms/${item.id}`)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.accent]}
              tintColor={colors.accent}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 100,
            flexGrow: 1,
            backgroundColor: colors.bg,
          }}
          ListEmptyComponent={
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
              className="border rounded-2xl p-8 items-center mt-4"
            >
              <Ionicons
                name="chatbubbles-outline"
                size={34}
                color={colors.textMuted}
              />
              <Text
                style={{ color: colors.text }}
                className="font-bold text-base mt-3"
              >
                No channels match
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs text-center mt-1"
              >
                {searchQuery
                  ? "Try a different keyword or create this channel yourself!"
                  : "Create the first campus channel to start chatting."}
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        className="absolute bottom-6 right-6 bg-blue-600 h-14 px-5 rounded-full flex-row items-center gap-2 shadow-lg active:bg-blue-700"
        onPress={() => {
          setCreateError(null);
          setModalVisible(true);
        }}
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
        <Text className="text-white font-bold text-sm">New Channel</Text>
      </Pressable>

      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/55"
        >
          <View
            style={{ backgroundColor: colors.surface }}
            className="rounded-t-3xl p-6"
          >
            <View className="flex-row justify-between items-center mb-5">
              <View>
                <Text
                  style={{ color: colors.text }}
                  className="text-xl font-extrabold"
                >
                  Create New Channel
                </Text>
                <Text
                  style={{ color: colors.textMuted }}
                  className="text-xs mt-0.5"
                >
                  Open a discussion room for your batch, club, or topic
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={{ backgroundColor: colors.surfaceMuted }}
                className="w-9 h-9 rounded-full items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            {createError ? (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-4 flex-row items-center gap-2">
                <Ionicons name="alert-circle" size={16} color="#E11D48" />
                <Text className="text-rose-700 text-xs font-medium flex-1">
                  {createError}
                </Text>
              </View>
            ) : null}

            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-1.5"
            >
              Channel Name
            </Text>
            <TextInput
              style={{
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                color: colors.text,
              }}
              className="border p-3.5 rounded-xl mb-4 text-sm"
              placeholder="e.g., coding-club or k25-hostel"
              placeholderTextColor={colors.placeholder}
              value={newRoomName}
              onChangeText={setNewRoomName}
              autoCapitalize="none"
            />

            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-1.5"
            >
              Description
            </Text>
            <TextInput
              style={{
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                color: colors.text,
              }}
              className="border p-3.5 rounded-xl mb-6 text-sm min-h-[84px]"
              placeholder="What are BIT students discussing here?"
              placeholderTextColor={colors.placeholder}
              value={newRoomDesc}
              onChangeText={setNewRoomDesc}
              multiline
              textAlignVertical="top"
            />

            <Pressable
              style={{
                backgroundColor: newRoomName.trim()
                  ? colors.accent
                  : colors.surfaceMuted,
              }}
              className="w-full py-3.5 rounded-2xl items-center justify-center mb-2"
              onPress={handleCreateRoom}
              disabled={!newRoomName.trim() || creating}
            >
              {creating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text
                  style={{
                    color: newRoomName.trim() ? "#FFFFFF" : colors.textMuted,
                  }}
                  className="font-bold text-sm"
                >
                  Create Channel
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
