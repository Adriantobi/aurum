import { useState } from "react";
import { Redirect, Tabs } from "expo-router";
import {
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import {
  Home as HomeIcon,
  Search as SearchIcon,
  Scroll as ScrollIcon,
  Wallet as WalletIcon,
  ChevronRight,
  X,
  RefreshCcw,
  Target,
  BarChart3,
  Bot,
  Layers,
  CoinsIcon,
  XIcon,
} from "lucide-react-native";
import { SignedIn, SignedOut } from "@clerk/clerk-expo";
import { Colors } from "@/constants/Colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";

// Custom tab button for haptic feedback
function HapticTab(props: any) {
  return (
    <TouchableOpacity
      {...props}
      onPress={() => {
        // You could add haptic feedback here
        props.onPress && props.onPress();
      }}
      style={[
        props.style,
        { flex: 1, justifyContent: "center", alignItems: "center" },
      ]}
    />
  );
}

// Custom trade tab button
function CustomTradeTabButton(props: any) {
  return (
    <TouchableOpacity
      {...props}
      style={[
        props.style,
        { flex: 1, justifyContent: "center", alignItems: "center" },
      ]}
    />
  );
}

// Tab bar background component
function TabBarBackground() {
  const colorScheme = useColorScheme();
  return (
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: 65,
        backgroundColor: Colors[colorScheme ?? "dark"].background,
      }}
    />
  );
}

export default function TabLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [tradeMenuVisible, setTradeMenuVisible] = useState(false);
  const insets = useSafeAreaInsets();

  const menuItems = [
    {
      title: "Convert",
      icon: <RefreshCcw size={20} color="#B388FF" />,
      href: "/(trade)/convert",
    },
    {
      title: "Trading bots",
      icon: <Bot size={20} color="#B388FF" />,
      href: "/(trade)/bots",
    },
  ];

  const handleMenuItemPress = (href: string) => {
    setTradeMenuVisible(false);
    // Navigate to the selected route
    router.push(href);
  };

  return (
    <>
      <SignedIn>
        <Tabs
          screenOptions={{
            tabBarActiveTintColor: "#B388FF",
            headerShown: false,
            tabBarButton: (props) => {
              // Use custom button for Trade tab, HapticTab for others
              if (props.name === "trade") {
                return <CustomTradeTabButton {...props} />;
              }
              return <HapticTab {...props} />;
            },
            tabBarBackground: TabBarBackground,
            tabBarStyle: {
              position: "absolute",
              backgroundColor: Colors[colorScheme ?? "dark"].background,
              height: 65,
              borderTopWidth: 0,
            },
            tabBarLabelStyle: {
              fontSize: 12,
              marginBottom: 5,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Home",
              tabBarIcon: ({ color }) => (
                <HomeIcon size={24} color={color} strokeWidth={1.5} />
              ),
            }}
          />
          <Tabs.Screen
            name="trade"
            options={{
              title: "Trade",
              tabBarIcon: ({ color }) =>
                tradeMenuVisible ? (
                  <XIcon size={24} color={color} strokeWidth={1.5} />
                ) : (
                  <CoinsIcon size={24} color={color} strokeWidth={1.5} />
                ),
            }}
            listeners={{
              tabPress: (e) => {
                e.preventDefault();
                setTradeMenuVisible(!tradeMenuVisible);
              },
            }}
          />
          <Tabs.Screen
            name="search"
            options={{
              title: "Search",
              tabBarIcon: ({ color }) => (
                <SearchIcon size={24} color={color} strokeWidth={1.5} />
              ),
            }}
          />
        </Tabs>

        {/* Trade Menu Modal */}
        <Modal
          visible={tradeMenuVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setTradeMenuVisible(false)}
        >
          <View
            className="flex-1 justify-end"
            style={{ marginBottom: insets.bottom + 45 }}
          >
            <BlurView intensity={20} tint="dark" className="flex-1 bg-black/50">
              <Pressable
                className="flex-1"
                onPress={() => setTradeMenuVisible(false)}
              />
              <View
                className="rounded-t-[20px] px-4 pt-5 h-fit pb-8 bg-black/50"
                style={{
                  // backgroundColor: "#1A1A1A",
                  backgroundColor: "transparent",
                  // paddingBottom: insets.bottom + 50,
                }}
              >
                {menuItems.map((item, index) => (
                  <Pressable
                    key={index}
                    className="flex-row items-center bg-[#333333] rounded-xl mb-4 p-4"
                    onPress={() => handleMenuItemPress(item.href)}
                  >
                    <View className="w-10 h-10 rounded-full bg-[rgba(179,136,255,0.2)] justify-center items-center mr-3">
                      {item.icon}
                    </View>
                    <Text
                      className="text-lg font-medium flex-1"
                      style={{ color: Colors[colorScheme ?? "dark"].text }}
                    >
                      {item.title}
                    </Text>
                    <ChevronRight
                      size={20}
                      color={Colors[colorScheme ?? "dark"].text}
                      className="opacity-70"
                    />
                  </Pressable>
                ))}
              </View>
            </BlurView>
          </View>
        </Modal>
      </SignedIn>
      <SignedOut>
        <Redirect href={"/(auth)/sign-in"} />
      </SignedOut>
    </>
  );
}
