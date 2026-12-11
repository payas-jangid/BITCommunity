import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  Bubble,
  GiftedChat,
  IMessage,
  InputToolbar,
  Send,
} from "react-native-gifted-chat";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthenticated } from "@/config/api";
import { useTheme } from "@/context/ThemeContext";
import { useUserProfile } from "@/context/UserProfileContext";

const AI_USER = {
  _id: "ai-system",
  name: "BIT AI",
  avatar: "https://www.gstatic.com/images/branding/product/2x/gemini_48dp.png",
};

const WELCOME_MESSAGE: IMessage = {
  _id: "welcome-bit-ai",
  text: "Hi! I'm BIT AI, your campus assistant powered by Gemini. Ask me about coding, DSA prep, coursework, project ideas, or BIT Mesra campus life!",
  createdAt: new Date(),
  user: AI_USER,
};

const STARTER_PROMPTS = [
  "DSA roadmap for campus placements",
  "Brainstorm a hackathon project idea",
  "Draft an email to my professor",
  "Explain dynamic programming simply",
];

export default function ChatbotScreen() {
  const [messages, setMessages] = useState<IMessage[]>([WELCOME_MESSAGE]);
  const [isTyping, setIsTyping] = useState(false);

  const authApi = useAuthenticated();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const { theme, isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const messagesRef = useRef<IMessage[]>(messages);
  messagesRef.current = messages;

  const sendPrompt = useCallback(
    async (newMessages: IMessage[] = []) => {
      if (newMessages.length === 0) return;

      const userText = newMessages[0]?.text?.trim();
      if (!userText) return;

      const historyPayload = messagesRef.current
        .filter((m) => m._id !== WELCOME_MESSAGE._id && m.text?.trim())
        .slice(0, 12)
        .reverse()
        .map((m) => ({
          role: m.user._id === AI_USER._id ? "model" : "user",
          text: m.text,
        }));

      setMessages((prev) => GiftedChat.append(prev, newMessages));
      setIsTyping(true);

      try {
        const response = await authApi.post<{ reply: string }>(
          "/chat/assistant",
          {
            prompt: userText,
            history: historyPayload,
          },
        );

        const aiMessage: IMessage = {
          _id: `${Date.now()}-${Math.round(Math.random() * 100000)}`,
          text: response.data.reply,
          createdAt: new Date(),
          user: AI_USER,
        };

        setMessages((prev) => GiftedChat.append(prev, [aiMessage]));
      } catch (error) {
        console.error("AI Request Failed:", error);
        const errorMessage: IMessage = {
          _id: `${Date.now()}-err`,
          text: "I couldn't reach the AI service right now. Please check your connection or try again in a moment.",
          createdAt: new Date(),
          user: AI_USER,
        };
        setMessages((prev) => GiftedChat.append(prev, [errorMessage]));
      } finally {
        setIsTyping(false);
      }
    },
    [authApi],
  );

  const handleStarterPrompt = (prompt: string) => {
    if (isTyping) return;
    const msg: IMessage = {
      _id: `${Date.now()}-starter`,
      text: prompt,
      createdAt: new Date(),
      user: {
        _id: user?.id || "student",
        name: profile?.name || user?.fullName || "Me",
        avatar: profile?.avatarUrl || user?.imageUrl,
      },
    };
    sendPrompt([msg]);
  };

  const resetChat = () => {
    setMessages([
      {
        ...WELCOME_MESSAGE,
        _id: `welcome-${Date.now()}`,
        createdAt: new Date(),
      },
    ]);
  };

  const showStarters = messages.length <= 1 && !isTyping;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingBottom: Math.max(insets.bottom, 4),
      }}
    >
      {/* Assistant Sub-header */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        }}
        className="border-b px-4 py-2.5 flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-2.5">
          <View
            style={{
              backgroundColor: isDark ? "rgba(124, 58, 237, 0.2)" : "#F5F3FF",
            }}
            className="w-8 h-8 rounded-xl items-center justify-center"
          >
            <Ionicons
              name="sparkles"
              size={16}
              color={isDark ? "#A78BFA" : "#7C3AED"}
            />
          </View>
          <View>
            <Text style={{ color: colors.text }} className="font-bold text-sm">
              BIT AI • Campus Assistant
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-[11px]">
              Context-aware coding & study help
            </Text>
          </View>
        </View>

        <Pressable
          onPress={resetChat}
          style={{ backgroundColor: colors.surfaceMuted }}
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl active:opacity-75"
        >
          <Ionicons
            name="refresh-outline"
            size={14}
            color={colors.textSecondary}
          />
          <Text
            style={{ color: colors.textSecondary }}
            className="font-semibold text-xs"
          >
            New Chat
          </Text>
        </Pressable>
      </View>

      {showStarters ? (
        <View className="px-4 pt-3 pb-1">
          <Text
            style={{ color: colors.textMuted }}
            className="text-[11px] font-bold uppercase tracking-wider mb-2"
          >
            Try asking
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {STARTER_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => handleStarterPrompt(prompt)}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: isDark ? "rgba(167, 139, 250, 0.35)" : "#DDD6FE",
                }}
                className="border px-3.5 py-2 rounded-2xl active:opacity-80"
              >
                <Text
                  style={{ color: isDark ? "#C4B5FD" : "#6D28D9" }}
                  className="font-semibold text-xs"
                >
                  {prompt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <GiftedChat
        messages={messages}
        onSend={(newMsgs) => sendPrompt(newMsgs)}
        colorScheme={theme}
        messagesContainerStyle={{ backgroundColor: colors.bg }}
        listProps={{
          style: { flex: 1, backgroundColor: colors.bg },
          extraData: isDark,
        }}
        typingIndicatorStyle={{ backgroundColor: colors.surface }}
        user={{
          _id: user?.id || "student",
          name: profile?.name || user?.fullName || "Me",
          avatar: profile?.avatarUrl || user?.imageUrl,
        }}
        isTyping={isTyping}
        timeTextStyle={{
          right: { color: "#BFDBFE" },
          left: { color: colors.textMuted },
        }}
        textInputProps={{
          placeholder: "Ask BIT AI anything...",
          placeholderTextColor: colors.placeholder,
          style: {
            color: colors.text,
            backgroundColor: colors.inputBg,
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingTop: 8,
            paddingBottom: 8,
            marginRight: 8,
          },
        }}
        renderBubble={(props) => (
          <Bubble
            {...props}
            wrapperStyle={{
              right: {
                backgroundColor: "#2563EB",
                borderRadius: 18,
                paddingHorizontal: 4,
                paddingVertical: 2,
              },
              left: {
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 18,
                paddingHorizontal: 4,
                paddingVertical: 2,
              },
            }}
            textStyle={{
              right: { color: "#FFFFFF", fontSize: 15, lineHeight: 21 },
              left: { color: colors.text, fontSize: 15, lineHeight: 21 },
            }}
          />
        )}
        renderInputToolbar={(props) => (
          <InputToolbar
            {...props}
            containerStyle={{
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingHorizontal: 8,
              paddingVertical: 6,
            }}
            primaryStyle={{
              alignItems: "center",
            }}
          />
        )}
        renderSend={(props) => (
          <Send
            {...props}
            containerStyle={{
              justifyContent: "center",
              alignItems: "center",
              marginRight: 4,
            }}
          >
            <View className="w-10 h-10 rounded-full bg-blue-600 items-center justify-center">
              <Ionicons name="send" size={16} color="#FFFFFF" />
            </View>
          </Send>
        )}
      />
    </View>
  );
}
