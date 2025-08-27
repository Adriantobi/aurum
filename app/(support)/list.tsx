import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useTheme } from "@react-navigation/native";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "expo-router";

const promptAsync = async ({
  title,
  defaultValue,
}: {
  title: string;
  defaultValue: string;
}) => {
  return new Promise<string | null>((resolve) => {
    Alert.prompt(
      title,
      "",
      [
        {
          text: "Cancel",
          onPress: () => resolve(null),
          style: "cancel",
        },
        {
          text: "OK",
          onPress: (value) => resolve(value || null),
        },
      ],
      "plain-text",
      defaultValue,
    );
  });
};

export default function SupportListScreen() {
  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;
  const router = useRouter();

  // Use Convex queries and mutations
  const tickets = useQuery(api.supportchat.getUserTickets) || [];
  const createTicket = useMutation(api.supportchat.createSupportTicket);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-green-500";
      case "pending":
        return "bg-yellow-500";
      case "closed":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const renderChatItem = ({ item }: { item: SupportChat }) => (
    <TouchableOpacity
      className="flex-row p-4 border-b border-zinc-900"
      onPress={() =>
        router.push({
          pathname: "/(support)/[chatId]",
          params: { chatId: item._id },
        })
      }
    >
      <View className="w-[50px] h-[50px] rounded-full bg-primary/10 justify-center items-center mr-4">
        <Ionicons
          name="chatbubble-ellipses"
          size={24}
          color={colorScheme.icon}
        />
      </View>

      <View className="flex-1">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-base font-semibold text-gray-900 dark:text-white">
            {item.issue}
          </Text>
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {new Date(item._creationTime).toLocaleDateString()}
          </Text>
        </View>

        <View className="flex-row items-center">
          <View
            className={`w-2 h-2 rounded-full mr-1.5 ${getStatusColor(item.status)}`}
          />
          <Text className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View className="flex-1 justify-center items-center p-5">
      <Text className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
        No Support Chats
      </Text>
      <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
        You don't have any active support conversations
      </Text>
      <TouchableOpacity
        className="bg-primary px-6 py-3 rounded-full"
        onPress={async () => {
          const issue = await promptAsync({
            title: "New Support Request",
            defaultValue: "How can we help you?",
          });
          if (!issue) return;
          const ticketId = await createTicket({ issue });
          router.push({
            pathname: "/(support)/[chatId]",
            params: { chatId: ticketId },
          });
        }}
      >
        <Text className="text-white text-base font-semibold">
          Start New Chat
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colorScheme.background }}
    >
      <View className="flex-row justify-between items-center px-5 pt-5 pb-4">
        <Text className="text-2xl font-bold text-white">Support</Text>
        <TouchableOpacity
          className="w-10 h-10 rounded-full bg-primary justify-center items-center"
          onPress={async () => {
            const issue = await promptAsync({
              title: "New Support Request",
              defaultValue: "How can we help you?",
            });
            if (!issue) return;
            const ticketId = await createTicket({ issue });

            router.push({
              pathname: "/(support)/[chatId]",
              params: { chatId: ticketId },
            });
          }}
        >
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={tickets}
        renderItem={renderChatItem}
        keyExtractor={(item) => item._id}
        className="flex-1"
        contentContainerClassName="pb-20"
        ListEmptyComponent={renderEmptyState}
      />
    </SafeAreaView>
  );
}
