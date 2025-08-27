import {
  View,
  Text,
  Pressable,
  Image,
  Switch,
  Modal,
  FlatList,
  TouchableOpacity,
} from "react-native";
import {
  ChevronRight,
  ArrowLeftRight,
  Moon,
  KeyRound,
  Lock,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ScrollView } from "react-native";
import { useUser } from "@clerk/clerk-expo";
import { SignOutButton } from "@/components/SignOutButton";
import { useRouter } from "expo-router";
import { Colors } from "@/constants/Colors";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

const THEME_KEY = "user-theme";
type Theme = "light" | "dark";

type SettingItemProps = {
  icon: React.ReactNode;
  label: string;
  value?: string;
  showChevron?: boolean;
  showSwitch?: boolean;
  onPress?: () => void;
};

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

function SettingItem({
  icon,
  label,
  value,
  showChevron = true,
  showSwitch = false,
  onPress,
}: SettingItemProps) {
  return (
    <Pressable
      className="flex-row items-center bg-[#2e2d2f] py-4 px-5 mx-5 mb-2 rounded-xl"
      onPress={onPress}
    >
      <View className="w-9 h-9 bg-[#b080e9] rounded-[10px] justify-center items-center">
        {icon}
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-base text-white">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2">
        {value && <Text className="text-base text-white">{value}</Text>}
        {showSwitch && (
          <Switch
            trackColor={{ false: "#333333", true: "#7C3AED" }}
            thumbColor={true ? "#FFFFFF" : "#FFFFFF"}
            value={false}
          />
        )}
        {showChevron && <ChevronRight size={20} color="#666666" />}
      </View>
    </Pressable>
  );
}

export default function AccountScreen() {
  const { user } = useUser();
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("light");
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  const updateSettings = useMutation(api.settings.updateUserSettings);
  const userSettings = useQuery(api.settings.getUserSettings);
  const currencies = useQuery(api.currency.getCurrencies);

  const currentCurrency = currencies?.find(
    (c) => c._id === userSettings?.currency,
  );

  useEffect(() => {
    const fetchTheme = async () => {
      const savedTheme = await AsyncStorage.getItem(THEME_KEY);
      if (savedTheme) {
        setTheme(savedTheme as Theme);
      }
    };

    fetchTheme();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const fetchTheme = async () => {
        const savedTheme = (await AsyncStorage.getItem(
          THEME_KEY,
        )) as Theme | null;
        if (savedTheme) {
          setTheme(savedTheme);
        }
      };

      fetchTheme();
    }, []),
  );

  const handleThemeChange = async () => {
    router.push("/theme");
  };

  const handleCurrencyChange = async () => {
    setShowCurrencyModal(true);
  };

  const handleSelectCurrency = async (currencyId: Id<"currencies">) => {
    try {
      await updateSettings({
        currencyId,
        notificationsEnabled: userSettings?.notificationsEnabled || false,
        theme: userSettings?.theme || "light",
      });
      setShowCurrencyModal(false);
    } catch (error) {
      console.error("Error updating currency:", error);
      Alert.alert("Error", "Failed to update currency");
    }
  };

  const handleTwoFactorAuth = async () => {
    try {
      Alert.alert(
        "Two-Factor Authentication",
        "Would you like to enable Two-Factor Authentication?",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Enable",
            onPress: async () => {
              Alert.alert("Success", "Two-Factor Authentication enabled");
            },
          },
        ],
      );
    } catch (error) {
      console.error("Error handling 2FA:", error);
      Alert.alert("Error", "Failed to update Two-Factor Authentication");
    }
  };

  const handleChangePassword = () => {
    router.push("/(auth)/reset-password");
  };

  const renderCurrencyItem = (
    currency: any,
    onPress: (currency: any) => void,
  ) => (
    <Pressable
      className="flex-row items-center p-4 border-b border-zinc-800"
      onPress={() => onPress(currency)}
      key={currency._id}
    >
      <View className="flex-1">
        <Text className="text-white text-lg">{currency.currencyShorthand}</Text>
        <Text className="text-zinc-400 text-sm">{currency.currencySymbol}</Text>
      </View>
      {currentCurrency?._id === currency._id && (
        <View className="w-5 h-5 bg-purple-500 rounded-full" />
      )}
    </Pressable>
  );

  const colors = theme === "dark" ? Colors.dark : Colors.light;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
    >
      <ScrollView>
        <View className="pt-15 px-5 pb-5 flex-row justify-between items-center">
          <Pressable
            className="flex-row gap-2 justify-center items-center"
            onPress={() => router.push("/")}
          >
            <Text className="text-2xl" style={{ color: colors.text }}>
              ←
            </Text>
            <Text
              className="text-base font-bold"
              style={{ color: colors.text }}
            >
              Account
            </Text>
          </Pressable>
        </View>

        <Pressable
          className="flex-row items-center bg-[#2e2d2f] mx-5 p-4 rounded-xl mb-6"
          onPress={() => setShowAccountModal(true)}
        >
          <Image
            source={{
              uri: user?.imageUrl,
            }}
            className="w-12 h-12 rounded-full"
          />
          <View className="flex-1 ml-3">
            <Text className="text-lg font-bold text-white">
              {user?.firstName} {user?.lastName}
            </Text>
            <Text className="text-sm text-[#ded9e5]">
              {user?.primaryEmailAddress?.toString()}
            </Text>
          </View>
          <ChevronRight size={20} color="#666666" />
        </Pressable>

        <View className="mb-6">
          <Text className="text-base font-semibold text-white mx-5 mb-2">
            Settings
          </Text>
          <SettingItem
            icon={<ArrowLeftRight size={20} color="#151415" />}
            label="Currency"
            value={
              currentCurrency
                ? `${currentCurrency.currencyShorthand} - ${currentCurrency.currencySymbol}`
                : "Select currency"
            }
            onPress={handleCurrencyChange}
          />
          <SettingItem
            icon={<Moon size={20} color="#151415" />}
            label="Theme"
            value={theme === "light" ? "Light" : "Dark"}
            onPress={handleThemeChange}
          />
        </View>

        <View className="mb-6">
          <Text className="text-base font-semibold text-white mx-5 mb-2">
            Security
          </Text>
          <SettingItem
            icon={<KeyRound size={20} color="#151415" />}
            label="Two-Factor Authentication"
            value="Off"
            onPress={handleTwoFactorAuth}
          />
          <SettingItem
            icon={<Lock size={20} color="#151415" />}
            label="Change Password"
            onPress={handleChangePassword}
          />
          <SignOutButton className="bg-red-500 px-10 py-2 rounded-lg shadow-sm active:opacity-80 mt-4 mb-2 w-max mx-5" />
        </View>
      </ScrollView>

      {/* Account Settings Modal */}
      <Modal
        visible={showAccountModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAccountModal(false)}
      >
        <View className="flex-1 bg-black/50">
          <View className="flex-1 mt-20 bg-zinc-900 rounded-t-3xl">
            <View className="flex-row justify-between items-center p-5 border-b border-white/10">
              <Text className="text-xl font-bold text-white">
                Account Settings
              </Text>
              <TouchableOpacity onPress={() => setShowAccountModal(false)}>
                <Text className="text-xl text-gray-400 p-1">✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              <Pressable
                className="flex-row items-center justify-between bg-[#2e2d2f] p-4 rounded-xl mb-4"
                onPress={async () => {
                  try {
                    const result = await ImagePicker.launchImageLibraryAsync({
                      mediaTypes: ImagePicker.MediaTypeOptions.Images,
                      allowsEditing: true,
                      aspect: [4, 4],
                      quality: 0.1,
                      base64: true,
                    });

                    if (!result.canceled && result.assets[0].base64) {
                      const base64 = result.assets[0].base64;
                      const mimeType = result.assets[0].mimeType;

                      const image = `data:${mimeType};base64,${base64}`;

                      await user?.setProfileImage({
                        file: image,
                      });
                    }
                  } catch (err: any) {
                    alert(err.errors[0].message);
                  }
                }}
              >
                <Image
                  source={{ uri: user?.imageUrl }}
                  className="w-12 h-12 rounded-full"
                />
                <View className="flex-row gap-2 items-center justify-center">
                  <Text className="text-white text-lg ml-3">
                    Change Profile Photo
                  </Text>
                  <ChevronRight size={20} color="#666666" className="ml-auto" />
                </View>
              </Pressable>

              <Pressable
                className="flex-row items-center bg-[#2e2d2f] p-4 rounded-xl mb-4"
                onPress={async () => {
                  const firstName = await promptAsync({
                    title: "First Name",
                    defaultValue: user?.firstName || "",
                  });

                  if (firstName) {
                    await user?.update({
                      firstName,
                    });
                  }
                }}
              >
                <View className="flex-1">
                  <Text className="text-zinc-400 text-sm">First Name</Text>
                  <Text className="text-white text-lg">{user?.firstName}</Text>
                </View>
                <ChevronRight size={20} color="#666666" />
              </Pressable>

              <Pressable
                className="flex-row items-center bg-[#2e2d2f] p-4 rounded-xl mb-4"
                onPress={async () => {
                  const lastName = await promptAsync({
                    title: "Last Name",
                    defaultValue: user?.lastName || "",
                  });

                  if (lastName) {
                    await user?.update({
                      lastName,
                    });
                  }
                }}
              >
                <View className="flex-1">
                  <Text className="text-zinc-400 text-sm">Last Name</Text>
                  <Text className="text-white text-lg">{user?.lastName}</Text>
                </View>
                <ChevronRight size={20} color="#666666" />
              </Pressable>

              <Pressable
                className="flex-row items-center bg-[#2e2d2f] p-4 rounded-xl mb-4"
                onPress={async () => {
                  const username = await promptAsync({
                    title: "Username",
                    defaultValue: user?.username || "",
                  });

                  if (username) {
                    await user?.update({
                      username,
                    });
                  }
                }}
              >
                <View className="flex-1">
                  <Text className="text-zinc-400 text-sm">Username</Text>
                  <Text className="text-white text-lg">
                    {user?.username || "Set username"}
                  </Text>
                </View>
                <ChevronRight size={20} color="#666666" />
              </Pressable>

              <Pressable
                className="flex-row items-center bg-[#2e2d2f] p-4 rounded-xl mb-4"
                onPress={() => {
                  user?.createEmailAddress({
                    email: "",
                  });
                }}
              >
                <View className="flex-1">
                  <Text className="text-zinc-400 text-sm">Email</Text>
                  <Text className="text-white text-lg">
                    {user?.primaryEmailAddress?.emailAddress}
                  </Text>
                </View>
                <ChevronRight size={20} color="#666666" />
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Currency Selection Modal */}
      <Modal
        visible={showCurrencyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <View className="flex-1 bg-black/50">
          <View className="flex-1 mt-20 bg-zinc-900 rounded-t-3xl">
            <View className="p-4 border-b border-zinc-800">
              <Text className="text-white text-xl font-bold">
                Select Currency
              </Text>
            </View>
            <FlatList
              data={currencies}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) =>
                renderCurrencyItem(item, (currency) => {
                  handleSelectCurrency(currency._id);
                })
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
