import { Ionicons } from "@expo/vector-icons";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from "@react-navigation/native";
import { Drawer } from "expo-router/drawer";
import { useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import CustomDrawerContent from "@/components/CustomDrawerContent";
import ModernHeader from "@/components/modernHeader";
import { useTheme } from "@/context/ThemeContext";

export default function DrawerLayout() {
  const { isDark, colors } = useTheme();

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [isDark, colors]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <GestureHandlerRootView
        style={{ flex: 1, backgroundColor: colors.bg }}
      >
        <Drawer
          detachInactiveScreens={false}
          drawerContent={(props) => <CustomDrawerContent {...props} />}
          screenOptions={{
            headerShown: true,
            freezeOnBlur: false,
            header: (props) => <ModernHeader {...props} />,
            drawerActiveTintColor: "#FFFFFF",
            drawerActiveBackgroundColor: "#2563EB",
            drawerInactiveTintColor: colors.textSecondary,
            drawerItemStyle: {
              borderRadius: 12,
              marginVertical: 2,
              paddingHorizontal: 4,
            },
            drawerLabelStyle: {
              fontSize: 14,
              fontWeight: "600",
              marginLeft: -4,
            },
            drawerStyle: {
              backgroundColor: isDark ? "#05080F" : colors.surface,
              width: 280,
            },
            sceneStyle: {
              backgroundColor: colors.bg,
            },
          }}
        >
          <Drawer.Screen
            name="index"
            options={{
              drawerLabel: "Campus Feed",
              title: "Campus Feed",
              drawerIcon: ({ color, size }) => (
                <Ionicons name="megaphone-outline" size={size} color={color} />
              ),
            }}
          />

          <Drawer.Screen
            name="chatrooms/index"
            options={{
              drawerLabel: "Chat Channels",
              title: "Chat Channels",
              drawerIcon: ({ color, size }) => (
                <Ionicons
                  name="chatbubbles-outline"
                  size={size}
                  color={color}
                />
              ),
            }}
          />

          <Drawer.Screen
            name="chatbot"
            options={{
              drawerLabel: "BIT AI Assistant",
              title: "BIT AI Assistant",
              drawerIcon: ({ color, size }) => (
                <Ionicons name="sparkles-outline" size={size} color={color} />
              ),
            }}
          />

          <Drawer.Screen
            name="profile"
            options={{
              drawerLabel: "My Profile",
              title: "My Profile",
              drawerIcon: ({ color, size }) => (
                <Ionicons name="person-outline" size={size} color={color} />
              ),
            }}
          />

          <Drawer.Screen
            name="chatrooms/[roomId]"
            options={{
              drawerItemStyle: { display: "none" },
              headerShown: false,
              title: "Chat Channel",
            }}
          />
        </Drawer>
      </GestureHandlerRootView>
    </NavigationThemeProvider>
  );
}
