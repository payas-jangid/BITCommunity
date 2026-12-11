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
import { UserProfile, useUserProfile } from "@/context/UserProfileContext";
import { pickAndUploadImage } from "@/utils/cloudinary";

export default function ProfileScreen() {
  const authApi = useAuthenticated();
  const { user } = useUser();
  const { signOut } = useAuth();
  const { profile, loadingProfile, refreshProfile, setProfile } =
    useUserProfile();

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
      <View className="flex-1 justify-center items-center bg-slate-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="text-slate-400 text-xs mt-3">
          Loading student profile...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#F8FAFC" }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Profile Hero Card */}
        <View className="bg-white border border-slate-200 rounded-3xl p-6 items-center shadow-sm mb-4">
          <View className="relative mb-3">
            {displayAvatar ? (
              <Image
                source={{ uri: displayAvatar }}
                className="w-24 h-24 rounded-full bg-slate-200 border-2 border-blue-100"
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
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-slate-900 border-2 border-white items-center justify-center"
              >
                {isUploading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            ) : null}
          </View>

          <Text className="text-xl font-extrabold text-slate-900">
            {displayName}
          </Text>
          <Text className="text-slate-400 text-xs mt-0.5">{displayEmail}</Text>

          <View className="flex-row items-center gap-2 mt-3">
            <View className="bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              <Text className="text-blue-700 font-bold text-xs">
                {displayBranch === "Unassigned"
                  ? "Branch Not Set"
                  : displayBranch}
              </Text>
            </View>
            <View className="bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <Text className="text-emerald-700 font-bold text-xs">
                {displayRole}
              </Text>
            </View>
          </View>

          {/* Activity Stats */}
          <View className="flex-row w-full mt-5 pt-4 border-t border-slate-100">
            <View className="flex-1 items-center">
              <Text className="text-slate-900 font-extrabold text-lg">
                {profile?._count?.messages ?? 0}
              </Text>
              <Text className="text-slate-400 text-[11px] font-medium">
                Messages
              </Text>
            </View>
            <View className="w-[1px] bg-slate-200" />
            <View className="flex-1 items-center">
              <Text className="text-slate-900 font-extrabold text-lg">
                {profile?._count?.announcements ?? 0}
              </Text>
              <Text className="text-slate-400 text-[11px] font-medium">
                Posts
              </Text>
            </View>
            <View className="w-[1px] bg-slate-200" />
            <View className="flex-1 items-center">
              <Text className="text-slate-900 font-extrabold text-lg">
                {joinedLabel}
              </Text>
              <Text className="text-slate-400 text-[11px] font-medium">
                Joined
              </Text>
            </View>
          </View>
        </View>

        {/* Details / Edit Form */}
        {!editMode ? (
          <View className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm mb-4">
            <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Student Details
            </Text>

            <View className="py-3 border-b border-slate-100 flex-row justify-between items-center">
              <Text className="text-slate-500 text-sm">Full Name</Text>
              <Text className="text-slate-900 font-bold text-sm">
                {displayName}
              </Text>
            </View>

            <View className="py-3 border-b border-slate-100 flex-row justify-between items-center">
              <Text className="text-slate-500 text-sm">Branch</Text>
              <Text className="text-slate-900 font-bold text-sm">
                {displayBranch}
              </Text>
            </View>

            <View className="py-3 flex-row justify-between items-center">
              <Text className="text-slate-500 text-sm">Campus Role</Text>
              <Text className="text-slate-900 font-bold text-sm">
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
          <View className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm mb-4">
            <Text className="text-base font-extrabold text-slate-900 mb-4">
              Update Campus Profile
            </Text>

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Display Name
            </Text>
            <TextInput
              placeholder="Enter your full name"
              placeholderTextColor="#94A3B8"
              value={changedName}
              onChangeText={setChangedName}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm mb-4"
            />

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Branch / Department
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-3">
              {BIT_BRANCHES.map((item) => {
                const selected = branch.toUpperCase() === item.toUpperCase();
                return (
                  <Pressable
                    key={item}
                    onPress={() => setBranch(item)}
                    className={`px-3 py-1.5 rounded-xl border ${
                      selected
                        ? "bg-blue-600 border-blue-600"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selected ? "text-white" : "text-slate-700"
                      }`}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              placeholder="Or type custom branch (e.g., CSE, ECE)..."
              placeholderTextColor="#94A3B8"
              value={branch}
              onChangeText={setBranch}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm mb-4"
            />

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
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
                    className={`px-3.5 py-2 rounded-xl border ${
                      selected
                        ? "bg-slate-900 border-slate-900"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selected ? "text-white" : "text-slate-700"
                      }`}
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
                className="flex-1 h-12 rounded-2xl bg-slate-100 border border-slate-200 items-center justify-center active:bg-slate-200"
              >
                <Text className="text-slate-700 font-bold text-sm">Cancel</Text>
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

        {/* Sign Out Card */}
        <TouchableOpacity
          onPress={handleSignOut}
          className="bg-white border border-rose-200 rounded-2xl px-5 py-4 flex-row items-center justify-center gap-2 active:bg-rose-50"
        >
          <Ionicons name="log-out-outline" size={20} color="#E11D48" />
          <Text className="text-rose-600 font-bold text-sm">Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
