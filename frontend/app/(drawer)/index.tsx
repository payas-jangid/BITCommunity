import { useAuth, useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuthenticated } from "@/config/api";
import {
  ANNOUNCEMENT_TAGS,
  AnnouncementTag,
  formatRoleLabel,
  getTagStyle,
} from "@/constants/campus";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";

interface AnnouncementAuthor {
  id?: number;
  name: string;
  role?: string;
  branch?: string;
  avatarUrl?: string | null;
  ClerkId?: string;
}

interface Announcement {
  id: number;
  title: string;
  description: string;
  tag: string;
  eventDate?: string | null;
  eventTime?: string | null;
  createdAt: string;
  authorId?: number;
  author: AnnouncementAuthor;
}

const POST_TAGS: AnnouncementTag[] = [
  "HACKATHON",
  "WORKSHOP",
  "EVENT",
  "PLACEMENT",
  "ACADEMIC",
  "GENERAL",
];

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AnnouncementsScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const authApi = useAuthenticated();
  const router = useRouter();
  const { profile, setAnnouncementCount } = useUserProfile();
  const { isDark, colors } = useTheme();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedTag, setSelectedTag] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);

  const [createVisible, setCreateVisible] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newTag, setNewTag] = useState<AnnouncementTag>("EVENT");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchAnnouncements = useCallback(async () => {
    try {
      setError(null);
      const response = await authApi.get<Announcement[]>("/announcements");
      const list = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(list);
      setAnnouncementCount(list.length);
    } catch (err) {
      console.error("❌ Failed to load campus announcements:", err);
      setError("Could not connect to campus server. Pull down to retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authApi, setAnnouncementCount]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    fetchAnnouncements();
  }, [isLoaded, isSignedIn, fetchAnnouncements]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnnouncements();
  };

  const filteredAnnouncements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      const matchesTag =
        selectedTag === "ALL" ||
        (item.tag || "GENERAL").toUpperCase() === selectedTag;
      if (!matchesTag) return false;
      if (!query) return true;
      return (
        item.title?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.author?.name?.toLowerCase().includes(query)
      );
    });
  }, [announcements, selectedTag, searchQuery]);

  const handleCreateAnnouncement = async () => {
    if (!newTitle.trim() || !newDescription.trim()) {
      Alert.alert(
        "Missing Details",
        "Please enter both a title and a description.",
      );
      return;
    }

    try {
      setSubmitting(true);
      const response = await authApi.post<Announcement>("/announcements", {
        title: newTitle.trim(),
        description: newDescription.trim(),
        tag: newTag,
        eventDate: newEventDate.trim() || undefined,
        eventTime: newEventTime.trim() || undefined,
      });

      const updated = [response.data, ...announcements];
      setAnnouncements(updated);
      setAnnouncementCount(updated.length);

      setCreateVisible(false);
      setNewTitle("");
      setNewDescription("");
      setNewTag("EVENT");
      setNewEventDate("");
      setNewEventTime("");
    } catch (err) {
      console.error("❌ Failed to publish announcement:", err);
      Alert.alert("Error", "Could not publish announcement. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = (item: Announcement) => {
    Alert.alert(
      "Delete Announcement",
      "Are you sure you want to remove this campus post?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingId(item.id);
              await authApi.delete(`/announcements/${item.id}`);
              const updated = announcements.filter((a) => a.id !== item.id);
              setAnnouncements(updated);
              setAnnouncementCount(updated.length);
              setSelectedAnnouncement(null);
            } catch (err) {
              console.error("❌ Failed to delete announcement:", err);
              Alert.alert("Error", "Could not delete this announcement.");
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const canDeleteItem = (item: Announcement | null): boolean => {
    if (!item) return false;
    const isAuthor =
      (item.author?.ClerkId && item.author.ClerkId === user?.id) ||
      (profile?.id && item.authorId === profile.id);
    const isAdmin =
      profile?.role?.toUpperCase() === "CLUB_ADMIN" ||
      profile?.role?.toUpperCase() === "ADMIN";
    return Boolean(isAuthor || isAdmin);
  };

  const renderHeader = () => (
    <View className="mb-3">
      {profile?.branch === "Unassigned" ? (
        <Pressable
          onPress={() => router.push("/profile")}
          style={{
            backgroundColor: isDark ? "rgba(245, 158, 11, 0.14)" : "#FFFBEB",
            borderColor: isDark ? "rgba(245, 158, 11, 0.35)" : "#FDE68A",
          }}
          className="border rounded-2xl p-3.5 mb-3 flex-row items-center justify-between active:opacity-85"
        >
          <View className="flex-row items-center gap-2.5 flex-1 pr-2">
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(245, 158, 11, 0.25)"
                  : "#FEF3C7",
              }}
              className="w-9 h-9 rounded-xl items-center justify-center"
            >
              <Ionicons
                name="school-outline"
                size={18}
                color={isDark ? "#FCD34D" : "#B45309"}
              />
            </View>
            <View className="flex-1">
              <Text
                style={{ color: isDark ? "#FDE68A" : "#78350F" }}
                className="font-bold text-xs"
              >
                Complete your student profile
              </Text>
              <Text
                style={{ color: isDark ? "#FCD34D" : "#B45309" }}
                className="text-[11px] mt-0.5"
              >
                Tap to set your BIT branch & campus role
              </Text>
            </View>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={isDark ? "#FCD34D" : "#B45309"}
          />
        </Pressable>
      ) : null}

      <View className="flex-row gap-2.5 mb-4">
        <Pressable
          onPress={() => router.push("/chatrooms")}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
          className="flex-1 border rounded-2xl p-3.5 flex-row items-center gap-3 shadow-sm active:opacity-85"
        >
          <View
            style={{ backgroundColor: colors.accentSoft }}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            <Ionicons name="chatbubbles" size={20} color={colors.accent} />
          </View>
          <View className="flex-1">
            <Text style={{ color: colors.text }} className="font-bold text-sm">
              Channels
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-[11px]">
              Batch & Branch
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => router.push("/chatbot")}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
          className="flex-1 border rounded-2xl p-3.5 flex-row items-center gap-3 shadow-sm active:opacity-85"
        >
          <View
            style={{
              backgroundColor: isDark ? "rgba(124, 58, 237, 0.18)" : "#F5F3FF",
            }}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            <Ionicons
              name="sparkles"
              size={20}
              color={isDark ? "#A78BFA" : "#7C3AED"}
            />
          </View>
          <View className="flex-1">
            <Text style={{ color: colors.text }} className="font-bold text-sm">
              BIT AI
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-[11px]">
              Study & Code
            </Text>
          </View>
        </Pressable>
      </View>

      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text
            style={{ color: colors.text }}
            className="text-xl font-extrabold"
          >
            Campus Announcements
          </Text>
          <Text
            style={{ color: colors.textMuted }}
            className="text-xs mt-0.5"
          >
            Official club events, workshops & notices
          </Text>
        </View>
        <View
          style={{ backgroundColor: colors.surfaceMuted }}
          className="px-2.5 py-1 rounded-full"
        >
          <Text
            style={{ color: colors.textSecondary }}
            className="font-bold text-xs"
          >
            {filteredAnnouncements.length} posts
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
        }}
        className="flex-row items-center border rounded-2xl px-3.5 h-11 mb-3"
      >
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          placeholder="Search events, clubs, or notices..."
          placeholderTextColor={colors.placeholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={{ color: colors.text }}
          className="flex-1 ml-2.5 text-sm"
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {ANNOUNCEMENT_TAGS.map((tag) => {
          const active = selectedTag === tag;
          const label = tag === "ALL" ? "All Updates" : getTagStyle(tag).label;
          return (
            <Pressable
              key={tag}
              onPress={() => setSelectedTag(tag)}
              style={{
                backgroundColor: active ? colors.accent : colors.surface,
                borderColor: active ? colors.accent : colors.border,
              }}
              className="px-3.5 py-1.5 rounded-full border"
            >
              <Text
                style={{ color: active ? "#FFFFFF" : colors.textSecondary }}
                className="text-xs font-semibold"
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  if (loading) {
    return (
      <View
        style={{ flex: 1, backgroundColor: colors.bg }}
        className="justify-center items-center"
      >
        <ActivityIndicator size="large" color={colors.accent} />
        <Text
          style={{ color: colors.textMuted }}
          className="text-xs font-medium mt-3"
        >
          Loading BIT Mesra feed...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={filteredAnnouncements}
        extraData={isDark}
        style={{ flex: 1, backgroundColor: colors.bg }}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 100,
          flexGrow: 1,
          backgroundColor: colors.bg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
        ListEmptyComponent={
          error ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: isDark ? "rgba(244, 63, 94, 0.35)" : "#FECDD3",
              }}
              className="border rounded-2xl p-6 items-center mt-4"
            >
              <Ionicons
                name="cloud-offline-outline"
                size={32}
                color="#E11D48"
              />
              <Text
                style={{ color: colors.text }}
                className="font-bold text-base mt-2"
              >
                Unable to load feed
              </Text>
              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs text-center mt-1 mb-4"
              >
                {error}
              </Text>
              <Pressable
                onPress={fetchAnnouncements}
                className="bg-blue-600 px-5 py-2.5 rounded-xl"
              >
                <Text className="text-white font-bold text-xs">Try Again</Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
              className="border rounded-2xl p-8 items-center mt-4"
            >
              <Ionicons
                name="megaphone-outline"
                size={34}
                color={colors.textMuted}
              />
              <Text
                style={{ color: colors.text }}
                className="font-bold text-base mt-3"
              >
                No announcements found
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs text-center mt-1"
              >
                {searchQuery || selectedTag !== "ALL"
                  ? "Try clearing your search or switching category filters."
                  : "Be the first to share an update with BIT Mesra."}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const tagStyle = getTagStyle(item.tag);
          const authorInitial =
            item.author?.name?.charAt(0).toUpperCase() || "B";

          return (
            <Pressable
              onPress={() => setSelectedAnnouncement(item)}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
              className="p-4 rounded-2xl mb-3 border shadow-sm active:opacity-90"
            >
              <View className="flex-row justify-between items-center mb-3">
                <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                  {item.author?.avatarUrl ? (
                    <Image
                      source={{ uri: item.author.avatarUrl }}
                      className="w-9 h-9 rounded-full bg-slate-200"
                    />
                  ) : (
                    <View
                      style={{ backgroundColor: colors.accentSoft }}
                      className="w-9 h-9 rounded-full items-center justify-center"
                    >
                      <Text
                        style={{ color: colors.accentText }}
                        className="font-bold text-sm"
                      >
                        {authorInitial}
                      </Text>
                    </View>
                  )}

                  <View className="flex-1">
                    <Text
                      style={{ color: colors.text }}
                      className="font-bold text-xs"
                      numberOfLines={1}
                    >
                      {item.author?.name || "Campus Admin"}
                    </Text>
                    <Text
                      style={{ color: colors.textMuted }}
                      className="text-[11px]"
                    >
                      {formatRoleLabel(item.author?.role)}
                      {item.author?.branch && item.author.branch !== "ALL"
                        ? ` • ${item.author.branch}`
                        : ""}{" "}
                      • {formatRelativeDate(item.createdAt)}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    backgroundColor: tagStyle.bg,
                    borderColor: tagStyle.border,
                  }}
                  className="px-2.5 py-1 rounded-full border"
                >
                  <Text
                    style={{ color: tagStyle.text }}
                    className="text-[10px] font-bold uppercase tracking-wide"
                  >
                    {tagStyle.label}
                  </Text>
                </View>
              </View>

              <Text
                style={{ color: colors.text }}
                className="text-base font-extrabold mb-1.5"
              >
                {item.title}
              </Text>
              <Text
                style={{ color: colors.textSecondary }}
                className="text-sm leading-relaxed"
                numberOfLines={3}
              >
                {item.description}
              </Text>

              {item.eventDate || item.eventTime ? (
                <View
                  style={{ borderTopColor: colors.borderSubtle }}
                  className="flex-row flex-wrap items-center gap-2 mt-3 pt-3 border-t"
                >
                  {item.eventDate ? (
                    <View
                      style={{ backgroundColor: colors.surfaceMuted }}
                      className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg"
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={13}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-[11px] font-semibold"
                      >
                        {item.eventDate}
                      </Text>
                    </View>
                  ) : null}
                  {item.eventTime ? (
                    <View
                      style={{ backgroundColor: colors.surfaceMuted }}
                      className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg"
                    >
                      <Ionicons
                        name="time-outline"
                        size={13}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-[11px] font-semibold"
                      >
                        {item.eventTime}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          );
        }}
      />

      {/* Floating Post Button */}
      <Pressable
        onPress={() => setCreateVisible(true)}
        className="absolute bottom-6 right-6 bg-blue-600 h-14 px-5 rounded-full flex-row items-center gap-2 shadow-lg active:bg-blue-700"
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
        <Text className="text-white font-bold text-sm">Post</Text>
      </Pressable>

      {/* Detail Modal */}
      <Modal
        animationType="slide"
        transparent
        visible={Boolean(selectedAnnouncement)}
        onRequestClose={() => setSelectedAnnouncement(null)}
      >
        <View className="flex-1 justify-end bg-black/55">
          <View
            style={{ backgroundColor: colors.surface }}
            className="rounded-t-3xl p-6 max-h-[85%]"
          >
            {selectedAnnouncement ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="flex-row justify-between items-center mb-4">
                  <View
                    style={{
                      backgroundColor: getTagStyle(selectedAnnouncement.tag).bg,
                      borderColor: getTagStyle(selectedAnnouncement.tag).border,
                    }}
                    className="px-3 py-1 rounded-full border"
                  >
                    <Text
                      style={{
                        color: getTagStyle(selectedAnnouncement.tag).text,
                      }}
                      className="text-xs font-bold uppercase"
                    >
                      {getTagStyle(selectedAnnouncement.tag).label}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setSelectedAnnouncement(null)}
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

                <Text
                  style={{ color: colors.text }}
                  className="text-2xl font-extrabold mb-3"
                >
                  {selectedAnnouncement.title}
                </Text>

                <View
                  style={{ borderBottomColor: colors.borderSubtle }}
                  className="flex-row items-center gap-2.5 mb-4 pb-4 border-b"
                >
                  <View
                    style={{ backgroundColor: colors.accentSoft }}
                    className="w-10 h-10 rounded-full items-center justify-center"
                  >
                    <Text
                      style={{ color: colors.accentText }}
                      className="font-bold text-sm"
                    >
                      {selectedAnnouncement.author?.name
                        ?.charAt(0)
                        .toUpperCase() || "B"}
                    </Text>
                  </View>
                  <View>
                    <Text
                      style={{ color: colors.text }}
                      className="font-bold text-sm"
                    >
                      {selectedAnnouncement.author?.name || "Campus Admin"}
                    </Text>
                    <Text style={{ color: colors.textMuted }} className="text-xs">
                      {formatRoleLabel(selectedAnnouncement.author?.role)} •{" "}
                      {new Date(
                        selectedAnnouncement.createdAt,
                      ).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-base leading-relaxed mb-5"
                >
                  {selectedAnnouncement.description}
                </Text>

                {selectedAnnouncement.eventDate ||
                selectedAnnouncement.eventTime ? (
                  <View
                    style={{
                      backgroundColor: colors.bg,
                      borderColor: colors.border,
                    }}
                    className="border rounded-2xl p-4 gap-2 mb-5"
                  >
                    <Text
                      style={{ color: colors.textMuted }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      Event Schedule
                    </Text>
                    {selectedAnnouncement.eventDate ? (
                      <View className="flex-row items-center gap-2">
                        <Ionicons
                          name="calendar-outline"
                          size={16}
                          color={colors.accent}
                        />
                        <Text
                          style={{ color: colors.text }}
                          className="text-sm font-semibold"
                        >
                          {selectedAnnouncement.eventDate}
                        </Text>
                      </View>
                    ) : null}
                    {selectedAnnouncement.eventTime ? (
                      <View className="flex-row items-center gap-2">
                        <Ionicons
                          name="time-outline"
                          size={16}
                          color={colors.accent}
                        />
                        <Text
                          style={{ color: colors.text }}
                          className="text-sm font-semibold"
                        >
                          {selectedAnnouncement.eventTime}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {canDeleteItem(selectedAnnouncement) ? (
                  <Pressable
                    onPress={() =>
                      handleDeleteAnnouncement(selectedAnnouncement)
                    }
                    disabled={deletingId === selectedAnnouncement.id}
                    style={{
                      backgroundColor: isDark
                        ? "rgba(244, 63, 94, 0.14)"
                        : "#FFF1F2",
                      borderColor: isDark
                        ? "rgba(244, 63, 94, 0.35)"
                        : "#FECDD3",
                    }}
                    className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl border active:opacity-80"
                  >
                    {deletingId === selectedAnnouncement.id ? (
                      <ActivityIndicator size="small" color="#E11D48" />
                    ) : (
                      <>
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={isDark ? "#FB7185" : "#E11D48"}
                        />
                        <Text
                          style={{ color: isDark ? "#FDA4AF" : "#E11D48" }}
                          className="font-bold text-sm"
                        >
                          Delete Announcement
                        </Text>
                      </>
                    )}
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Create Announcement Modal */}
      <Modal
        animationType="slide"
        transparent
        visible={createVisible}
        onRequestClose={() => setCreateVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/55"
        >
          <View
            style={{ backgroundColor: colors.surface }}
            className="rounded-t-3xl p-6 max-h-[90%]"
          >
            <ScrollView keyboardShouldPersistTaps="handled">
              <View className="flex-row justify-between items-center mb-5">
                <View>
                  <Text
                    style={{ color: colors.text }}
                    className="text-xl font-extrabold"
                  >
                    New Announcement
                  </Text>
                  <Text
                    style={{ color: colors.textMuted }}
                    className="text-xs mt-0.5"
                  >
                    Share an event, notice, or club update
                  </Text>
                </View>
                <Pressable
                  onPress={() => setCreateVisible(false)}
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

              <Text
                style={{ color: colors.textMuted }}
                className="text-xs font-bold uppercase tracking-wider mb-2"
              >
                Category
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, marginBottom: 16 }}
              >
                {POST_TAGS.map((tag) => {
                  const selected = newTag === tag;
                  return (
                    <Pressable
                      key={tag}
                      onPress={() => setNewTag(tag)}
                      style={{
                        backgroundColor: selected
                          ? colors.accent
                          : colors.inputBg,
                        borderColor: selected ? colors.accent : colors.border,
                      }}
                      className="px-3.5 py-2 rounded-xl border"
                    >
                      <Text
                        style={{
                          color: selected ? "#FFFFFF" : colors.textSecondary,
                        }}
                        className="text-xs font-bold"
                      >
                        {getTagStyle(tag).label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text
                style={{ color: colors.textMuted }}
                className="text-xs font-bold uppercase tracking-wider mb-1.5"
              >
                Title
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                }}
                className="border p-3.5 rounded-xl mb-4 text-sm"
                placeholder="e.g., IEEE Robotics Orientation Session"
                placeholderTextColor={colors.placeholder}
                value={newTitle}
                onChangeText={setNewTitle}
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
                className="border p-3.5 rounded-xl mb-4 text-sm min-h-[100px]"
                placeholder="Share details, eligibility, venue, or registration steps..."
                placeholderTextColor={colors.placeholder}
                value={newDescription}
                onChangeText={setNewDescription}
                multiline
                textAlignVertical="top"
              />

              <View className="flex-row gap-3 mb-6">
                <View className="flex-1">
                  <Text
                    style={{ color: colors.textMuted }}
                    className="text-xs font-bold uppercase tracking-wider mb-1.5"
                  >
                    Event Date (Optional)
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    }}
                    className="border p-3 rounded-xl text-sm"
                    placeholder="e.g., Aug 20, 2026"
                    placeholderTextColor={colors.placeholder}
                    value={newEventDate}
                    onChangeText={setNewEventDate}
                  />
                </View>
                <View className="flex-1">
                  <Text
                    style={{ color: colors.textMuted }}
                    className="text-xs font-bold uppercase tracking-wider mb-1.5"
                  >
                    Time / Venue
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    }}
                    className="border p-3 rounded-xl text-sm"
                    placeholder="5:00 PM • LH-1"
                    placeholderTextColor={colors.placeholder}
                    value={newEventTime}
                    onChangeText={setNewEventTime}
                  />
                </View>
              </View>

              <Pressable
                onPress={handleCreateAnnouncement}
                disabled={
                  !newTitle.trim() || !newDescription.trim() || submitting
                }
                style={{
                  backgroundColor:
                    newTitle.trim() && newDescription.trim()
                      ? colors.accent
                      : colors.surfaceMuted,
                }}
                className="py-3.5 rounded-2xl items-center justify-center"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text
                    style={{
                      color:
                        newTitle.trim() && newDescription.trim()
                          ? "#FFFFFF"
                          : colors.textMuted,
                    }}
                    className="font-bold text-sm"
                  >
                    Publish to Campus Feed
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
