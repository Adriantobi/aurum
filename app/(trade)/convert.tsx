import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Modal,
  FlatList,
  Image,
} from "react-native";
import { useState, useMemo, useEffect } from "react";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { PortfolioItem } from "@/convex/portfolio";
import { ChevronDownIcon, RepeatIcon } from "lucide-react-native";
import { useRouter } from "expo-router";

export default function ConvertScreen() {
  const [fromAmount, setFromAmount] = useState("1,000");
  const [fromCurrency, setFromCurrency] = useState<PortfolioItem | null>(null);
  const [toCurrency, setToCurrency] = useState<PortfolioItem | null>(null);
  const [showFromModal, setShowFromModal] = useState(false);
  const [showToModal, setShowToModal] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const theme = useColorScheme();
  const colors = Colors[theme ?? "light"] || Colors.light;

  const portfolio = useQuery(api.portfolio.getPortfolio);
  const convert = useMutation(api.transactions.convertCurrency);
  const currencies = useQuery(api.cryptocurrency.getCurrencies);

  // WebSocket connection for live prices
  useEffect(() => {
    const ws = new WebSocket("wss://stream.binance.com:9443/ws/!ticker@arr");

    ws.onopen = () => {
      setLoading(false);
    };

    ws.onmessage = (event) => {
      const tickers = JSON.parse(event.data);
      const updatedPrices: Record<string, number> = {};

      for (const ticker of tickers) {
        updatedPrices[ticker.s] = parseFloat(ticker.c);
      }

      setPrices((prev) => ({ ...prev, ...updatedPrices }));
    };

    return () => {
      ws.close();
    };
  }, []);

  const conversionRate = useMemo(() => {
    if (!fromCurrency || !toCurrency || !prices) return 0;
    const fromPrice = prices[fromCurrency.binanceSymbol];
    const toPrice = prices[toCurrency.binanceSymbol];
    return fromPrice && toPrice ? fromPrice / toPrice : 0;
  }, [prices, fromCurrency, toCurrency]);

  const toAmount = useMemo(() => {
    const fromValue = parseFloat(fromAmount.replace(/,/g, "")) || 0;
    return (fromValue * conversionRate).toFixed(8);
  }, [fromAmount, conversionRate]);

  const availableAmount = useMemo(() => {
    if (!fromCurrency || !portfolio) return 0;
    const portfolioItem = portfolio.find(
      (item) => item._id === fromCurrency._id,
    );
    return portfolioItem?.amount || 0;
  }, [fromCurrency, portfolio]);

  const canConvert = useMemo(() => {
    const fromValue = parseFloat(fromAmount.replace(/,/g, "")) || 0;
    return (
      fromValue > 0 &&
      fromValue <= availableAmount &&
      !!fromCurrency &&
      !!toCurrency
    );
  }, [fromAmount, availableAmount, fromCurrency, toCurrency]);

  const handleSwap = () => {
    const tempFrom = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(tempFrom);
  };

  const handleMax = () => {
    setFromAmount(availableAmount.toString());
  };

  const handleConvert = async () => {
    if (!fromCurrency || !toCurrency || !canConvert) return;

    try {
      const amount = parseFloat(fromAmount.replace(/,/g, ""));
      const fromPrice = prices[fromCurrency.binanceSymbol];
      const toPrice = prices[toCurrency.binanceSymbol];

      if (!fromPrice || !toPrice) {
        throw new Error("Currency prices not available");
      }

      // await convert({
      //   fromCurrencyId: fromCurrency._id,
      //   toCurrencyId: toCurrency._id,
      //   fromCurrencyPrice: fromPrice,
      //   toCurrencyPrice: toPrice,
      //   amount,
      // });
      // Reset or navigate away after successful conversion
      setFromAmount("0");

      const rate = `1 ${toCurrency.symbol} = ${(fromPrice / toPrice).toLocaleString()} ${fromCurrency.symbol}`;

      const convertedAmount = (amount * fromPrice) / toPrice;

      router.push({
        pathname: "/(trade)/transuccess",
        params: {
          fromAmount: amount.toLocaleString(),
          fromCurrency: fromCurrency._id,
          toAmount: convertedAmount.toFixed(8),
          toCurrency: toCurrency._id,
          rate: rate,
          fee: "Free", // You can modify this if you have fee calculation
        },
      });
    } catch (error) {
      console.error("Conversion failed:", error);
    }
  };

  const renderCurrencyItem = (
    item: PortfolioItem,
    onSelect: (currency: PortfolioItem) => void,
  ) => (
    <TouchableOpacity
      className="flex-row items-center p-4 border-b border-zinc-800"
      onPress={() => onSelect(item)}
    >
      <Image
        source={{
          uri: item?.icon,
        }}
        className="w-8 h-8 rounded-full mr-3"
      />

      {/*<View className="w-8 h-8 rounded-full bg-zinc-700 mr-3 items-center justify-center">
        <Text className="text-white">{item.symbol[0]}</Text>
      </View>*/}
      <View>
        <Text className="text-white font-medium">{item.symbol}</Text>
        <Text className="text-gray-400 text-sm">{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View className="flex-1 p-5">
          <Text className="text-3xl text-white font-semibold mb-6">
            Convert
          </Text>

          {/* From Section */}
          <View className="bg-zinc-900 rounded-xl p-4 mb-2">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-400 text-sm">From</Text>
              <TouchableOpacity onPress={handleMax}>
                <Text className="text-gray-400 text-xs">
                  Available: {availableAmount.toFixed(8)} {fromCurrency?.symbol}{" "}
                  <Text className="text-purple-400 font-medium">Max</Text>
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row justify-between items-center">
              <TouchableOpacity
                className="flex-row items-center bg-zinc-800 rounded-full py-1.5 px-2"
                onPress={() => setShowFromModal(true)}
              >
                {fromCurrency?.symbol[0] ? (
                  <Image
                    source={{
                      uri: fromCurrency?.icon,
                    }}
                    className="w-7 h-7 rounded-full mr-2"
                  />
                ) : (
                  <View className="w-7 h-7 rounded-full bg-teal-500 justify-center items-center mr-2">
                    <Text className="text-white text-base font-bold">
                      {fromCurrency?.symbol[0] || "?"}
                    </Text>
                  </View>
                )}
                <Text className="text-white text-base mr-1">
                  {fromCurrency?.symbol || "Select"}
                </Text>
                <ChevronDownIcon size={12} color="white" />
              </TouchableOpacity>

              <TextInput
                className="text-white text-2xl text-right"
                value={fromAmount}
                placeholder="0"
                keyboardType="numeric"
                onChangeText={(text) => {
                  text = text.replace(/[^0-9.]/g, "");
                  setFromAmount(text);
                }}
              />
            </View>
          </View>

          {/* Swap Button */}
          <TouchableOpacity
            className="self-center my-1 bg-zinc-800 p-1.5 rounded-full"
            onPress={handleSwap}
          >
            <RepeatIcon size={16} color="white" />
          </TouchableOpacity>

          {/* To Section */}
          <View className="bg-zinc-900 rounded-xl p-4 mb-4">
            <Text className="text-gray-400 text-sm mb-2">To</Text>

            <View className="flex-row justify-between items-center">
              <TouchableOpacity
                className="flex-row items-center bg-zinc-800 rounded-full py-1.5 px-2"
                onPress={() => setShowToModal(true)}
              >
                {toCurrency?.symbol[0] ? (
                  <Image
                    source={{
                      uri: toCurrency?.icon,
                    }}
                    className="w-7 h-7 rounded-full mr-2"
                  />
                ) : (
                  <View className="w-7 h-7 rounded-full bg-amber-500 justify-center items-center mr-2">
                    <Text className="text-white text-base font-bold">
                      {toCurrency?.symbol[0] || "?"}
                    </Text>
                  </View>
                )}
                <Text className="text-white text-base mr-1">
                  {toCurrency?.symbol || "Select"}
                </Text>
                <ChevronDownIcon size={12} color="white" />
              </TouchableOpacity>

              <TextInput
                className="text-white text-2xl text-right"
                value={toAmount}
                editable={false}
              />
            </View>
          </View>

          {conversionRate > 0 && (
            <Text className="text-gray-500 text-xs text-center mb-6">
              1 {fromCurrency?.symbol} = {conversionRate.toFixed(8)}{" "}
              {toCurrency?.symbol}
            </Text>
          )}

          {/* Convert Button */}
          <TouchableOpacity
            className={`p-4 rounded-full items-center mt-auto mb-4 ${
              canConvert ? "bg-purple-500" : "bg-gray-600"
            }`}
            onPress={handleConvert}
            disabled={!canConvert}
          >
            <Text
              className={`text-lg font-bold ${
                canConvert ? "text-purple-900" : "text-gray-400"
              }`}
            >
              Convert
            </Text>
          </TouchableOpacity>

          {/* Currency Selection Modals */}
          <Modal
            visible={showFromModal}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowFromModal(false)}
          >
            <View className="flex-1 bg-black/50">
              <View className="flex-1 mt-20 bg-zinc-900 rounded-t-3xl">
                <View className="p-4 border-b border-zinc-800">
                  <Text className="text-white text-xl font-bold">
                    Select Currency
                  </Text>
                </View>
                <FlatList
                  data={portfolio}
                  keyExtractor={(item) => item._id}
                  renderItem={({ item }) =>
                    renderCurrencyItem(item, (currency) => {
                      setFromCurrency(currency);
                      setShowFromModal(false);
                    })
                  }
                />
              </View>
            </View>
          </Modal>

          <Modal
            visible={showToModal}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowToModal(false)}
          >
            <View className="flex-1 bg-black/50">
              <View className="flex-1 mt-20 bg-zinc-900 rounded-t-3xl">
                <View className="p-4 border-b border-zinc-800">
                  <Text className="text-white text-xl font-bold">
                    Select Currency
                  </Text>
                </View>
                <FlatList
                  data={currencies?.filter((c) => c._id !== fromCurrency?._id)}
                  keyExtractor={(item) => item._id}
                  renderItem={({ item }) =>
                    renderCurrencyItem(item, (currency) => {
                      setToCurrency(currency);
                      setShowToModal(false);
                    })
                  }
                />
              </View>
            </View>
          </Modal>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}
