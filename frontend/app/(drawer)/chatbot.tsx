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
      className="flex-1 bg-slate-50"
      style={{ paddingBottom: Math.max(insets.bottom, 4) }}
    >
      {/* Assistant Sub-header */}
      <View className="bg-white border-b border-slate-200 px-4 py-2.5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-xl bg-violet-100 items-center justify-center">
            <Ionicons name="sparkles" size={16} color="#7C3AED" />
          </View>
          <View>
            <Text className="text-slate-900 font-bold text-sm">
              BIT AI • Campus Assistant
            </Text>
            <Text className="text-slate-400 text-[11px]">
              Context-aware coding & study help
            </Text>
          </View>
        </View>

        <Pressable
          onPress={resetChat}
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 active:bg-slate-200"
        >
          <Ionicons name="refresh-outline" size={14} color="#475569" />
          <Text className="text-slate-600 font-semibold text-xs">New Chat</Text>
        </Pressable>
      </View>

      {showStarters ? (
        <View className="px-4 pt-3 pb-1">
          <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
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
                className="bg-white border border-violet-200 px-3.5 py-2 rounded-2xl active:bg-violet-50"
              >
                <Text className="text-violet-700 font-semibold text-xs">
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
        colorScheme="light"
        user={{
          _id: user?.id || "student",
          name: profile?.name || user?.fullName || "Me",
          avatar: profile?.avatarUrl || user?.imageUrl,
        }}
        isTyping={isTyping}
        timeTextStyle={{
          right: { color: "#BFDBFE" },
          left: { color: "#94A3B8" },
        }}
        textInputProps={{
          placeholder: "Ask BIT AI anything...",
          placeholderTextColor: "#94A3B8",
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
                backgroundColor: "#FFFFFF",
                borderWidth: 1,
                borderColor: "#E2E8F0",
                borderRadius: 18,
                paddingHorizontal: 4,
                paddingVertical: 2,
              },
            }}
            textStyle={{
              right: { color: "#FFFFFF", fontSize: 15, lineHeight: 21 },
              left: { color: "#0F172A", fontSize: 15, lineHeight: 21 },
            }}
          />
        )}
        renderInputToolbar={(props) => (
          <InputToolbar
            {...props}
            containerStyle={{
              backgroundColor: "#FFFFFF",
              borderTopColor: "#E2E8F0",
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
