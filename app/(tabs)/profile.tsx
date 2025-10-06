import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  StatusBar,
  Animated,
  Dimensions,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { FontAwesome5, Feather, MaterialIcons } from "@expo/vector-icons";
import { supabase } from "../Integration/supabase/client";

const { width } = Dimensions.get("window");

const ProfileScreen = () => {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);

  // Profile fields
const [username, setUsername] = useState("");
const [email, setEmail] = useState("");
const [role, setRole] = useState("");
const [joinDate, setJoinDate] = useState("");
const [fullname, setFullname] = useState(""); // ✅ NEW

  // Animations
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(50))[0];

  useEffect(() => {
    const loadUserFromStorage = async () => {
      try {
        const storedUserId = await AsyncStorage.getItem("user_id");
        if (!storedUserId) {
          router.replace("/auth/login");
          return;
        }
        setUserId(storedUserId);
        await fetchUserProfile(storedUserId);
      } catch (err) {
        console.error("Failed to load user profile:", err);
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    loadUserFromStorage();
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const fetchUserProfile = async (id: string) => {
  try {
    const { data, error } = await supabase
      .from("admin_users")
      .select("id, username, firstname, lastname, email, role, created_at") // ✅ include firstname + lastname
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) throw new Error("User not found");

    setUsername(data.username || "");
    setEmail(data.email || "");
    setRole(data.role || "");

    // ✅ Combine firstname + lastname
    setFullname(`${data.firstname || ""} ${data.lastname || ""}`.trim());

    if (data.created_at) {
      const date = new Date(data.created_at);
      setJoinDate(
        date.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      );
    }
  } catch (err: any) {
    setError(err.message || "Failed to fetch profile");
  }
};

  const handleSave = async () => {
    if (!userId) return;

    if (!username.trim()) {
      Alert.alert("Validation", "Username cannot be empty");
      return;
    }

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      Alert.alert("Validation", "Please enter a valid email address");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const { error } = await supabase
        .from("admin_users")
        .update({
          username: username.trim(),
          email: email.trim(),
        })
        .eq("id", userId);

      if (error) throw error;

      Alert.alert("Success", "Profile updated successfully");
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    setLogoutModalVisible(false);
    router.replace("/auth/login");
  };

  const showLogoutConfirmation = () => {
    setLogoutModalVisible(true);
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-b from-indigo-50 to-white">
        <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
        <View className="items-center">
          <ActivityIndicator size="large" color="#6366f1" />
          <Text className="text-gray-600 mt-4 text-lg font-medium">
            Loading profile...
          </Text>
        </View>
      </View>
    );
  }

  const getRoleColor = () => {
    switch (role.toLowerCase()) {
      case "admin":
        return { bg: "#fef3c7", text: "#92400e", icon: "#d97706" };
      case "manager":
        return { bg: "#e0e7ff", text: "#3730a3", icon: "#4f46e5" };
      case "moderator":
        return { bg: "#d1fae5", text: "#065f46", icon: "#059669" };
      default:
        return { bg: "#f3f4f6", text: "#374151", icon: "#6b7280" };
    }
  };

  const roleColors = getRoleColor();

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
  <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
  
  {/* Header */}
  <View style={{ 
    backgroundColor: "white", 
    paddingHorizontal: 20, 
    paddingTop: 20, 
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  }}>
    <Text style={{ 
      fontSize: 28, 
      fontWeight: "800", 
      color: "#1e293b",
      marginBottom: 8,
    }}>
      Profile
    </Text>
    <Text style={{ 
      fontSize: 16, 
      color: "#64748b",
    }}>
      Manage your account information
    </Text>
  </View>

  <ScrollView 
    style={{ flex: 1 }}
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{ padding: 20 }}
  >
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      {/* Profile Card */}
      <View style={{
        backgroundColor: "white",
        borderRadius: 20,
        padding: 24,
        marginBottom: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
      }}>
        <View style={{ 
          flexDirection: "row", 
          alignItems: "center", 
          marginBottom: 20 
        }}>
          {/* Avatar Circle */}
          <View style={{
            width: 70,
            height: 70,
            borderRadius: 35,
            backgroundColor: "#6366f1",
            justifyContent: "center",
            alignItems: "center",
            marginRight: 16,
          }}>
            <Text style={{ 
              fontSize: 24, 
              fontWeight: "bold", 
              color: "white" 
            }}>
              {(fullname || username).charAt(0).toUpperCase()}
            </Text>
          </View>
          
          {/* User Info */}
          <View style={{ flex: 1 }}>
            {/* Full Name */}
            <Text style={{ 
              fontSize: 22, 
              fontWeight: "700", 
              color: "#1e293b",
              marginBottom: fullname ? 2 : 4,
            }}>
              {fullname || username}
            </Text>

            {/* Username (if fullname exists) */}
            {fullname && (
              <Text style={{ 
                fontSize: 14, 
                color: "#94a3b8",
                marginBottom: 4,
              }}>
                @{username}
              </Text>
            )}

            {/* Email */}
            <Text style={{ 
              fontSize: 15, 
              color: "#64748b",
              marginBottom: 8,
            }}>
              {email}
            </Text>
            
            {/* Role Badge */}
            <View style={{ 
              flexDirection: "row", 
              alignItems: "center",
              backgroundColor: roleColors.bg,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              alignSelf: "flex-start",
            }}>
              <FontAwesome5 
                name={role.toLowerCase() === "admin" ? "crown" : 
                     role.toLowerCase() === "manager" ? "user-tie" : 
                     role.toLowerCase() === "moderator" ? "shield-alt" : "user"} 
                size={12} 
                color={roleColors.icon} 
              />
              <Text style={{ 
                marginLeft: 6, 
                fontSize: 12, 
                fontWeight: "600",
                color: roleColors.text,
                textTransform: "capitalize",
              }}>
                {role}
              </Text>
            </View>
          </View>
        </View>

        {/* Joined Date */}
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          paddingTop: 16,
          borderTopWidth: 1,
          borderTopColor: "#f1f5f9",
        }}>
          <Feather name="calendar" size={16} color="#94a3b8" />
          <Text style={{ 
            marginLeft: 8, 
            fontSize: 14, 
            color: "#64748b" 
          }}>
            Joined {joinDate}
          </Text>
        </View>
      </View>

      {/* --- Edit Section --- */}
      <View style={{
        backgroundColor: "white",
        borderRadius: 20,
        padding: 24,
        marginBottom: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
      }}>
        <Text style={{ 
          fontSize: 18, 
          fontWeight: "700", 
          color: "#1e293b",
          marginBottom: 20,
        }}>
          Edit Profile
        </Text>

        {/* Username Input */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: "600", 
            color: "#374151",
            marginBottom: 8,
          }}>
            Username
          </Text>
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#f8fafc",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            paddingHorizontal: 16,
          }}>
            <Feather name="user" size={20} color="#94a3b8" />
            <TextInput
              placeholder="Enter your username"
              value={username}
              onChangeText={setUsername}
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingHorizontal: 12,
                fontSize: 16,
                color: "#1e293b",
              }}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {/* Email Input */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: "600", 
            color: "#374151",
            marginBottom: 8,
          }}>
            Email Address
          </Text>
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#f8fafc",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            paddingHorizontal: 16,
          }}>
            <Feather name="mail" size={20} color="#94a3b8" />
            <TextInput
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingHorizontal: 12,
                fontSize: 16,
                color: "#1e293b",
              }}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          onPress={handleSave}
          style={{
            backgroundColor: saving ? "#93c5fd" : "#6366f1",
            paddingVertical: 16,
            borderRadius: 14,
            alignItems: "center",
            shadowColor: "#6366f1",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
          }}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={{ 
              color: "white", 
              fontWeight: "700",
              fontSize: 16,
            }}>
              Save Changes
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        onPress={showLogoutConfirmation}
        style={{
          backgroundColor: "white",
          paddingVertical: 16,
          borderRadius: 14,
          alignItems: "center",
          flexDirection: "row",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
          borderWidth: 1,
          borderColor: "#fecaca",
          marginBottom: 80, 
        }}
      >
        <MaterialIcons name="logout" size={20} color="#ef4444" />
        <Text style={{ 
          color: "#ef4444", 
          fontWeight: "700",
          fontSize: 16,
          marginLeft: 8,
        }}>
          Logout
        </Text>
      </TouchableOpacity>
    </Animated.View>
  </ScrollView>

  {/* Logout Modal */}
  <Modal
    visible={logoutModalVisible}
    transparent
    animationType="fade"
    onRequestClose={() => setLogoutModalVisible(false)}
  >
    <View
      style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
      }}
    >
      <Animated.View
        style={{
          backgroundColor: "white",
          borderRadius: 24,
          padding: 24,
          width: "100%",
          maxWidth: 350,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 16,
          elevation: 8,
          transform: [{ scale: fadeAnim }],
        }}
      >
        <View style={{
          backgroundColor: "#fef2f2",
          width: 60,
          height: 60,
          borderRadius: 30,
          justifyContent: "center",
          alignItems: "center",
          alignSelf: "center",
          marginBottom: 16,
        }}>
          <MaterialIcons name="logout" size={28} color="#ef4444" />
        </View>
        
        <Text style={{ 
          fontSize: 20, 
          fontWeight: "700", 
          textAlign: "center",
          marginBottom: 8,
          color: "#1e293b",
        }}>
          Confirm Logout
        </Text>
        <Text style={{ 
          fontSize: 15, 
          color: "#64748b", 
          textAlign: "center",
          marginBottom: 24,
          lineHeight: 22,
        }}>
          Are you sure you want to logout? You'll need to sign in again to access your account.
        </Text>
        <View style={{ 
          flexDirection: "row", 
          justifyContent: "space-between" 
        }}>
          <TouchableOpacity
            onPress={() => setLogoutModalVisible(false)}
            style={{
              flex: 1,
              backgroundColor: "#f8fafc",
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: "center",
              marginRight: 12,
              borderWidth: 1,
              borderColor: "#e2e8f0",
            }}
          >
            <Text style={{ 
              color: "#64748b", 
              fontWeight: "600",
              fontSize: 15,
            }}>
              Cancel
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLogout}
            style={{
              flex: 1,
              backgroundColor: "#ef4444",
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: "center",
              marginLeft: 12,
              shadowColor: "#ef4444",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <Text style={{ 
              color: "white", 
              fontWeight: "700",
              fontSize: 15,
            }}>
              Logout
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  </Modal>
</View>
  );
};

export default ProfileScreen;