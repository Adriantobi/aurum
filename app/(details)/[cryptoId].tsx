import { useState, useEffect } from "react";
import {
  SafeAreaView,
  Dimensions,
  View,
  Text,
  TouchableOpacity,
  Image,
} from "react-native";
import {
  VictoryChart,
  VictoryCandlestick,
  VictoryAxis,
  VictoryBar,
  VictoryLine,
} from "victory-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { useColorScheme } from "@/hooks/useColorScheme.web";
import { Colors } from "@/constants/Colors";
import { SettingsIcon } from "lucide-react-native";

export default function CryptoDetailsApp() {
  const router = useRouter();
  const { cryptoId } = useLocalSearchParams();
  const currencyDetails = useQuery(api.cryptocurrency.getCurrencyById, {
    id: cryptoId as Id<"cryptocurrencies">,
  });

  const [data, setData] = useState<
    Array<{
      x: Date;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
    }>
  >([]);
  const [timePeriod, setTimePeriod] = useState("15m");
  const [activeTab, setActiveTab] = useState("Chart");
  const [activeIndicator, setActiveIndicator] = useState("VOL");
  const [activeBottomTab, setActiveBottomTab] = useState("Order Book");
  const { width } = Dimensions.get("window");

  // Market data state
  const [marketData, setMarketData] = useState({
    currentPrice: 0,
    priceChange: 0,
    high24h: 0,
    low24h: 0,
    volume24hBTC: 0,
    volume24hUSDT: "0",
    ma5: 0,
    ma20: 0,
    ma99: 0,
    volumeMA5: 0,
    volumeMA10: 0,
    currentVolume: 0,
  });

  // MA data
  const [ma5Data, setMa5Data] = useState<Array<{ x: Date; y: number }>>([]);
  const [ma20Data, setMa20Data] = useState<Array<{ x: Date; y: number }>>([]);
  const [ma99Data, setMa99Data] = useState<Array<{ x: Date; y: number }>>([]);

  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;

  useEffect(() => {
    if (!currencyDetails?.binanceSymbol) return;

    const symbol = currencyDetails.binanceSymbol.toLowerCase();

    // Fetch 24h ticker data
    const fetch24hData = async () => {
      const response = await fetch(
        `https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol.toUpperCase()}`,
      );
      const tickerData = await response.json();

      setMarketData((prev) => ({
        ...prev,
        currentPrice: Number(tickerData.lastPrice),
        priceChange: Number(tickerData.priceChangePercent),
        high24h: Number(tickerData.highPrice),
        low24h: Number(tickerData.lowPrice),
        volume24hBTC: Number(tickerData.volume),
        volume24hUSDT: `${(Number(tickerData.quoteVolume) / 1e9).toFixed(2)}B`,
      }));
    };

    const fetchHistoricalData = async () => {
      const response = await fetch(
        `https://api.binance.com/api/v3/klines?symbol=${symbol.toUpperCase()}&interval=${timePeriod}&limit=100`,
      );
      const historicalData = await response.json();
      const formattedData = historicalData.map(([t, o, h, l, c, v]: any[]) => ({
        x: new Date(t),
        open: Number(o),
        high: Number(h),
        low: Number(l),
        close: Number(c),
        volume: Number(v),
      }));
      setData(formattedData);

      // Calculate moving averages
      calculateMovingAverages(formattedData);
    };

    fetch24hData();
    fetchHistoricalData();
  }, [currencyDetails, timePeriod]); // Calculate moving averages

  const calculateMovingAverages = (
    data: Array<{ x: Date; close: number; volume: number }>,
  ) => {
    // MA5
    const ma5 = data
      .map((_, index, array) => {
        if (index < 4) return null;
        const slice = array.slice(index - 4, index + 1);
        const sum = slice.reduce((acc, val) => acc + val.close, 0);
        return {
          x: array[index].x,
          y: sum / 5,
        };
      })
      .filter((item): item is { x: Date; y: number } => item !== null);
    setMa5Data(ma5);

    // MA20
    const ma20 = data
      .map((_, index, array) => {
        if (index < 19) return null;
        const slice = array.slice(index - 19, index + 1);
        const sum = slice.reduce((acc, val) => acc + val.close, 0);
        return {
          x: array[index].x,
          y: sum / 20,
        };
      })
      .filter((item): item is { x: Date; y: number } => item !== null);
    setMa20Data(ma20);

    // MA99
    const ma99 = data
      .map((_, index, array) => {
        if (index < 98) return null;
        const slice = array.slice(index - 98, index + 1);
        const sum = slice.reduce((acc, val) => acc + val.close, 0);
        return {
          x: array[index].x,
          y: sum / 99,
        };
      })
      .filter((item): item is { x: Date; y: number } => item !== null);
    setMa99Data(ma99);

    const volumeMA5 =
      data.slice(-5).reduce((acc, val) => acc + val.volume, 0) / 5;

    const volumeMA10 =
      data.slice(-10).reduce((acc, val) => acc + val.volume, 0) / 10;

    const currentVolume = data[data.length - 1]?.volume || 0;

    // Update current MA values
    if (ma5.length > 0) {
      setMarketData((prev) => ({
        ...prev,
        ma5: ma5[ma5.length - 1].y,
        ma20: ma20[ma20.length - 1].y,
        ma99: ma99[ma99.length - 1].y,
        volumeMA5,
        volumeMA10,
        currentVolume,
      }));
    }
  };

  // WebSocket connection
  useEffect(() => {
    if (!currencyDetails?.binanceSymbol) return;

    const symbol = currencyDetails.binanceSymbol.toLowerCase();
    const ws = new WebSocket(
      `wss://stream.binance.com:9443/ws/${symbol}@kline_${timePeriod}`,
    );

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.k) {
        const { t, o, c, h, l, v } = message.k;
        const newCandle = {
          x: new Date(t),
          open: Number.parseFloat(o),
          close: Number.parseFloat(c),
          high: Number.parseFloat(h),
          low: Number.parseFloat(l),
          volume: Number.parseFloat(v),
        };

        setData((prevData) => {
          const newData = [...prevData.slice(-99), newCandle];
          calculateMovingAverages(newData);
          return newData;
        });
      }
    };

    return () => {
      ws.close();
    };
  }, [currencyDetails, timePeriod]);

  if (!currencyDetails) {
    return (
      <SafeAreaView className="flex-1 bg-black">
        <Text className="text-white text-center mt-5">Loading...</Text>
      </SafeAreaView>
    );
  }

  // Mock data for the UI to match the image
  return (
    <SafeAreaView
      className="flex-1 bg-black"
      style={{ backgroundColor: colorScheme.background }}
    >
      <View>
        {/* Top Navigation */}
        <View className="flex-row justify-between items-center px-4 py-2.5 mt-2.5">
          <View className="flex-row w-min gap-2">
            <Image
              source={{
                uri: currencyDetails.icon,
              }}
              className="w-10 h-10 rounded-full"
            />
            <View>
              <Text className="text-white text-base font-medium">
                {currencyDetails.name}
              </Text>
              <Text className="text-gray-600 text-sm">
                {currencyDetails.symbol}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            className="bg-purple-500 px-6 py-2.5 rounded-full"
            onPress={() =>
              router.push({
                pathname: "/(trade)/[cryptoId]",
                params: { cryptoId: cryptoId.toString() },
              })
            } // Navigate to the dynamic route
          >
            <Text className="text-purple-900 text-sm font-bold">Trade</Text>
          </TouchableOpacity>
        </View>

        {/* Price Information */}
        <View className="px-4 pt-1 pb-2.5 flex flex-row items-center justify-between">
          <View>
            <Text
              className={cn(
                marketData.priceChange.toString().startsWith("-")
                  ? "text-red-500"
                  : "text-green-500",
                "text-4xl font-bold",
              )}
            >
              ${marketData.currentPrice.toLocaleString()}
            </Text>
            <Text className="text-white text-sm mt-0.5">
              ${marketData.currentPrice.toLocaleString()}{" "}
              <Text
                className={cn(
                  marketData.priceChange.toString()?.startsWith("-")
                    ? "text-red-500"
                    : "text-green-500",
                )}
              >
                {marketData.priceChange.toString()?.startsWith("-") ? "" : "+"}
                {marketData.priceChange}%
              </Text>
            </Text>

            {/* Tags */}
            <View className="flex-row mt-2.5 mb-2.5">
              {currencyDetails.tags?.map((tag) => (
                <View 
                  key={tag.name}
                  className={cn(tag.color, "px-3 py-1 rounded-full mr-2")}
                >
                  <Text className="text-white text-xs font-bold">{tag.name}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 24h Stats */}
          <View className="justify-between mt-1 flex-row gap-2">
            <View className="flex gap-2">
              <View>
                <Text className="text-gray-400 text-xs">24h High</Text>
                <Text className="text-white text-xs">
                  ${marketData.high24h.toLocaleString()}
                </Text>
              </View>
              <View>
                <Text className="text-gray-400 text-xs">24h Low</Text>
                <Text className="text-white text-xs">
                  ${marketData.low24h.toLocaleString()}
                </Text>
              </View>
            </View>
            <View className="flex gap-2">
              <View>
                <Text className="text-gray-400 text-xs">24h Vol (BTC)</Text>
                <Text className="text-white text-xs">
                  ${marketData.volume24hBTC.toLocaleString()}
                </Text>
              </View>

              <View>
                <Text className="text-gray-400 text-xs">24h Vol (USDT)</Text>
                <Text className="text-white text-xs">
                  {marketData.volume24hUSDT}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Time Period Selector */}
        <View className="flex-row px-2.5 py-2">
          {["15m", "1h", "4h", "1d", "1m"].map((period) => (
            <TouchableOpacity
              key={period}
              className={`${
                timePeriod === period ? "bg-zinc-700" : "bg-zinc-800"
              } px-3 py-1.5 rounded-full mr-2`}
              onPress={() => setTimePeriod(period)}
            >
              <Text className="text-white text-xs">{period}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity className="bg-zinc-800 px-3 py-1.5 rounded-full mr-2">
            <Text className="text-white text-xs">Depth</Text>
          </TouchableOpacity>
          <TouchableOpacity className="ml-auto px-2.5 flex justify-center items-center">
            <Text className="text-base">
              <SettingsIcon color={colorScheme.tint}
                size={16}
              />
            </Text>
          </TouchableOpacity>
        </View>

        {/* Technical Indicators */}
        <View className="flex-row justify-between px-2.5 py-1 border-b border-zinc-800">
          <Text className="text-white text-xs">
            MA5:{" "}
            <Text className="text-yellow-400">
              {marketData.ma5.toLocaleString()}
            </Text>
          </Text>
          <Text className="text-white text-xs">
            MA(20):{" "}
            <Text className="text-pink-600">
              {marketData.ma20.toLocaleString()}
            </Text>
          </Text>
          <Text className="text-white text-xs">
            MA(99):{" "}
            <Text className="text-purple-400">
              {marketData.ma99.toLocaleString()}
            </Text>
          </Text>
          <Text className="text-white text-xs">
            {marketData.currentPrice.toLocaleString()}
          </Text>
        </View>

        {/* Chart */}
        <View className="mt-1">
          <VictoryChart
            width={width}
            height={300}
            domainPadding={{ x: 5, y: 10 }}
            padding={{ top: 10, bottom: 40, left: 0, right: 50 }}
            style={{
              background: { fill: colorScheme.background },
            }}
          >
            <VictoryAxis
              dependentAxis
              orientation="right"
              style={{
                tickLabels: { fill: "white", fontSize: 10, padding: 5 },
                grid: { stroke: "grey", strokeWidth: 0.25 },
                axis: { stroke: "transparent" },
              }}
            />
            <VictoryAxis
              style={{
                tickLabels: { fill: "transparent" },
                grid: { stroke: "grey", strokeWidth: 0.25 },
                axis: { stroke: "transparent" },
              }}
            />
            <VictoryCandlestick
              candleColors={{ positive: "#4CAF50", negative: "#F44336" }}
              data={data}
              candleWidth={8}
            />
            <VictoryLine
              data={ma5Data}
              style={{ data: { stroke: "#FBF085", strokeWidth: 1 } }}
            />
            <VictoryLine
              data={ma20Data}
              style={{ data: { stroke: "#DB2777", strokeWidth: 1 } }}
            />
            <VictoryLine
              data={ma99Data}
              style={{ data: { stroke: "#A78BFA", strokeWidth: 1 } }}
            />
          </VictoryChart>
        </View>

        {/* Volume Chart */}
        <View className="-mt-10">
          <VictoryChart
            width={width}
            height={100}
            padding={{ top: 5, bottom: 30, left: 0, right: 50 }}
            domainPadding={{ x: 5 }}
          >
            <VictoryAxis
              style={{
                tickLabels: { fill: "white", fontSize: 8 },
                grid: { stroke: "transparent" },
                axis: { stroke: "transparent" },
              }}
            />
            <VictoryBar
              data={data.map((d) => ({
                x: d.x,
                y: d.volume,
                fill: d.close > d.open ? "#4CAF50" : "#F44336",
              }))}
              style={{
                data: {
                  fill: ({ datum }) => datum.fill,
                },
              }}
            />
          </VictoryChart>
        </View>

        {/* Volume Indicators */}
        <View className="flex-row justify-between px-2.5 py-1 border-t border-zinc-800">
          <Text className="text-white text-xs">
            Vol: {marketData.currentVolume.toLocaleString()}
          </Text>
          <Text className="text-white text-xs">
            MA(5):{" "}
            <Text className="text-yellow-400">
              {marketData.volumeMA5.toLocaleString()}
            </Text>
          </Text>
          <Text className="text-white text-xs">
            MA(10):{" "}
            <Text className="text-pink-500">
              {marketData.volumeMA10.toLocaleString()}
            </Text>
          </Text>
        </View>

        {/* Technical Indicators Tabs */}
        {/*<View className="flex-row justify-between px-4 py-2.5 border-t border-zinc-800 mt-2.5">
          {["VOL", "MA", "EMA", "BOLL", "SAR", "VOL", "MACD", "RSI"].map(
            (indicator) => (
              <TouchableOpacity
                key={indicator}
                onPress={() => setActiveIndicator(indicator)}
              >
                <Text
                  className={`text-xs ${
                    activeIndicator === indicator
                      ? "text-green-500"
                      : "text-white"
                  }`}
                >
                  {indicator}
                </Text>
              </TouchableOpacity>
            ),
          )}
        </View>*/}
      </View>
    </SafeAreaView>
  );
}
