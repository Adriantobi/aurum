import { useColorScheme } from "@/hooks/useColorScheme";
import { Stack } from "expo-router";

export default function TradeRoutesLayout() {
  const colorScheme = useColorScheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
