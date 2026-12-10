import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth, useUser } from "@clerk/expo";
import { useAuthenticated } from "@/config/api";

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  ClerkId: string;
  avatarUrl: string | null;
  branch: string;
  role: string;
  createdAt: string;
  _count?: {
    messages: number;
    announcements: number;
  };
}

interface UserProfileContextValue {
  profile: UserProfile | null;
  loadingProfile: boolean;
  refreshProfile: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  announcementCount: number;
  setAnnouncementCount: React.Dispatch<React.SetStateAction<number>>;
}

const UserProfileContext = createContext<UserProfileContextValue>({
  profile: null,
  loadingProfile: false,
  refreshProfile: async () => {},
  setProfile: () => {},
  announcementCount: 0,
  setAnnouncementCount: () => {},
});

export function UserProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const authApi = useAuthenticated();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [announcementCount, setAnnouncementCount] = useState(0);

  const refreshProfile = useCallback(async () => {
    if (!isLoaded || !isSignedIn || !user?.id) {
      setProfile(null);
      return;
    }

    setLoadingProfile(true);
    try {
      const response = await authApi.get<UserProfile>("/users/me");
      if (response.data) {
        setProfile(response.data);
      }
    } catch (error) {
      console.log("Unable to load synced campus profile:", error);
    } finally {
      setLoadingProfile(false);
    }
  }, [authApi, isLoaded, isSignedIn, user?.id]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setProfile(null);
      return;
    }
    refreshProfile();
  }, [isLoaded, isSignedIn, refreshProfile]);

  return (
    <UserProfileContext.Provider
      value={{
        profile,
        loadingProfile,
        refreshProfile,
        setProfile,
        announcementCount,
        setAnnouncementCount,
      }}
    >
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  return useContext(UserProfileContext);
}
