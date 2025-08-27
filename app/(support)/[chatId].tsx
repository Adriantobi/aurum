import { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTheme } from "@react-navigation/native";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { Id } from "@/convex/_generated/dataModel";
import { ArrowLeftIcon, SendIcon } from "lucide-react-native";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  message: string;
  fromUser: boolean;
  _creationTime: number;
}

export default function ChatDetailScreen() {
  const router = useRouter();
  const { chatId } = useLocalSearchParams();
  const { colors } = useTheme();
  const chat = useQuery(api.supportchat.getSupportChat, {
    ticketId: chatId as Id<"supportChat">,
  });
  const messages =
    useQuery(api.supportchat.getTicketMessages, {
      ticketId: chatId as Id<"supportChat">,
    }) || [];
  const sendMessageMutation = useMutation(api.supportchat.sendMessage);
  const [inputText, setInputText] = useState("");
  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;

  const flatListRef = useRef<FlatList>(null);

  const sendMessage = async () => {
    if (inputText.trim() === "") return;

    await sendMessageMutation({
      ticketId: chatId as Id<"supportChat">,
      message: inputText.trim(),
    });

    setInputText("");
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      className={`max-w-[80%] p-3 rounded-2xl mb-3 ${
        item.fromUser
          ? "self-end bg-purple-500/20 rounded-br-sm"
          : "self-start bg-gray-800/60 rounded-bl-sm"
      }`}
    >
      <Text className="text-base text-white leading-5">{item.message}</Text>
      <Text className="text-xs text-gray-400 mt-1 self-end">
        {new Date(item._creationTime).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colorScheme.background }}
    >
      <View className="flex-row items-center gap-2 px-4 py-3 border-b border-zinc-800 ">
        <TouchableOpacity className="p-2" onPress={() => router.back()}>
          <ArrowLeftIcon size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View className="flex-row items-center">
          <View className="w-8 h-8 rounded-full bg-purple-500 mr-2 items-center justify-center">
            <Text className="text-white font-bold">S</Text>
          </View>
          <Text className="text-lg font-semibold text-white">
            {chat?.issue}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <View className="px-4 py-2 border-b border-zinc-800">
          <View className="flex-row items-center justify-between">
            <Text className="text-gray-400 text-sm">Ticket ID: #{chatId}</Text>
            <View
              className={cn(
                "px-2 py-1 rounded-full",

                chat?.status === "open"
                  ? "bg-green-500/20"
                  : chat?.status === "pending"
                    ? "bg-yellow-500/20"
                    : "bg-red-500/20",
              )}
            >
              <Text
                className={cn(
                  "text-xs font-medium",

                  chat?.status === "open"
                    ? "text-green-400"
                    : chat?.status === "pending"
                      ? "text-yellow-500"
                      : "text-red-400",
                )}
              >
                {chat?.status === "open"
                  ? "Active"
                  : chat?.status === "pending"
                    ? "Pending"
                    : "Closed"}
              </Text>
            </View>
          </View>
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item._id}
          contentContainerClassName="px-4 py-4"
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
          className=""
        />

        <View className="flex-row items-center px-4 py-3 border-t border-zinc-800 h-min">
          <TextInput
            className="flex-1 min-h-[40px] max-h-[100px] px-4 py-2.5 mr-2 text-base rounded-xl bg-zinc-800 text-white"
            placeholder="Type your message..."
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity
            className={cn(
              "w-10 h-10 rounded-full justify-center items-center",
              inputText.trim() === "" ? "bg-gray-700" : "bg-purple-500",
            )}
            onPress={sendMessage}
            disabled={inputText.trim() === ""}
          >
            <SendIcon size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
