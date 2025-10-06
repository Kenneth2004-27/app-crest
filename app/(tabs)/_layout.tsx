import { createStyles } from '@/assets/styles/userLayout';
import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Tabs } from 'expo-router';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../Integration/supabase/client"; 
import {
  Home as HomeIcon,
  Package as ProductsIcon,
  ShoppingCart as OrdersIcon,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Text,
  View,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";

const Skeleton = ({ width, height, borderRadius = 4, style = {} }) => {
  return (
    <View 
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#e1e1e1',
          overflow: 'hidden',
        },
        style
      ]}
    >
      <Animated.View
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#f5f5f5',
        }}
      />
    </View>
  );
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const styles = createStyles(colorScheme ?? 'light');
  const tintColor = Colors[colorScheme ?? 'light'].tint;
  const { height } = useWindowDimensions();
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null); 

  const isWeb = Platform.OS === 'web';
  const iconSize = 26;

  // Fade-in animation
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // 🔑 Fetch logged-in user details
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userId = await AsyncStorage.getItem("user_id");
        if (!userId) {
          console.warn("⚠️ No user_id found in AsyncStorage");
          return;
        }

        const { data, error } = await supabase
          .from("admin_users")
          .select("id, username, role")
          .eq("id", userId)
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          console.warn("⚠️ No user found with this ID:", userId);
          return;
        }

        console.log("✅ User fetched:", data);
        setUserData(data);

      } catch (err) {
        console.error("❌ Error fetching user:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, []);

  const renderHeader = () => (
    <SafeAreaView
      edges={["top"]}
      style={{
        backgroundColor: "#fff",
        marginBottom: 40,
      }}
    >
      <View
        style={[
          styles.header,
          { 
            flexDirection: "row", 
            alignItems: "center", 
            paddingHorizontal: 16,
            paddingVertical: 10, // space inside instead of marginTop
          },
        ]}
      >
        {/* Profile Circle with first letter */}
        {isLoading ? (
          <Skeleton width={48} height={48} borderRadius={24} />
        ) : (
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 24,
              backgroundColor: "#4f46e5",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 20,
                fontWeight: "bold",
              }}
            >
              {userData?.username?.charAt(0).toUpperCase() ?? "U"}
            </Text>
          </View>
        )}

        {/* Username + Role */}
        <View style={{ marginLeft: 12}}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: "bold",
              marginInlineStart: "15",
              color: Colors[colorScheme ?? "light"].text,
            }}
          >
            {isLoading ? "Loading..." : userData?.username ?? "User"}
          </Text>

          <View
            style={{
              marginTop: 6,
              marginBottom: 20,
              alignSelf: "flex-start",
              backgroundColor: "#f3f4f6",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 14,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <UserIcon size={16} color="#4f46e5" style={{ marginRight: 6 }} />
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: "#4f46e5",
              }}
            >
              {userData ? userData.role : "User"}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}> 
      {renderHeader()}

      <View style={styles.contentContainer}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: styles.tabBar,
            tabBarButton: HapticTab,
            tabBarBackground: TabBarBackground,
            tabBarLabelStyle: styles.tabLabel,
            tabBarActiveTintColor: "#4f46e5",
            tabBarInactiveTintColor: "#9ca3af",
          }}
        >
          <Tabs.Screen
            name="home"
            options={{
              title: 'Home',
              tabBarIcon: ({ color }) =>
                isLoading ? (
                  <Skeleton width={26} height={26} borderRadius={13} />
                ) : (
                  <HomeIcon size={iconSize} color={color} />
                ),
            }}
          />
          <Tabs.Screen
            name="products"
            options={{
              title: 'Products',
              tabBarIcon: ({ color }) =>
                isLoading ? (
                  <Skeleton width={26} height={26} borderRadius={13} />
                ) : (
                  <ProductsIcon size={iconSize} color={color} />
                ),
            }}
          />
          <Tabs.Screen
            name="orders"
            options={{
              title: 'Orders',
              tabBarIcon: ({ color }) =>
                isLoading ? (
                  <Skeleton width={26} height={26} borderRadius={13} />
                ) : (
                  <OrdersIcon size={iconSize} color={color} />
                ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ color }) =>
                isLoading ? (
                  <Skeleton width={26} height={26} borderRadius={13} />
                ) : (
                  <UserIcon size={iconSize} color={color} />
                ),
            }}
          />
        </Tabs>
      </View>
    </View>
  );
}
