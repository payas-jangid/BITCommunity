import { useAuth, useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuthenticated } from "@/config/api";
import {
  BIT_BRANCHES,
  CAMPUS_ROLES,
  formatRoleLabel,
} from "@/constants/campus";
import { useTheme } from "@/context/ThemeContext";
import { UserProfile, useUserProfile } from "@/context/UserProfileContext";
import { pickAndUploadImage } from "@/utils/cloudinary";

export default function ProfileScreen() {
  const authApi = useAuthenticated();
  const { user } = useUser();
  const { signOut } = useAuth();
  const { profile, loadingProfile, refreshProfile, setProfile } =
    useUserProfile();
  const { isDark, colors, toggleTheme } = useTheme();

  const [editMode, setEditMode] = useState(false);
  const [changedName, setChangedName] = useState("");
  const [branch, setBranch] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile && !editMode) {
      setAvatar(profile.avatarUrl || null);
    }
  }, [profile, editMode]);

  const enterEditMode = () => {
    setChangedName(profile?.name || user?.fullName || "");
    setBranch(
      profile?.branch && profile.branch !== "Unassigned" ? profile.branch : "",
    );
    setRole(profile?.role || "STUDENT");
    setAvatar(profile?.avatarUrl || null);
    setEditMode(true);
  };

  const cancelChanges = () => {
    setChangedName("");
    setBranch("");
    setRole("STUDENT");
    setAvatar(profile?.avatarUrl || null);
    setEditMode(false);
  };

  const handlePickImage = async () => {
    setIsUploading(true);
    try {
      const imageUrl = await pickAndUploadImage();
      if (imageUrl) {
        setAvatar(imageUrl);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const saveChanges = async () => {
    if (!user?.id) return;
    if (!changedName.trim()) {
      Alert.alert("Name Required", "Please enter your display name.");
      return;
    }

    try {
      setIsSaving(true);
      const response = await authApi.post<UserProfile>(
        `/users/${user.id}/update`,
        {
          IncomingName: changedName.trim(),
          branchName: branch.trim() || "Unassigned",
          roleName: role || "STUDENT",
          avatarUrl: avatar,
        },
      );

      if (response.data) {
        setProfile(response.data);
      } else {
        await refreshProfile();
      }

      setEditMode(false);
    } catch (error) {
      console.error("❌ Failed to update profile:", error);
      Alert.alert(
        "Update Failed",
        "Could not save your profile changes. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Sign out of BIT Community on this device?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => signOut() },
    ]);
  };

  const displayName =
    profile?.name?.trim() || user?.fullName?.trim() || "BIT Student";
  const displayEmail =
    profile?.email ||
    user?.primaryEmailAddress?.emailAddress ||
    "Campus Member";
  const displayBranch = profile?.branch || "Unassigned";
  const displayRole = formatRoleLabel(profile?.role);
  const displayAvatar = avatar || profile?.avatarUrl || user?.imageUrl || null;
  const initial = displayName.charAt(0).toUpperCase() || "B";
  const joinedLabel = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : "2026";

  if (loadingProfile && !profile) {
    return (
      <View
        style={{ backgroundColor: colors.bg }}
        className="flex-1 justify-center items-center"
      >
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={{ color: colors.textMuted }} className="text-xs mt-3">
          Loading student profile...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Profile Hero Card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
          className="border rounded-3xl p-6 items-center shadow-sm mb-4"
        >
          <View className="relative mb-3">
            {displayAvatar ? (
              <Image
                source={{ uri: displayAvatar }}
                style={{ borderColor: colors.accentBorder }}
                className="w-24 h-24 rounded-full bg-slate-200 border-2"
              />
            ) : (
              <View className="w-24 h-24 rounded-full bg-blue-600 items-center justify-center">
                <Text className="text-white font-extrabold text-3xl">
                  {initial}
                </Text>
              </View>
            )}

            {editMode ? (
              <TouchableOpacity
                onPress={handlePickImage}
                disabled={isUploading}
                style={{ borderColor: colors.surface }}
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-slate-900 border-2 items-center justify-center"
              >
                {isUploading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            ) : null}
          </View>

          <Text
            style={{ color: colors.text }}
            className="text-xl font-extrabold"
          >
            {displayName}
          </Text>
          <Text style={{ color: colors.textMuted }} className="text-xs mt-0.5">
            {displayEmail}
          </Text>

          <View className="flex-row items-center gap-2 mt-3">
            <View
              style={{
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
              }}
              className="border px-3 py-1 rounded-full"
            >
              <Text
                style={{ color: colors.accentText }}
                className="font-bold text-xs"
              >
                {displayBranch === "Unassigned"
                  ? "Branch Not Set"
                  : displayBranch}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(16, 185, 129, 0.16)"
                  : "#ECFDF5",
                borderColor: isDark
                  ? "rgba(16, 185, 129, 0.35)"
                  : "#A7F3D0",
              }}
              className="border px-3 py-1 rounded-full"
            >
              <Text
                style={{ color: isDark ? "#6EE7B7" : "#047857" }}
                className="font-bold text-xs"
              >
                {displayRole}
              </Text>
            </View>
          </View>

          {/* Activity Stats */}
          <View
            style={{ borderTopColor: colors.borderSubtle }}
            className="flex-row w-full mt-5 pt-4 border-t"
          >
            <View className="flex-1 items-center">
              <Text
                style={{ color: colors.text }}
                className="font-extrabold text-lg"
              >
                {profile?._count?.messages ?? 0}
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-[11px] font-medium"
              >
                Messages
              </Text>
            </View>
            <View
              style={{ backgroundColor: colors.border }}
              className="w-[1px]"
            />
            <View className="flex-1 items-center">
              <Text
                style={{ color: colors.text }}
                className="font-extrabold text-lg"
              >
                {profile?._count?.announcements ?? 0}
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-[11px] font-medium"
              >
                Posts
              </Text>
            </View>
            <View
              style={{ backgroundColor: colors.border }}
              className="w-[1px]"
            />
            <View className="flex-1 items-center">
              <Text
                style={{ color: colors.text }}
                className="font-extrabold text-lg"
              >
                {joinedLabel}
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-[11px] font-medium"
              >
                Joined
              </Text>
            </View>
          </View>
        </View>

        {/* Details / Edit Form */}
        {!editMode ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
            className="border rounded-3xl p-5 shadow-sm mb-4"
          >
            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-3"
            >
              Student Details
            </Text>

            <View
              style={{ borderBottomColor: colors.borderSubtle }}
              className="py-3 border-b flex-row justify-between items-center"
            >
              <Text style={{ color: colors.textSecondary }} className="text-sm">
                Full Name
              </Text>
              <Text
                style={{ color: colors.text }}
                className="font-bold text-sm"
              >
                {displayName}
              </Text>
            </View>

            <View
              style={{ borderBottomColor: colors.borderSubtle }}
              className="py-3 border-b flex-row justify-between items-center"
            >
              <Text style={{ color: colors.textSecondary }} className="text-sm">
                Branch
              </Text>
              <Text
                style={{ color: colors.text }}
                className="font-bold text-sm"
              >
                {displayBranch}
              </Text>
            </View>

            <View className="py-3 flex-row justify-between items-center">
              <Text style={{ color: colors.textSecondary }} className="text-sm">
                Campus Role
              </Text>
              <Text
                style={{ color: colors.text }}
                className="font-bold text-sm"
              >
                {displayRole}
              </Text>
            </View>

            <Pressable
              onPress={enterEditMode}
              className="mt-4 h-12 rounded-2xl bg-blue-600 flex-row items-center justify-center gap-2 active:bg-blue-700"
            >
              <Ionicons name="create-outline" size={18} color="#FFFFFF" />
              <Text className="text-white font-bold text-sm">Edit Profile</Text>
            </Pressable>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
            className="border rounded-3xl p-5 shadow-sm mb-4"
          >
            <Text
              style={{ color: colors.text }}
              className="text-base font-extrabold mb-4"
            >
              Update Campus Profile
            </Text>

            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-1.5"
            >
              Display Name
            </Text>
            <TextInput
              placeholder="Enter your full name"
              placeholderTextColor={colors.placeholder}
              value={changedName}
              onChangeText={setChangedName}
              style={{
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                color: colors.text,
              }}
              className="border rounded-xl px-4 py-3 text-sm mb-4"
            />

            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-2"
            >
              Branch / Department
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-3">
              {BIT_BRANCHES.map((item) => {
                const selected = branch.toUpperCase() === item.toUpperCase();
                return (
                  <Pressable
                    key={item}
                    onPress={() => setBranch(item)}
                    style={{
                      backgroundColor: selected
                        ? colors.accent
                        : colors.inputBg,
                      borderColor: selected ? colors.accent : colors.border,
                    }}
                    className="px-3 py-1.5 rounded-xl border"
                  >
                    <Text
                      style={{
                        color: selected ? "#FFFFFF" : colors.textSecondary,
                      }}
                      className="text-xs font-bold"
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              placeholder="Or type custom branch (e.g., CSE, ECE)..."
              placeholderTextColor={colors.placeholder}
              value={branch}
              onChangeText={setBranch}
              style={{
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                color: colors.text,
              }}
              className="border rounded-xl px-4 py-3 text-sm mb-4"
            />

            <Text
              style={{ color: colors.textMuted }}
              className="text-xs font-bold uppercase tracking-wider mb-2"
            >
              Campus Role
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-6">
              {CAMPUS_ROLES.map((item) => {
                const selected =
                  role.toUpperCase() === item.value.toUpperCase();
                return (
                  <Pressable
                    key={item.value}
                    onPress={() => setRole(item.value)}
                    style={{
                      backgroundColor: selected
                        ? isDark
                          ? "#3B82F6"
                          : "#0F172A"
                        : colors.inputBg,
                      borderColor: selected
                        ? isDark
                          ? "#3B82F6"
                          : "#0F172A"
                        : colors.border,
                    }}
                    className="px-3.5 py-2 rounded-xl border"
                  >
                    <Text
                      style={{
                        color: selected ? "#FFFFFF" : colors.textSecondary,
                      }}
                      className="text-xs font-bold"
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={cancelChanges}
                disabled={isSaving}
                style={{
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                }}
                className="flex-1 h-12 rounded-2xl border items-center justify-center active:opacity-80"
              >
                <Text
                  style={{ color: colors.textSecondary }}
                  className="font-bold text-sm"
                >
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={saveChanges}
                disabled={isSaving}
                className="flex-1 h-12 rounded-2xl bg-blue-600 items-center justify-center active:bg-blue-700"
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="text-white font-bold text-sm">
                    Save Changes
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}

        {/* Appearance Card */}
        <Pressable
          onPress={toggleTheme}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
          className="border rounded-2xl px-5 py-4 flex-row items-center justify-between mb-4 active:opacity-85"
        >
          <View className="flex-row items-center gap-3">
            <View
              style={{ backgroundColor: colors.surfaceMuted }}
              className="w-10 h-10 rounded-xl items-center justify-center"
            >
              <Ionicons
                name={isDark ? "moon" : "sunny"}
                size={20}
                color={isDark ? "#FBBF24" : "#F59E0B"}
              />
            </View>
            <View>
              <Text
                style={{ color: colors.text }}
                className="font-bold text-sm"
              >
                App Appearance
              </Text>
              <Text style={{ color: colors.textMuted }} className="text-xs">
                {isDark ? "Dark theme enabled" : "Light theme enabled"}
              </Text>
            </View>
          </View>

          <View
            style={{
              backgroundColor: colors.accentSoft,
              borderColor: colors.accentBorder,
            }}
            className="border px-3 py-1.5 rounded-full"
          >
            <Text
              style={{ color: colors.accentText }}
              className="font-bold text-xs"
            >
              Switch to {isDark ? "Light" : "Dark"}
            </Text>
          </View>
        </Pressable>

        {/* Sign Out Card */}
        <TouchableOpacity
          onPress={handleSignOut}
          style={{
            backgroundColor: isDark ? "rgba(244, 63, 94, 0.12)" : "#FFFFFF",
            borderColor: isDark ? "rgba(244, 63, 94, 0.35)" : "#FECDD3",
          }}
          className="border rounded-2xl px-5 py-4 flex-row items-center justify-center gap-2 active:opacity-80"
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color={isDark ? "#FB7185" : "#E11D48"}
          />
          <Text
            style={{ color: isDark ? "#FDA4AF" : "#E11D48" }}
            className="font-bold text-sm"
          >
            Sign Out
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
