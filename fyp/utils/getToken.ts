// utils/getToken.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export async function getToken(): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return await AsyncStorage.getItem("accessToken");
    } else {
      return await SecureStore.getItemAsync("accessToken");
    }
  } catch (error) {
    console.error("getToken error:", error);
    return null;
  }
}
