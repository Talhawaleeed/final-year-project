import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import React from "react";

export default function Welcome() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-black-950 justify-center items-center px-6 py-16 space-y-6">
      <View className="space-y-4">
        <Text className="text-white text-3xl font-bold text-center">
          Welcome to Prisma
        </Text>
        <Text className="text-zinc-400 text-base text-center">
          Begin your journey of self-discovery, growth, and clarity. Let’s get started!
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => router.push("/(tabs)/home")}
        className="bg-blue-600 py-4 px-6 rounded-xl shadow-lg mt-8"
      >
        <Text className="text-white text-lg font-semibold text-center">
          Get Started
        </Text>
      </TouchableOpacity>
    </View>
  );
}
