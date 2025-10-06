import React, { useState } from "react";
import { useRouter } from "expo-router";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Modal,
  Pressable,
} from "react-native";
import Toast from "react-native-toast-message";
import { supabase } from "../Integration/supabase/client";
import { Ionicons } from "@expo/vector-icons";

const SignUpScreen = () => {
  const router = useRouter();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    role: "user",
  });

  const [formState, setFormState] = useState({
    loading: false,
    error: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);

  // Validate form
  const validateForm = () => {
    if (!formData.firstName.trim())
      return setFormState({ ...formState, error: "First Name is required" }), false;
    if (!formData.lastName.trim())
      return setFormState({ ...formState, error: "Last Name is required" }), false;
    if (!formData.username.trim())
      return setFormState({ ...formState, error: "Username is required" }), false;
    if (!formData.email.trim())
      return setFormState({ ...formState, error: "Email is required" }), false;
    if (!/\S+@\S+\.\S+/.test(formData.email))
      return setFormState({ ...formState, error: "Invalid email" }), false;
    if (formData.password.length < 6)
      return setFormState({ ...formState, error: "Password must be at least 6 characters" }), false;

    setFormState((prev) => ({ ...prev, error: "" }));
    return true;
  };

  // Handle signup
  const handleSignUp = async () => {
    if (!validateForm()) return;

    Keyboard.dismiss();
    setFormState((prev) => ({ ...prev, loading: true }));

    try {
      // Check if user exists
      const { data: existing, error: checkError } = await supabase
        .from("admin_users")
        .select("email, username")
        .or(`email.eq.${formData.email},username.eq.${formData.username}`);

      if (checkError) throw checkError;
      if (existing?.length) {
        if (existing.find((u) => u.email === formData.email)) throw new Error("Email already exists");
        if (existing.find((u) => u.username === formData.username)) throw new Error("Username already taken");
      }

      // Insert user
      const { error } = await supabase.from("admin_users").insert([
        {
          firstname: formData.firstName,
          lastname: formData.lastName,
          username: formData.username,
          email: formData.email,
          password_hash: formData.password, // ⚠️ still plaintext here
          role: formData.role,
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      setFormState({ loading: false, error: "" });
      Toast.show({ type: "success", text1: "Account created!", text2: "Welcome aboard 👋" });

      setTimeout(() => {
        router.replace("/auth/login");
      }, 1200);
    } catch (err: any) {
      setFormState({ loading: false, error: err.message });
      Toast.show({ type: "error", text1: "Sign up failed", text2: err.message });
    }
  };

  // Custom role modal
  const RoleModal = () => (
    <Modal
      transparent
      animationType="fade"
      visible={roleModalVisible}
      onRequestClose={() => setRoleModalVisible(false)}
    >
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" }}>
        <View style={{ backgroundColor: "white", padding: 20, borderRadius: 20, width: "80%" }}>
          <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16, textAlign: "center", color: "#1e293b" }}>
            Select Role
          </Text>
          {[
            { label: "User", value: "user", icon: "person-outline" },
            { label: "Admin", value: "admin", icon: "shield-checkmark-outline" },
            { label: "Moderator", value: "moderator", icon: "people-outline" },
          ].map((role) => (
            <Pressable
              key={role.value}
              onPress={() => {
                setFormData((prev) => ({ ...prev, role: role.value }));
                setRoleModalVisible(false);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 14,
                paddingHorizontal: 12,
                borderRadius: 12,
                backgroundColor: formData.role === role.value ? "#eef2ff" : "transparent",
                marginBottom: 8,
              }}
            >
              <Ionicons
                name={role.icon}
                size={22}
                color={formData.role === role.value ? "#4f46e5" : "#64748b"}
                style={{ marginRight: 12 }}
              />
              <Text
                style={{
                  fontSize: 16,
                  color: formData.role === role.value ? "#4f46e5" : "#1e293b",
                  fontWeight: formData.role === role.value ? "bold" : "normal",
                }}
              >
                {role.label}
              </Text>
            </Pressable>
          ))}

          <TouchableOpacity
            onPress={() => setRoleModalVisible(false)}
            style={{ marginTop: 12, alignSelf: "center" }}
          >
            <Text style={{ color: "#ef4444", fontWeight: "bold" }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
        <View style={{ backgroundColor: "white", padding: 28, borderRadius: 24, elevation: 5 }}>
          {/* Header */}
          <Text style={{ fontSize: 26, fontWeight: "bold", textAlign: "center", marginBottom: 20, color: "#1e293b" }}>
            Create Account
          </Text>

          {/* Inputs */}
          <Input label="First Name" field="firstName" value={formData.firstName} setFormData={setFormData} />
          <Input label="Last Name" field="lastName" value={formData.lastName} setFormData={setFormData} />
          <Input label="Username" field="username" value={formData.username} setFormData={setFormData} autoCapitalize="none" />
          <Input label="Email" field="email" value={formData.email} setFormData={setFormData} keyboardType="email-address" autoCapitalize="none" />
          <Input
            label="Password"
            field="password"
            value={formData.password}
            setFormData={setFormData}
            secure={!showPassword}
            showPasswordToggle
            showPassword={showPassword}
            setShowPassword={setShowPassword}
            autoCapitalize="none"
          />

          {/* Role Selector (button instead of picker) */}
          <TouchableOpacity
            onPress={() => setRoleModalVisible(true)}
            style={{
              borderWidth: 2,
              borderColor: "#e2e8f0",
              borderRadius: 16,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
            }}
          >
            <Text style={{ fontSize: 16, color: "#1e293b" }}>Role: {formData.role}</Text>
            <Ionicons name="chevron-down" size={20} color="#64748b" />
          </TouchableOpacity>

          {/* Error message */}
          {formState.error ? (
            <Text style={{ color: "red", marginBottom: 16, textAlign: "center" }}>{formState.error}</Text>
          ) : null}

          {/* Submit button */}
          <TouchableOpacity
            onPress={handleSignUp}
            disabled={formState.loading}
            style={{
              backgroundColor: formState.loading ? "#94a3b8" : "#4f46e5",
              paddingVertical: 16,
              borderRadius: 16,
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            {formState.loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={{ color: "white", fontSize: 18, fontWeight: "bold" }}>Sign Up</Text>
            )}
          </TouchableOpacity>

          {/* Login redirect */}
          <View style={{ flexDirection: "row", justifyContent: "center" }}>
            <Text style={{ color: "#64748b", fontSize: 16 }}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.push("/auth/login")}>
              <Text style={{ color: "#4f46e5", fontSize: 16, fontWeight: "bold", marginLeft: 6 }}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Role selection modal */}
      <RoleModal />
      <Toast />
    </KeyboardAvoidingView>
  );
};

// 🔹 Reusable Input Component
const Input = ({
  label,
  value,
  field,
  setFormData,
  secure = false,
  showPasswordToggle = false,
  showPassword,
  setShowPassword,
  keyboardType = "default",
  autoCapitalize = "sentences",
}) => {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 16, fontWeight: "600", marginBottom: 6, color: "#1e293b" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 2,
          borderColor: "#e2e8f0",
          borderRadius: 16,
          backgroundColor: "#f8fafc",
          paddingHorizontal: 12,
        }}
      >
        <TextInput
          value={value}
          onChangeText={(text) => setFormData((prev) => ({ ...prev, [field]: text }))}
          secureTextEntry={secure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          style={{ flex: 1, paddingVertical: 14, fontSize: 16, color: "#1e293b" }}
          placeholder={`Enter ${label.toLowerCase()}`}
          placeholderTextColor="#94a3b8"
        />
        {showPasswordToggle && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default SignUpScreen;
