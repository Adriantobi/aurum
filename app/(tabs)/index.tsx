import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ImageSourcePropType,
} from "react-native";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowDownIcon,
  ArrowRightLeftIcon,
  CircleChevronUpIcon,
  CircleIcon,
  EyeIcon,
  FlameIcon,
  MessageSquareIcon,
  PlusIcon,
  QrCodeIcon,
  StarIcon,
} from "lucide-react-native";
import { ThemedText } from "@/components/ThemedText";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { PortfolioItem } from "@/convex/portfolio";

const router = useRouter();

// Define TypeScript types
type ActionButtonProps = {
  icon: React.ReactNode;
  label: string;
  pathName?: any;
  labelStyle?: string;
};

type CryptoItemProps = {
  id: Id<"cryptocurrencies">;
  icon: ImageSourcePropType | string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  labelStyle?: string;
};

type TabButtonProps = {
  label: string;
  active?: boolean;
  color?: string;
  className?: string;
};

type TagButtonProps = {
  children: React.ReactNode;
  active?: boolean;
  color?: string;
};

// ActionButton Component
const ActionButton = ({
  icon,
  label,
  labelStyle,
  pathName,
}: ActionButtonProps) => (
  <TouchableOpacity
    className="items-center"
    onPress={() => router.push(pathName)} // Navigate to the dynamic route
  >
    <View className="w-16 h-16 bg-zinc-900 rounded-full items-center justify-center">
      {icon}
    </View>
    <Text className="mt-1 text-xs" style={{ color: labelStyle }}>
      {label}
    </Text>
  </TouchableOpacity>
);

// CryptoItem Component
const CryptoItem = ({
  id,
  icon,
  name,
  symbol,
  price,
  change,
  labelStyle,
}: CryptoItemProps) => (
  <TouchableOpacity
    className="flex-row items-center border-b py-4 border-zinc-900"
    onPress={() =>
      router.push({
        pathname: "/(details)/[cryptoId]",
        params: { cryptoId: id },
      })
    } // Navigate to the dynamic route
  >
    {typeof icon === "string" ? (
      <Image
        source={{
          uri: icon,
        }}
        className="w-10 h-10 rounded-full"
      />
    ) : (
      <Image source={icon} className="w-10 h-10 rounded-full" />
    )}
    <View className="flex-1 ml-3">
      <Text className="text-base font-medium" style={{ color: labelStyle }}>
        {name}
      </Text>
      <Text className="text-gray-600 text-sm">{symbol}</Text>
    </View>
    <View className="items-end">
      <Text className="text-base font-medium" style={{ color: labelStyle }}>
        ${price}
      </Text>
      <View
        className={`px-1.5 py-1 rounded-full mt-1 ${
          change >= 0 ? "bg-green-900" : "bg-red-900"
        }`}
      >
        <Text
          className={`text-xs ${
            change >= 0 ? "text-green-400" : "text-red-400"
          }`}
        >
          {change >= 0 ? "+" : ""}
          {change}%
        </Text>
      </View>
    </View>
  </TouchableOpacity>
);

// TabButton Component
const TabButton = ({ label, active, color, className }: TabButtonProps) => (
  <TouchableOpacity
    className={`px-4 py-2 rounded-full ${
      active ? `${color}` : "border border-zinc-900"
    } ${className}`}
  >
    <Text className={`text-sm ${active ? "text-black" : "text-white"}`}>
      {label}
    </Text>
  </TouchableOpacity>
);

// TagButton Component
const TagButton = ({ children, active, color }: TagButtonProps) => (
  <TouchableOpacity
    className={`px-2.5 py-1.5 rounded-full mr-2 ${
      active ? `${color} border border-zinc-900` : "border border-zinc-900"
    }`}
  >
    <View className={`text-sm flex flex-row items-center justify-center gap-2`}>
      {children}
    </View>
  </TouchableOpacity>
);

// HomeScreen Component
export default function HomeScreen() {
  const { user } = useUser();
  const router = useRouter();
  const getPortfolio = useQuery(api.portfolio.getPortfolio);
  const [currentPrices, setCurrentPrices] = useState<Record<string, number>>(
    {},
  );
  const [totalBalance, setTotalBalance] = useState(0);
  const [totalChange, setTotalChange] = useState(0);
  const [totalPNL, setTotalPNL] = useState(0);

  useEffect(() => {
    const ws = new WebSocket("wss://stream.binance.com:9443/ws/!ticker@arr");

    ws.onmessage = (event) => {
      const tickers = JSON.parse(event.data.toString());
      const updatedPrices: Record<string, number> = {};
      for (const ticker of tickers) {
        updatedPrices[ticker.s] = parseFloat(ticker.c);
      }
      setCurrentPrices((prev) => ({ ...prev, ...updatedPrices }));
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    // Cleanup function to close WebSocket on unmount
    return () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    if (!getPortfolio) return;

    let balance = 0;
    let change = 0;
    let pnl = 0;

    getPortfolio.forEach((item: PortfolioItem) => {
      const currentPrice = currentPrices[item.binanceSymbol] || 0;
      const itemChange =
        ((currentPrice - item.averageBuyPrice) / item.averageBuyPrice) * 100;
      const profitLoss = (currentPrice - item.averageBuyPrice) * item.amount;
      const itemValue = item.amount * currentPrice;

      balance += itemValue;
      change += itemChange * (itemValue / balance); // Weight the change by portfolio allocation
      pnl += profitLoss;
    });

    setTotalBalance(balance);
    setTotalChange(change);
    setTotalPNL(pnl);
  }, [getPortfolio, currentPrices]);

  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colorScheme.background }}
    >
      <View className="flex-row justify-end items-center px-4 py-4">
        {/*<View className="flex-row border border-zinc-900 rounded-full">
          <TabButton
            label="Exchange"
            active={true}
            color="bg-[#caa7fe]"
            className="border-r-2"
          />
          <TabButton label="Web3" active={false} className="border-l-2" />
        </View>*/}
        <View className="flex-row items-center gap-4">
          {/*<TouchableOpacity className="p-1">
            <GiftIcon
              size={18}
              strokeWidth={1.5}
              color={colorScheme.tint}
              onPress={() => {
                addTransaction({
                  transactionType: "buy",
                  amount: 4389,
                  currencyId:
                    "k571vzdvjvw26ck8brrxt25d2x7darhf" as Id<"cryptocurrencies">,
                  buyingPrice: 189,
                });
              }}
            />
          </TouchableOpacity>*/}
          <TouchableOpacity
            className="p-1"
            onPress={() => router.push("/(support)/list")} // Navigate to the dynamic route
          >
            <MessageSquareIcon
              size={18}
              strokeWidth={1.5}
              color={colorScheme.tint}
            />
          </TouchableOpacity>
          <TouchableOpacity
            className="w-10 h-10 justify-center items-center aspect-square rounded-full overflow-hidden ml-1"
            onPress={() => router.push("/(settings)/account")}
          >
            <Image
              source={{
                uri: user?.imageUrl,
              }}
              className="w-full h-full"
            />
          </TouchableOpacity>
        </View>
      </View>
      <View className="p-4">
        <Text className="text-zinc-500 text-base">Total Balance</Text>
        <View className="flex-row items-center gap-2">
          <Text
            className="text-white text-3xl font-bold"
            style={{ color: colorScheme.text }}
          >
            ${totalBalance.toFixed(2)}
          </Text>
          <Text className="text-xl">
            <EyeIcon size={18} strokeWidth={1.5} color={colorScheme.tint} />
          </Text>
        </View>
        <View className="flex-row items-center mt-2">
          <Text className="text-zinc-500">Total PNL </Text>
          <Text
            className={`ml-1 ${totalPNL >= 0 ? "text-green-400" : "text-red-400"}`}
          >
            {totalPNL >= 0 ? "+" : ""}${totalPNL.toFixed(2)}
          </Text>
          <View
            className={`rounded-full px-1.5 py-1 ml-2 ${totalChange >= 0 ? "bg-green-900" : "bg-red-900"}`}
          >
            <Text
              className={`text-xs ${totalChange >= 0 ? "text-green-400" : "text-red-400"}`}
            >
              {totalChange >= 0 ? "+" : ""}
              {(totalChange / (getPortfolio?.length || 1)).toFixed(2)}%
            </Text>
          </View>
        </View>
      </View>
      <View className="flex-row justify-around py-4 border-b border-zinc-900">
        <ActionButton
          icon={
            <PlusIcon size={24} strokeWidth={1.5} color={colorScheme.tint} />
          }
          label="Add"
          labelStyle={colorScheme.text}
          pathName="/(tabs)/search"
        />
        <ActionButton
          icon={
            <ArrowDownIcon
              size={24}
              strokeWidth={1.5}
              color={colorScheme.tint}
            />
          }
          label="Send"
          labelStyle={colorScheme.text}
        />
        <ActionButton
          icon={
            <QrCodeIcon size={24} strokeWidth={1.5} color={colorScheme.tint} />
          }
          label="Receive"
          labelStyle={colorScheme.text}
        />
        <ActionButton
          icon={
            <ArrowRightLeftIcon
              size={24}
              strokeWidth={1.5}
              color={colorScheme.tint}
            />
          }
          label="Convert"
          labelStyle={colorScheme.text}
          pathName="/(trade)/convert"
        />
      </View>
      <View className="flex-1 py-3">
        {/* Horizontal ScrollView */}
        <ScrollView horizontal className="px-4 pb-3 flex-none flex-shrink-0">
          <TagButton color="bg-[#18181b]">
            <StarIcon
              size={14}
              strokeWidth={1.5}
              fill="#e241b1"
              color="#e241b1"
            />
            <ThemedText className="text-sm">Favourites</ThemedText>
          </TagButton>
          <TagButton active={true} color="bg-[#18181b]">
            <FlameIcon
              size={14}
              strokeWidth={1.5}
              fill="#f6bc16"
              color="#f6bc16"
            />
            <ThemedText className="text-sm">Top</ThemedText>
          </TagButton>
          <TagButton color="bg-[#18181b]">
            <CircleChevronUpIcon size={14} strokeWidth={1.5} color="#1ebbc5" />
            <ThemedText className="text-sm">Gainers</ThemedText>
          </TagButton>
          <TagButton color="bg-[#18181b]">
            <CircleIcon
              size={14}
              strokeWidth={1.5}
              fill="#4aab58"
              color="#4aab58"
            />
            <ThemedText className="text-sm">New</ThemedText>
          </TagButton>
        </ScrollView>

        {/* Vertical ScrollView */}
        <ScrollView className="px-6">
          {getPortfolio?.length ? (
            getPortfolio?.map((item: PortfolioItem) => {
              const currentPrice = currentPrices[item.binanceSymbol] || 0; // Default to 0 if price is not available
              const change =
                ((currentPrice - item.averageBuyPrice) / item.averageBuyPrice) *
                100;
              const value = item.amount * currentPrice;
              const profitLoss =
                (currentPrice - item.averageBuyPrice) * item.amount;

              return (
                <CryptoItem
                  key={item._id}
                  id={item._id}
                  icon={item.icon}
                  name={item.name}
                  symbol={item.symbol}
                  price={`${value.toFixed(2)}`}
                  change={Number(change.toFixed(2))}
                  labelStyle={colorScheme.text}
                />
              );
            })
          ) : (
            <View className="flex-1 justify-center items-center">
              <Text className="text-lg text-zinc-500">
                No currencies to display
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
