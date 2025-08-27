import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { Search as SearchIcon } from "lucide-react-native";
import CryptoCard from "@/components/CryptoCard";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Colors } from "@/constants/Colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const findCurrency = useQuery(api.cryptocurrency.findCurrency, {
    identifier: searchQuery,
  });
  const theme = useColorScheme();
  const colors = Colors[theme ?? "light"] || Colors.light;

  return (
    <SafeAreaView
      className="flex-1 bg-background"
      style={{ backgroundColor: colors.background }}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          Keyboard.dismiss();
        }}
      >
        <View className="flex-1 bg-app-dark p-5 text-white pt-14">
          <Text className="text-2xl font-bold mb-4 text-white">Search</Text>

          <View className="relative mb-6">
            <View className="absolute inset-y-0 left-0 flex-row items-center pl-3 pointer-events-none">
              <SearchIcon size={18} stroke={"#fff"} />
            </View>
            <TextInput
              className="w-full p-3 pl-10 bg-app-card border border-zinc-900 rounded-lg text-sm"
              style={{
                color: colors.text,
              }}
              placeholder="Search cryptocurrencies..."
              placeholderTextColor="#A0A0A0"
              value={searchQuery}
              onChangeText={(e) => {
                setSearchQuery(e.trim());
              }}
            />
          </View>

          <View>
            {loading ? (
              <View className="items-center py-10">
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            ) : searchQuery === "" ? (
              <View className="items-center py-10">
                <Text className="text-zinc-400">
                  Search for cryptocurrencies by name or symbol
                </Text>
              </View>
            ) : findCurrency && findCurrency.length > 0 ? (
              <FlatList
                data={findCurrency}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <CryptoCard
                    icon={item.icon}
                    name={item.name}
                    symbol={item.symbol}
                    cryptoId={item._id}
                  />
                )}
              />
            ) : (
              <View className="items-center py-10">
                <Text className="text-zinc-400">
                  No results found for "{searchQuery}"
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}
