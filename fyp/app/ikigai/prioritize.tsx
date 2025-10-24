import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import axios from "axios";
import { getToken } from "../../utils/getToken";

// 🧠 Define valid category values
type Category = "love" | "goodAt" | "worldNeeds" | "paidFor";

// 🧩 Create a type-safe category key map
const categoryKeyMap: Record<Category, keyof IkigaiSummary> = {
  love: "loves",
  goodAt: "goodAts",
  worldNeeds: "worldNeeds",
  paidFor: "canBePaidFor",
};

type IkigaiSummary = {
  loves: string[];
  goodAts: string[];
  worldNeeds: string[];
  canBePaidFor?: string[];
};

const BACKEND_URL =
  Platform.OS === "web" ? "http://localhost:8000" : "http://192.168.1.54:8000";

// ✅ Validate if a value is one of the valid categories
const isValidCategory = (value: any): value is Category =>
  ["love", "goodAt", "worldNeeds", "paidFor"].includes(value);

export default function PrioritizeScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();

  const rawSessionId = searchParams.sessionId;
  const rawCategory = searchParams.category || "love";

  const sessionId = Array.isArray(rawSessionId)
    ? rawSessionId[0]
    : rawSessionId;

  const categoryRaw = Array.isArray(rawCategory)
    ? rawCategory[0]
    : rawCategory;

  if (!isValidCategory(categoryRaw)) {
    Alert.alert("Error", "Invalid category provided in the URL.");
    return null;
  }

  const category: Category = categoryRaw;

  const [items, setItems] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!sessionId) {
      Alert.alert("Error", "Session ID is missing.");
      return;
    }
    fetchIkigaiSummary();
  }, [sessionId, category]);

  const fetchIkigaiSummary = async () => {
    try {
      const token = await getToken();
      if (!token) throw new Error("No token available");

      const key = categoryKeyMap[category];
      const { data } = await axios.get(`${BACKEND_URL}/summary/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const categoryItems = data[key];
      if (!Array.isArray(categoryItems)) {
        return Alert.alert("Error", `No valid data for '${category}'.`);
      }

      setItems(categoryItems);
      setSelected(new Set(categoryItems.slice(0, 3)));
    } catch (err: any) {
      console.error("🔥 Fetch summary failed:", err.message);
      Alert.alert("Error", "Failed to load data for prioritization.");
    } finally {
      setFetching(false);
    }
  };

  const toggleItem = (item: string) => {
    const updated = new Set(selected);
    if (updated.has(item)) {
      updated.delete(item);
    } else {
      if (updated.size >= 3) {
        Alert.alert("Limit reached", "You can only select up to 3 items.");
        return;
      }
      updated.add(item);
    }
    setSelected(updated);
  };

  const submitPriorities = async () => {
    if (selected.size === 0) {
      Alert.alert("No selection", "Please select at least one priority.");
      return;
    }

    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("No token available");

      const key = categoryKeyMap[category];
      const payload = {
        sessionId,
        priorities: {
          [key]: Array.from(selected),
        },
      };

      const { data } = await axios.post(`${BACKEND_URL}/priorities`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const next = data.next;

      if (next === "chatbot") {
        
         router.replace(`/ikigai/final?sessionId=${sessionId}` as any); // ✅ Cast to any
      } else {
        router.replace(
          `/ikigai/prioritize?sessionId=${sessionId}&category=${next}`
        );
      }
    } catch (err: any) {
      console.error("❌ Submit failed:", err.message);
      Alert.alert("Error", "Failed to save your priorities.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-zinc-900 px-4 py-6">
      <Text className="text-white text-2xl font-bold mb-4">
        🎯 Prioritize: {category}
      </Text>
      <Text className="text-gray-300 mb-4">Select your top 3 priorities.</Text>

      {fetching ? (
        <ActivityIndicator size="large" color="#3B82F6" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, index) => `${item}-${index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              className={`p-3 rounded-2xl mb-2 ${
                selected.has(item) ? "bg-blue-600" : "bg-zinc-800"
              }`}
              onPress={() => toggleItem(item)}
            >
              <Text className="text-white text-lg">{item}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text className="text-gray-400 text-center">
              No items available for this category.
            </Text>
          }
        />
      )}

      <TouchableOpacity
        className={`mt-4 py-3 rounded-xl ${
          loading || fetching ? "bg-gray-500" : "bg-blue-600"
        }`}
        onPress={submitPriorities}
        disabled={loading || fetching}
      >
        <Text className="text-center text-white text-lg">
          {loading ? "Saving..." : "Save Priorities"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
