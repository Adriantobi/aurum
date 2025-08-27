import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

interface CryptoCardProps {
  icon: string;
  name: string;
  symbol: string;
  cryptoId: string;
}

const router = useRouter();
const CryptoCard: React.FC<CryptoCardProps> = ({
  icon,
  name,
  symbol,
  cryptoId,
}) => {
  return (
    <TouchableOpacity
      className="flex-row items-center border-b py-4 border-zinc-900"
      onPress={() =>
        router.push({
          pathname: "/(details)/[cryptoId]",
          params: { cryptoId },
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
        <Text className="text-white text-base font-medium">{name}</Text>
        <Text className="text-gray-600 text-sm">{symbol}</Text>
      </View>
    </TouchableOpacity>
  );
};

export default CryptoCard;
