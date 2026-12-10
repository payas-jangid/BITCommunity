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

export default function ChatRooms() {
  const { isLoaded, isSignedIn } = useAuth();
  const authApi = useAuthenticated();
  const router = useRouter();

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
    <View className="flex-1 bg-slate-50">
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-xl font-extrabold text-slate-900">
              Campus Chat Channels
            </Text>
            <Text className="text-slate-400 text-xs mt-0.5">
              Connect in real time by batch, branch, or interest
            </Text>
          </View>
          <View className="bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
            <Text className="text-blue-700 font-bold text-xs">
              {rooms.length} rooms
            </Text>
          </View>
        </View>

        <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 h-12">
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            placeholder="Search channels (e.g. k24, cse, hackathons)..."
            placeholderTextColor="#94A3B8"
            className="flex-1 ml-2.5 text-slate-800 text-sm"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} className="p-1">
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#2563EB" />
          <Text className="text-slate-400 text-xs font-medium mt-3">
            Loading campus channels...
          </Text>
        </View>
      ) : error ? (
        <View className="flex-1 justify-center items-center px-6">
          <Ionicons name="cloud-offline-outline" size={36} color="#E11D48" />
          <Text className="text-slate-900 font-bold text-base mt-3">
            Server Unreachable
          </Text>
          <Text className="text-slate-500 text-xs text-center mt-1 mb-4">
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
              colors={["#2563EB"]}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 100,
          }}
          ListEmptyComponent={
            <View className="bg-white border border-slate-200 rounded-2xl p-8 items-center mt-4">
              <Ionicons name="chatbubbles-outline" size={34} color="#94A3B8" />
              <Text className="text-slate-800 font-bold text-base mt-3">
                No channels match
              </Text>
              <Text className="text-slate-400 text-xs text-center mt-1">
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
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-end bg-black/45"
        >
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row justify-between items-center mb-5">
              <View>
                <Text className="text-xl font-extrabold text-slate-900">
                  Create New Channel
                </Text>
                <Text className="text-slate-400 text-xs mt-0.5">
                  Open a discussion room for your batch, club, or topic
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#475569" />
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

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Channel Name
            </Text>
            <TextInput
              className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl mb-4 text-slate-900 text-sm"
              placeholder="e.g., coding-club or k25-hostel"
              placeholderTextColor="#94A3B8"
              value={newRoomName}
              onChangeText={setNewRoomName}
              autoCapitalize="none"
            />

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Description
            </Text>
            <TextInput
              className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl mb-6 text-slate-900 text-sm min-h-[84px]"
              placeholder="What are BIT students discussing here?"
              placeholderTextColor="#94A3B8"
              value={newRoomDesc}
              onChangeText={setNewRoomDesc}
              multiline
              textAlignVertical="top"
            />

            <Pressable
              className={`w-full py-3.5 rounded-2xl items-center justify-center mb-2 ${
                newRoomName.trim()
                  ? "bg-blue-600 active:bg-blue-700"
                  : "bg-slate-300"
              }`}
              onPress={handleCreateRoom}
              disabled={!newRoomName.trim() || creating}
            >
              {creating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white font-bold text-sm">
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
