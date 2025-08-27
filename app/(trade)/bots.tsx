import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  StatusBar,
  Alert,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { ChartNoAxesColumn, LightbulbIcon } from "lucide-react-native";
import { AITradingBot } from "@/services/TradingBot";
import { PortfolioItem } from "@/convex/portfolio";

export default function BotsTradingScreen() {
  const [tipsModalVisible, setTipsModalVisible] = useState(false);
  const [portfolioModalVisible, setPortfolioModalVisible] = useState(false);
  const [selectedTip, setSelectedTip] = useState(null);
  const [selectedCoin, setSelectedCoin] = useState(null);
  const getPortfolio = useQuery(api.portfolio.getPortfolio);
  const [tradingTips, setTradingTips] = useState<
    {
      id: number;
      title: string;
      description: string;
      risk: string;
      performance: string;
    }[]
  >([]);
  const [portfolioData, setPortfolioData] = useState();
  const [currentPrices, setCurrentPrices] = useState<Record<string, number>>(
    {},
  );
  const [totalBalance, setTotalBalance] = useState(0);
  const [totalChange, setTotalChange] = useState(0);
  const [totalPNL, setTotalPNL] = useState(0);
  const [tradingBot, setTradingBot] = useState<SimpleAITradingBot | null>(null);
  const [botSignals, setBotSignals] = useState<Record<string, any>>({});
  const [priceHistory, setPriceHistory] = useState<Record<string, number[]>>(
    {},
  );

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
    const fetchTradingTips = async () => {
      try {
        // Fetch tips for major cryptocurrencies
        const symbols = getPortfolio?.map((item) => item.binanceSymbol) || [];
        const tips = await Promise.all(
          symbols.map(async (symbol, index) => {
            const response = await fetch(
              `https://www.alphavantage.co/query?function=RSI&symbol=${symbol}&interval=daily&time_period=14&series_type=close&apikey=${process.env.ALPHA_VANTAGE_API_KEY}`,
            );
            const data = await response.json();
            const rsiData = data["Technical Analysis: RSI"];

            if (!rsiData) {
              throw new Error(`Failed to fetch RSI data for ${symbol}`);
            }

            const latestDate = Object.keys(rsiData)[0];
            const rsiValue = parseFloat(rsiData[latestDate].RSI);

            const getTradingAnalysis = (rsi: number) => {
              if (rsi > 70) {
                return {
                  condition: "Strongly Overbought",
                  analysis:
                    `${symbol.replace("USDT", "")} is showing strong overbought conditions with RSI at ${rsi.toFixed(2)}. This suggests:\n\n` +
                    "• Potential price exhaustion and reversal risk\n" +
                    "• Consider taking partial profits\n" +
                    "• Set tight stop losses to protect gains\n" +
                    "• Watch for bearish divergence patterns\n" +
                    "• Consider reducing position size",
                  risk: "High",
                };
              } else if (rsi > 60) {
                return {
                  condition: "Mildly Overbought",
                  analysis:
                    `${symbol.replace("USDT", "")} is approaching overbought territory with RSI at ${rsi.toFixed(2)}. Current indicators suggest:\n\n` +
                    "• Upward momentum still present but slowing\n" +
                    "• Consider trailing stop losses\n" +
                    "• Watch for resistance levels\n" +
                    "• Monitor volume for potential weakness",
                  risk: "Medium-High",
                };
              } else if (rsi < 30) {
                return {
                  condition: "Strongly Oversold",
                  analysis:
                    `${symbol.replace("USDT", "")} is showing strong oversold conditions with RSI at ${rsi.toFixed(2)}. This indicates:\n\n` +
                    "• Potential buying opportunity\n" +
                    "• Watch for bullish reversal patterns\n" +
                    "• Consider scaling in positions\n" +
                    "• Set clear entry points with stop losses\n" +
                    "• Monitor volume for confirmation",
                  risk: "Low",
                };
              } else if (rsi < 40) {
                return {
                  condition: "Mildly Oversold",
                  analysis:
                    `${symbol.replace("USDT", "")} is showing oversold tendencies with RSI at ${rsi.toFixed(2)}. Market analysis suggests:\n\n` +
                    "• Early signs of oversold conditions\n" +
                    "• Watch for trend reversal signals\n" +
                    "• Consider preparing entry strategies\n" +
                    "• Monitor support levels",
                  risk: "Medium-Low",
                };
              } else {
                return {
                  condition: "Neutral",
                  analysis:
                    `${symbol.replace("USDT", "")} is in neutral territory with RSI at ${rsi.toFixed(2)}. Current market conditions show:\n\n` +
                    "• No extreme oversold or overbought conditions\n" +
                    "• Consider range-trading strategies\n" +
                    "• Watch for breakout signals\n" +
                    "• Monitor trend direction and strength\n" +
                    "• Focus on risk management",
                  risk: "Medium",
                };
              }
            };

            const analysis = getTradingAnalysis(rsiValue);

            return {
              id: index + 1,
              title: `${symbol.replace("USDT", "")} ${analysis.condition}`,
              description: analysis.analysis,
              risk: analysis.risk,
              performance: `RSI: ${rsiValue.toFixed(2)} | 24h Analysis`,
            };
          }),
        );

        setTradingTips(tips);
      } catch (error) {
        console.error("Error fetching trading tips:", error);
      }
    };

    fetchTradingTips();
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

    setPortfolioData(
      getPortfolio?.map((item: PortfolioItem) => {
        const currentPrice = currentPrices[item.binanceSymbol] || 0;
        const change =
          ((currentPrice - item.averageBuyPrice) / item.averageBuyPrice) * 100;
        const value = item.amount * currentPrice;

        return {
          id: item._id,
          name: item.name,
          icon: item.icon,
          symbol: item.symbol,
          price: `${value.toFixed(2)}`,
          change: Number(change.toFixed(2)),
        };
      }) || [],
    );

    setTotalBalance(balance);
    setTotalChange(change);
    setTotalPNL(pnl);
  }, [getPortfolio, currentPrices]);

  const theme = useColorScheme();
  const colorScheme = Colors[theme ?? "light"] || Colors.light;

  const openTipDetails = (tip) => {
    setSelectedTip(tip);
  };

  const openCoinTrading = (coin) => {
    setSelectedCoin(coin);
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colorScheme?.background }}
    >
      <View className="px-5 pt-5 pb-2.5">
        <Text className="text-2xl font-bold text-white">Trading Bots</Text>
        <Text className="text-base text-gray-400 mt-1">
          Automate your crypto trading
        </Text>
      </View>

      <View className="px-5 py-4">
        <Text className="text-sm text-gray-400">Total Balance</Text>
        <Text className="text-3xl font-bold text-white my-1">
          ${totalBalance.toFixed(2)}
        </Text>
        <View className="flex-row items-center">
          <Text className="text-sm text-gray-400">Total P/L: </Text>
          <Text className="text-sm text-green-500 font-semibold">
            {totalPNL >= 0 ? "+" : ""}
            {totalPNL.toFixed(2)}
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

      <View className="px-5 flex-col gap-4 mb-5">
        <TouchableOpacity
          className="rounded-2xl overflow-hidden shadow-lg"
          onPress={() => setTipsModalVisible(true)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={["#7B4397", "#DC2430"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="p-5 rounded-2xl"
          >
            <View className="min-h-[120px] p-5">
              <View className="w-[50px] h-[50px] rounded-full bg-white/20 justify-center items-center mb-4">
                <Text className="text-2xl">
                  <LightbulbIcon size={24} color={colorScheme.tint} />
                </Text>
              </View>
              <Text className="text-xl font-bold text-white mb-2">
                Get Trading Tips
              </Text>
              <Text className="text-sm text-white/80 leading-5">
                Discover bot strategies based on market analysis
              </Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          className="rounded-2xl overflow-hidden shadow-lg"
          onPress={() => setPortfolioModalVisible(true)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={["#396afc", "#2948ff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="p-5 rounded-2xl"
          >
            <View className="min-h-[120px] p-5">
              <View className="w-[50px] h-[50px] rounded-full bg-white/20 justify-center items-center mb-4">
                <Text className="text-2xl">
                  <ChartNoAxesColumn size={24} color={colorScheme.tint} />
                </Text>
              </View>
              <Text className="text-xl font-bold text-white mb-2">
                Portfolio Trading
              </Text>
              <Text className="text-sm text-white/80 leading-5">
                Bot(s) that trade based on your holdings
              </Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Tips Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={tipsModalVisible}
        onRequestClose={() => setTipsModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-[#1A1A1A] rounded-t-[20px] pb-8 h-[80%]">
            <View className="flex-row justify-between items-center p-5 border-b border-white/10">
              <Text className="text-xl font-bold text-white">
                Trading Bot Tips
              </Text>
              <TouchableOpacity onPress={() => setTipsModalVisible(false)}>
                <Text className="text-xl text-gray-400 p-1">✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView className="p-4">
              {tradingTips?.map((tip) => (
                <TouchableOpacity
                  key={tip.id}
                  className="bg-white/5 rounded-xl p-4 mb-4"
                  onPress={() => openTipDetails(tip)}
                >
                  <View className="flex-row justify-between items-center mb-2.5">
                    <Text className="text-lg font-bold text-white flex-1">
                      {tip.title}
                    </Text>
                    <View
                      className={`px-2.5 py-1 rounded-xl ${
                        tip.risk === "Low"
                          ? "bg-green-500/20"
                          : tip.risk === "Medium"
                            ? "bg-orange-500/20"
                            : "bg-red-500/20"
                      }`}
                    >
                      <Text className="text-xs font-bold text-white">
                        {tip.risk}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-sm text-gray-300 mb-4 leading-5">
                    {tip.description}
                  </Text>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-base font-bold text-green-500">
                      {tip.performance}
                    </Text>
                    {/*<TouchableOpacity className="bg-[#7B4397] px-4 py-2 rounded-full">
                      <Text className="text-sm font-bold text-white">
                        Use Strategy
                      </Text>
                    </TouchableOpacity>*/}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Portfolio Trading Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={portfolioModalVisible}
        onRequestClose={() => setPortfolioModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-[#1A1A1A] rounded-t-[20px] pb-8 h-[80%]">
            <View className="flex-row justify-between items-center p-5 border-b border-white/10">
              <Text className="text-xl font-bold text-white">
                Portfolio Trading
              </Text>
              <TouchableOpacity onPress={() => setPortfolioModalVisible(false)}>
                <Text className="text-xl text-gray-400 p-1">✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView className="p-4">
              {portfolioData?.map((coin) => (
                <TouchableOpacity
                  key={coin.id}
                  className="bg-white/5 rounded-xl p-4 mb-4"
                  onPress={() => openCoinTrading(coin)}
                >
                  <View className="flex-row items-center mb-4">
                    <View className="mr-4">
                      <Image
                        source={{
                          uri: coin.icon,
                        }}
                        className="w-10 h-10 rounded-full"
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-base font-bold text-white">
                        {coin.name}
                      </Text>
                      <Text className="text-sm text-gray-400">
                        {coin.balance} {coin.symbol}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-base font-bold text-white">
                        {coin.price}
                      </Text>
                      <Text
                        className={`text-sm font-semibold ${
                          coin.change >= 0 ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        {coin.change >= 0 ? "+" : ""}
                        {coin.change}%
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row justify-between">
                    <TouchableOpacity
                      className="flex-1 bg-white/10 rounded-lg py-2 items-center mx-1"
                      onPress={async () => {
                        try {
                          const bot = new AITradingBot();
                          const result = await bot.dcaBot({
                            symbol: coin.symbol,
                            investment: 100, // Default investment amount
                            interval: 24, // Hours
                          });
                          Alert.alert(
                            "DCA Bot Strategy",
                            `Investment: $${result.amount}\nInterval: ${result.interval}h\nSentiment: ${result.sentiment?.label || "Neutral"}\nConfidence: ${(result.sentiment?.score * 100).toFixed(1)}%`,
                          );
                        } catch (error) {
                          Alert.alert(
                            "Error",
                            "Failed to generate DCA strategy",
                          );
                        }
                      }}
                    >
                      <Text className="text-xs font-semibold text-white">
                        DCA Bot
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      className="flex-1 bg-white/10 rounded-lg py-2 items-center mx-1"
                      onPress={async () => {
                        try {
                          const bot = new AITradingBot();
                          const result = await bot.gridBot({
                            symbol: coin.symbol,
                            investment: 1000,
                            gridLevels: 5,
                            upperPrice: currentPrices[coin.symbol] * 1.1, // 10% above current price
                            lowerPrice: currentPrices[coin.symbol] * 0.9, // 10% below current price
                          });
                          Alert.alert(
                            "Grid Bot Setup",
                            `Levels: ${result.gridLevels}\nPer Grid: $${result.investmentPerGrid.toFixed(2)}\nGrid Size: $${result.gridSize.toFixed(2)}`,
                          );
                        } catch (error) {
                          Alert.alert(
                            "Error",
                            "Failed to generate grid strategy",
                          );
                        }
                      }}
                    >
                      <Text className="text-xs font-semibold text-white">
                        Grid Bot
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      className="flex-1 bg-white/10 rounded-lg py-2 items-center mx-1"
                      onPress={async () => {
                        try {
                          const bot = new AITradingBot();

                          // Calculate current portfolio total value
                          const totalValue = portfolioData.reduce(
                            (sum, item) => {
                              return sum + parseFloat(item.price);
                            },
                            0,
                          );

                          // Create target allocations based on current portfolio
                          const targetAllocation = portfolioData.reduce(
                            (alloc, item) => {
                              alloc[item.symbol] =
                                parseFloat(item.price) / totalValue;
                              return alloc;
                            },
                            {},
                          );

                          const result = await bot.rebalanceBot({
                            symbol: coin.symbol,
                            investment: totalValue,
                            targetAllocation,
                            rebalanceThreshold: 5, // Percentage drift to trigger rebalance
                            maxSlippage: 1, // Maximum allowed slippage percentage
                          });

                          Alert.alert(
                            "Rebalance Strategy",
                            result.recommendations
                              .map(
                                (rec) =>
                                  `${rec.asset}: ${rec.action} (${(rec.confidence * 100).toFixed(1)}% confidence)`,
                              )
                              .join("\n"),
                          );
                        } catch (error) {
                          Alert.alert(
                            "Error",
                            "Failed to generate rebalancing strategy",
                          );
                        }
                      }}
                    >
                      <Text className="text-xs font-semibold text-white">
                        Rebalance
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
