import {
  SafeAreaView,
  TouchableOpacity,
  View,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
} from "react-native";
import { useState, useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ChartCandlestickIcon, ChevronDown, Info } from "lucide-react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { cn } from "@/lib/utils";
import { PortfolioItem } from "@/convex/portfolio";

const router = useRouter();

export default function BuyScreen() {
  const { cryptoId } = useLocalSearchParams();
  const currencyDetails = useQuery(api.cryptocurrency.getCurrencyById, {
    id: cryptoId as Id<"cryptocurrencies">,
  });

  const [selectCrypto, setSelectedCrypto] = useState(
    `${currencyDetails?.binanceSymbol || ""}`,
  );
  const [isBuying, setIsBuying] = useState(true);
  const [amount, setAmount] = useState("");
  const [currentPrice, setCurrentPrice] = useState(0);
  const [orderBook, setOrderBook] = useState({ bids: [], asks: [] });
  const [selectPercentage, setPercentage] = useState("0%");
  const [priceChange, setPriceChange] = useState("0.00");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [showOrderTypeDropdown, setShowOrderTypeDropdown] = useState(false);
  const [limitPrice, setLimitPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [advancedOptions, setAdvancedOptions] = useState(false);

  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;

  const percentage = ["0%", "25%", "50%", "75%", "100%"];

  const [currentPrices, setCurrentPrices] = useState<Record<string, number>>(
    {},
  );
  const getPortfolio = useQuery(api.portfolio.getPortfolio);
  const [availableBalance, setAvailableBalance] = useState(0);
  const addTransaction = useMutation(api.transactions.addTransaction);

  // Calculate total based on amount and current/limit price
  const total = amount
    ? parseFloat(amount) *
      (orderType === "limit" && limitPrice
        ? parseFloat(limitPrice)
        : currentPrice)
    : 0;
  const maxBuy =
    availableBalance /
    (orderType === "limit" && limitPrice
      ? parseFloat(limitPrice)
      : currentPrice);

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

    setAvailableBalance(balance);
  }, [getPortfolio, currentPrices]);

  // WebSocket connections
  useEffect(() => {
    if (!currencyDetails?.binanceSymbol) return;
    setSelectedCrypto(`${currencyDetails?.binanceSymbol}`);

    const symbol = currencyDetails.binanceSymbol.toLowerCase();

    // Order book WebSocket
    const orderBookWs = new WebSocket(
      `wss://stream.binance.com:9443/ws/${symbol}@depth@1000ms`,
    );

    // Price ticker WebSocket
    const tickerWs = new WebSocket(
      `wss://stream.binance.com:9443/ws/${symbol}@ticker`,
    );

    orderBookWs.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setOrderBook({
        bids: data.b?.slice(0, 10) || [],
        asks: data.a?.slice(0, 10) || [],
      });
      // Update current price from the best ask price
      if (data.a?.[0]) {
        setCurrentPrice(parseFloat(data.a[0][0]));
      }
    };

    tickerWs.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setPriceChange(parseFloat(data.P).toFixed(2));
    };

    return () => {
      orderBookWs.close();
      tickerWs.close();
    };
  }, [currencyDetails]);

  const handleTransaction = async () => {
    if (!amount || !currencyDetails) {
      alert("Please enter amount");
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    if (isBuying && total > availableBalance) {
      alert("Insufficient USDT balance");
      return;
    }

    if (!isBuying && parsedAmount > maxBuy) {
      alert(`Insufficient ${currencyDetails.symbol} balance`);
      return;
    }

    // Validate stop loss and take profit if provided
    const parsedStopLoss = stopLoss ? parseFloat(stopLoss) : undefined;
    const parsedTakeProfit = takeProfit ? parseFloat(takeProfit) : undefined;

    if (parsedStopLoss && parsedTakeProfit) {
      if (isBuying && parsedStopLoss >= parsedTakeProfit) {
        alert("Stop loss must be below take profit for buy orders");
        return;
      }
      if (!isBuying && parsedStopLoss <= parsedTakeProfit) {
        alert("Stop loss must be above take profit for sell orders");
        return;
      }
    }

    try {
      await addTransaction({
        transactionType: isBuying ? "buy" : "sell",
        amount: parsedAmount,
        currencyId: cryptoId as Id<"cryptocurrencies">,
        buyingPrice: isBuying
          ? orderType === "limit" && limitPrice
            ? parseFloat(limitPrice)
            : currentPrice
          : undefined,
        sellingPrice: !isBuying
          ? orderType === "limit" && limitPrice
            ? parseFloat(limitPrice)
            : currentPrice
          : undefined,
        stopLoss: parsedStopLoss,
        takeProfit: parsedTakeProfit,
        isActive: true, // Mark as active order
      });

      alert(`${isBuying ? "Buy" : "Sell"} order placed successfully!`);
      setAmount("");
      setPercentage("0%");
      setLimitPrice("");
      setStopLoss("");
      setTakeProfit("");
    } catch (error) {
      console.error("Transaction error:", error);
      alert("Failed to place order. Please try again.");
    }
  };

  const handlePercentageClick = (percent: string) => {
    setPercentage(percent);
    const percentage = parseInt(percent);
    if (percentage === 0) {
      setAmount("");
    } else {
      const maxAmount = isBuying ? maxBuy : availableBalance;
      setAmount((maxAmount * (percentage / 100)).toFixed(8));
    }
  };

  if (!currencyDetails) {
    return (
      <SafeAreaView className="flex-1 bg-black">
        <Text className="text-white text-center">Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colorScheme.background }}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          Keyboard.dismiss();
        }}
      >
        <View className="flex-1">
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-zinc-800">
            <View className="flex-row items-center">
              <Text className="text-white text-xl font-bold">
                {selectCrypto}
              </Text>
              <Text
                className={cn(
                  priceChange.startsWith("-")
                    ? "text-red-500 ml-2"
                    : "text-green-500 ml-2",
                  "text-lg",
                )}
              >
                {priceChange}%
              </Text>
            </View>
            <View className="flex-row">
              <TouchableOpacity
                className="mr-4"
                onPress={() =>
                  router.push({
                    pathname: "/(details)/[cryptoId]",
                    params: { cryptoId: cryptoId.toString() },
                  })
                }
              >
                <ChartCandlestickIcon
                  size={18}
                  color={colorScheme.tint}
                  strokeWidth={1.5}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="flex-1">
            <View className="flex-1 flex-row">
              <View className="p-4 w-[60%]">
                {/* Buy/Sell Buttons */}
                <View className="flex-row rounded-full overflow-hidden mb-4 border border-zinc-800">
                  <TouchableOpacity
                    className={`justify-center items-center rounded-full py-3 flex-1 ${
                      isBuying ? "bg-green-500" : "bg-zinc-800"
                    }`}
                    onPress={() => setIsBuying(true)}
                  >
                    <Text className="text-white font-bold">Buy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className={`justify-center items-center rounded-full py-3 flex-1 ${
                      !isBuying ? "bg-red-500" : "bg-zinc-800"
                    }`}
                    onPress={() => setIsBuying(false)}
                  >
                    <Text className="text-white font-bold">Sell</Text>
                  </TouchableOpacity>
                </View>
                {/* Order Type Selector */}
                <View className="relative mb-4">
                  <TouchableOpacity
                    className="flex-row justify-between items-center bg-zinc-900 rounded-lg p-4"
                    onPress={() =>
                      setShowOrderTypeDropdown(!showOrderTypeDropdown)
                    }
                  >
                    <View className="flex-row items-center">
                      <Info size={16} color="#9ca3af" />
                      <Text className="text-white ml-2">
                        {orderType.charAt(0).toUpperCase() + orderType.slice(1)}{" "}
                        Order
                      </Text>
                    </View>
                    <ChevronDown
                      size={16}
                      color="#9ca3af"
                      style={{
                        transform: [
                          { rotate: showOrderTypeDropdown ? "180deg" : "0deg" },
                        ],
                      }}
                    />
                  </TouchableOpacity>

                  {showOrderTypeDropdown && (
                    <View className="absolute top-16 left-0 right-0 bg-zinc-900 rounded-lg shadow-lg z-10">
                      <TouchableOpacity
                        className="flex-row items-center p-4 border-b border-zinc-800"
                        onPress={() => {
                          setOrderType("market");
                          setShowOrderTypeDropdown(false);
                        }}
                      >
                        <Text
                          className={`text-white ${orderType === "market" ? "text-purple-500" : ""}`}
                        >
                          Market Order
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        className="flex-row items-center p-4"
                        onPress={() => {
                          setOrderType("limit");
                          setShowOrderTypeDropdown(false);
                        }}
                      >
                        <Text
                          className={`text-white ${orderType === "limit" ? "text-purple-500" : ""}`}
                        >
                          Limit Order
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                {/* Limit Price Input (conditionally shown) */}
                {orderType === "limit" && (
                  <View className="bg-zinc-900 rounded-lg p-4 mb-4">
                    <Text className="text-gray-400 text-xs mb-1">
                      Limit Price (USDT)
                    </Text>
                    <TextInput
                      className="text-white text-lg font-bold p-0 mt-1"
                      value={limitPrice}
                      onChangeText={(text) => {
                        text = text.replace(/[^0-9.]/g, "");
                        const decimalCount = (text.match(/\./g) || []).length;
                        if (decimalCount > 1) return;
                        setLimitPrice(text);
                      }}
                      keyboardType="numeric"
                      placeholder={currentPrice.toFixed(2)}
                      placeholderTextColor="#666"
                    />
                  </View>
                )}
                {/* Current Price Display */}
                <View className="bg-zinc-900 rounded-lg p-4 mb-4">
                  <Text className="text-gray-400 text-xs mb-1">
                    {orderType === "market"
                      ? "Market Price (USDT)"
                      : "Current Price (USDT)"}
                  </Text>
                  <Text className="text-white text-lg font-bold">
                    {currentPrice.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
                {/* Amount */}
                <View className="bg-zinc-900 rounded-lg p-4 mb-4">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-400 text-xs">Amount</Text>
                    <Text className="text-gray-400 text-xs">
                      {currencyDetails.symbol}
                    </Text>
                  </View>
                  <TextInput
                    className="text-white text-lg font-bold p-0 mt-1"
                    value={amount}
                    onChangeText={(text) => {
                      text = text.replace(/[^0-9.]/g, "");
                      const decimalCount = (text.match(/\./g) || []).length;
                      if (decimalCount > 1) return;
                      setAmount(text);
                    }}
                    keyboardType="numeric"
                    placeholder="0.00"
                    placeholderTextColor="#666"
                  />
                </View>
                {/* Percentage Bar */}
                <View className="flex-row justify-between mb-4 items-center">
                  {percentage.map((percent, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => handlePercentageClick(percent)}
                      className="flex gap-2 justify-center items-center"
                    >
                      <View
                        className={`items-center justify-center rounded-full w-3 h-3 mx-2 ${
                          selectPercentage === percent
                            ? "bg-purple-500"
                            : "bg-zinc-700"
                        }`}
                      >
                        {selectPercentage === percent && (
                          <View className="w-1.5 h-1.5 rounded-full" />
                        )}
                      </View>
                      <Text key={percent} className="text-gray-500 text-xs">
                        {percent}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {/* Advanced Options Toggle */}
                <TouchableOpacity
                  className="flex-row items-center mb-4"
                  onPress={() => setAdvancedOptions(!advancedOptions)}
                >
                  <Text className="text-white mr-2">Advanced Options</Text>
                  <ChevronDown
                    size={16}
                    color={colorScheme.tint}
                    style={{
                      transform: [
                        { rotate: advancedOptions ? "180deg" : "0deg" },
                      ],
                    }}
                  />
                </TouchableOpacity>
                {/* Advanced Options (Stop Loss/Take Profit) */}
                {advancedOptions && (
                  <View className="mb-4">
                    <View className="bg-zinc-900 rounded-lg p-4 mb-2">
                      <Text className="text-gray-400 text-xs mb-1">
                        Stop Loss (USDT)
                      </Text>
                      <TextInput
                        className="text-white text-lg font-bold p-0 mt-1"
                        value={stopLoss}
                        onChangeText={(text) => {
                          text = text.replace(/[^0-9.]/g, "");
                          const decimalCount = (text.match(/\./g) || []).length;
                          if (decimalCount > 1) return;
                          setStopLoss(text);
                        }}
                        keyboardType="numeric"
                        placeholder={
                          isBuying
                            ? (currentPrice * 0.95).toFixed(2)
                            : (currentPrice * 1.05).toFixed(2)
                        }
                        placeholderTextColor="#666"
                      />
                    </View>

                    <View className="bg-zinc-900 rounded-lg p-4">
                      <Text className="text-gray-400 text-xs mb-1">
                        Take Profit (USDT)
                      </Text>
                      <TextInput
                        className="text-white text-lg font-bold p-0 mt-1"
                        value={takeProfit}
                        onChangeText={(text) => {
                          text = text.replace(/[^0-9.]/g, "");
                          const decimalCount = (text.match(/\./g) || []).length;
                          if (decimalCount > 1) return;
                          setTakeProfit(text);
                        }}
                        keyboardType="numeric"
                        placeholder={
                          isBuying
                            ? (currentPrice * 1.05).toFixed(2)
                            : (currentPrice * 0.95).toFixed(2)
                        }
                        placeholderTextColor="#666"
                      />
                    </View>
                  </View>
                )}
                {/* Total */}
                <View className="bg-zinc-900 rounded-lg p-4 mb-4">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-400 text-xs">Total</Text>
                    <Text className="text-gray-400 text-xs">USDT</Text>
                  </View>
                  <Text className="text-white text-lg font-bold mt-1">
                    {total.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
                {/* Information */}
                <View className="mb-4">
                  <View className="flex-row justify-between py-1">
                    <Text className="text-gray-400">Available</Text>
                    <Text className="text-white">
                      {availableBalance.toFixed(2)} USDT
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-gray-400">Max buy</Text>
                    <Text className="text-white">
                      {maxBuy.toFixed(8)} {currencyDetails.symbol}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-gray-400">Fee</Text>
                    <Text className="text-white">Free</Text>
                  </View>
                </View>
                {/* Button */}
                <TouchableOpacity
                  className={cn(
                    "rounded-full py-3 justify-center items-center mb-4",
                    !amount ||
                      parseFloat(amount) <= 0 ||
                      (isBuying && total > availableBalance) ||
                      (!isBuying && parseFloat(amount) > maxBuy)
                      ? "bg-zinc-700"
                      : "bg-purple-500",
                  )}
                  onPress={handleTransaction}
                  disabled={
                    !amount ||
                    parseFloat(amount) <= 0 ||
                    (isBuying && total > availableBalance) ||
                    (!isBuying && parseFloat(amount) > maxBuy)
                  }
                >
                  <Text className="text-purple-900 font-bold text-lg">
                    {isBuying
                      ? `Buy ${currencyDetails.symbol}`
                      : `Sell ${currencyDetails.symbol}`}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Order Book Data */}
              <View className="p-4 pl-0 w-[40%]">
                <View className="flex-row justify-between mb-2">
                  <Text className="text-gray-400 text-xs">Price (USDT)</Text>
                  <Text className="text-gray-400 text-xs">
                    Amount ({currencyDetails.symbol})
                  </Text>
                </View>

                {/* Asks (Sell orders) */}
                {orderBook.asks.map((item, index) => (
                  <View
                    key={`ask-${index}`}
                    className="flex-row justify-between py-1"
                  >
                    <Text className="text-red-500">
                      {parseFloat(item[0]).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                    <Text className="text-white">
                      {parseFloat(item[1]).toFixed(5)}
                    </Text>
                  </View>
                ))}

                {/* Current price highlighted */}
                <View className="flex-row justify-between py-2">
                  <Text className="text-green-500 font-bold">
                    $
                    {currentPrice.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                  <Text className="text-green-500 font-bold">
                    = $
                    {currentPrice.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>

                {/* Bids (Buy orders) */}
                {orderBook.bids.map((item, index) => (
                  <View
                    key={`bid-${index}`}
                    className="flex-row justify-between py-1"
                  >
                    <Text className="text-green-500">
                      {parseFloat(item[0]).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                    <Text className="text-white">
                      {parseFloat(item[1]).toFixed(5)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}
