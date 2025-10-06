import React from "react";
import { View, Text } from "react-native";

export default function WelcomeScreen() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "white",
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold", color: "#6366f1" }}>
        Not Found
      </Text>
    </View>
  );
}
