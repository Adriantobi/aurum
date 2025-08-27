import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

type TransactionDetailsProps = {
  fromAmount: string;
  fromCurrency: string;
  toAmount: string;
  toCurrency: string;
  rate: string;
  fee: string;
};

const SuccessIcon = () => (
  <View className="items-center">
    <View className="w-16 h-16 rounded-full border-2 border-slate-600 items-center justify-center">
      <View className="w-10 h-10 rounded-full bg-[#00ff99] items-center justify-center">
        <Icon name="check" size={24} color="black" />
      </View>
    </View>
  </View>
);

const CryptoIcon = ({ type }: { type: "btc" | "usdt" | "exchange" }) => {
  const bgColor =
    type === "btc" ? "#f7931a" : type === "usdt" ? "#26a17b" : "#4b5563"; // gray for exchange

  const symbol = type === "btc" ? "₿" : type === "usdt" ? "₮" : null;

  return (
    <View
      className="w-8 h-8 rounded-full items-center justify-center mb-1"
      style={{ backgroundColor: bgColor }}
    >
      {symbol ? (
        <Text className="text-white text-sm font-bold">{symbol}</Text>
      ) : (
        <Icon name="shuffle" size={16} color="white" />
      )}
    </View>
  );
};

const TransactionDetails: React.FC<TransactionDetailsProps> = ({
  fromAmount,
  fromCurrency,
  toAmount,
  toCurrency,
  rate,
  fee,
}) => {
  const fromCryptoCurrency = useQuery(api.cryptocurrency.getCurrencyById, {
    id: fromCurrency ? (fromCurrency as Id<"cryptocurrencies">) : undefined,
  });
  const toCryptoCurrency = useQuery(api.cryptocurrency.getCurrencyById, {
    id: toCurrency ? (toCurrency as Id<"cryptocurrencies">) : undefined,
  });

  return (
    <View className="w-full bg-zinc-800 rounded-2xl p-5 space-y-4">
      <View className="flex-row justify-between items-center">
        <View className="items-center">
          <Image
            source={{
              uri: fromCryptoCurrency?.icon,
            }}
            className="w-8 h-8 rounded-full"
          />
          <Text className="text-white text-xs font-medium">{`${fromCryptoCurrency?.symbol} ${fromAmount}`}</Text>
        </View>

        <CryptoIcon type="exchange" />

        <View className="items-center">
          <Image
            source={{
              uri: toCryptoCurrency?.icon,
            }}
            className="w-8 h-8 rounded-full"
          />
          <Text className="text-white text-xs font-medium">{`${toCryptoCurrency?.symbol} ${toAmount}`}</Text>
        </View>
      </View>

      <View className="flex-row justify-between border-t border-zinc-600 pt-2">
        <Text className="text-zinc-400 text-sm">Rate</Text>
        <Text className="text-white text-sm">{rate}</Text>
      </View>

      <View className="flex-row justify-between border-t border-zinc-600 pt-2">
        <Text className="text-zinc-400 text-sm">Fee</Text>
        <Text className="text-white text-sm">{fee}</Text>
      </View>

      <View className="flex-row justify-between border-t border-zinc-600 pt-2">
        <Text className="text-zinc-400 text-sm">You Receive</Text>
        <Text className="text-white text-sm">{`${toAmount} ${toCryptoCurrency?.symbol}`}</Text>
      </View>
    </View>
  );
};

export default function TransactionSuccessScreen() {
  const theme = useColorScheme();
  const colors = Colors[theme ?? "light"] || Colors.light;
  const router = useRouter();
  const { fromCurrency, toCurrency, fromAmount, toAmount, rate, fee } =
    useLocalSearchParams();

  const handleDone = () => {
    router.back();
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
    >
      <View className="flex-1 items-center justify-center space-y-5 pt-5 px-4 gap-2">
        <SuccessIcon />
        <Text className="text-xl font-semibold" style={{ color: colors.text }}>
          Transaction success
        </Text>
        <TransactionDetails
          fromAmount={fromAmount as string}
          fromCurrency={fromCurrency as string}
          toAmount={toAmount as string}
          toCurrency={toCurrency as string}
          rate={rate as string}
          fee={fee as string}
        />
        <TouchableOpacity className="w-full bg-purple-500 text-purple-500 py-4 rounded-full items-center mt-4"
          onPress={() => handleDone}
        >
          <Text className="text-white font-semibold">Done</Text>
        </TouchableOpacity>
        {/*<TouchableOpacity className="w-full border border-zinc-600 py-4 rounded-full items-center">
          <Text className="font-semibold" style={{ color: colors.text }}>
            View Transactions
          </Text>
        </TouchableOpacity>*/}
      </View>
      <View className="h-1 w-32 bg-zinc-600 rounded-full self-center mb-4" />
    </SafeAreaView>
  );
}

