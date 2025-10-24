import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  ScrollView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import axios from 'axios';
import { getToken } from '../../utils/getToken';

const BACKEND_URL =
  Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.1.54:8000';

const categories = [
  { key: 'loves', label: '❤️ What you love', field: 'topLove' },
  { key: 'goodAts', label: '💪 What you are good at', field: 'topGoodAt' },
  { key: 'worldNeeds', label: '🌍 What the world needs', field: 'topWorldNeed' },
];

export default function FinalScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState<any>({});
  const [selected, setSelected] = useState<Record<string, string>>({});

  const fetchSummary = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${BACKEND_URL}/summary/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSummary(res.data);
      const preselect: Record<string, string> = {};
      categories.forEach(cat => {
        if (res.data[cat.key]?.length > 0) {
          preselect[cat.key] = res.data[cat.key][0];
        }
      });
      setSelected(preselect);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to load summary.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) fetchSummary();
  }, [sessionId]);

  const submitFinalChoices = async () => {
    const missing = categories.filter(cat => !selected[cat.key]);
    if (missing.length > 0) {
      return Alert.alert('Missing', `Please select one for: ${missing.map(m => m.label).join(', ')}`);
    }

    setSaving(true);
    try {
      const token = await getToken();
      await axios.post(
        `${BACKEND_URL}/final`,
        {
          sessionId,
          topLove: selected.loves,
          topGoodAt: selected.goodAts,
          topWorldNeed: selected.worldNeeds,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      Alert.alert('Saved', 'Your final Ikigai picks are saved!');
      router.replace('/chatbot');
    } catch (err: any) {
      Alert.alert('Error', 'Failed to save final picks.');
    } finally {
      setSaving(false);
    }
  };

  const renderOptions = (categoryKey: string) => {
    const items = summary[categoryKey] || [];
    return (
      <FlatList
        scrollEnabled={false}
        data={items}
        keyExtractor={(item, index) => `${item}-${index}`}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setSelected(prev => ({ ...prev, [categoryKey]: item }))}
            className={`p-3 mb-2 rounded-2xl ${
              selected[categoryKey] === item ? 'bg-blue-600' : 'bg-zinc-800'
            }`}
          >
            <Text className="text-white text-base">{item}</Text>
          </TouchableOpacity>
        )}
      />
    );
  };

  return (
    <View className="flex-1 bg-zinc-900">
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} className="px-5 pt-6">
        <Text className="text-white text-3xl font-bold mb-2">✨ Final Ikigai Picks</Text>
        <Text className="text-gray-300 mb-6 text-base">
          Pick one item from each category below:
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#3B82F6" />
        ) : (
          categories.map(cat => (
            <View key={cat.key} className="mb-8">
              <Text className="text-white text-xl font-semibold mb-3">{cat.label}</Text>
              {renderOptions(cat.key)}
            </View>
          ))
        )}
      </ScrollView>

      {/* Fixed Save Button */}
      <View className="absolute bottom-0 left-0 right-0 px-5 pb-6 bg-zinc-900 border-t border-zinc-800">
        <TouchableOpacity
          className={`py-4 rounded-xl ${saving ? 'bg-gray-500' : 'bg-blue-600'}`}
          onPress={submitFinalChoices}
          disabled={saving || loading}
        >
          <Text className="text-white text-center text-lg">
            {saving ? 'Saving...' : 'Save Final Picks'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

