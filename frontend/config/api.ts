import { AxiosInstance, create as createAxios } from "axios";
import Constants from "expo-constants";
import { useAuth } from "@clerk/expo";
import { useMemo, useRef } from "react";
import { Platform } from "react-native";

function resolveServerOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host) {
      return `http://${host}:5000`;
    }
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:5000";
  }

  return "http://localhost:5000";
}

export const SERVER_URL = resolveServerOrigin();
export const BASE_URL = `${SERVER_URL}/api`;
export const SOCKET_URL = SERVER_URL;

const api = createAxios({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function useAuthenticated(): AxiosInstance {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  return useMemo(() => {
    const instance = createAxios({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    instance.interceptors.request.use(
      async (config) => {
        try {
          const token = await getTokenRef.current();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error("❌ Failed to attach Clerk session token:", error);
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    return instance;
  }, []);
}

export default api;
