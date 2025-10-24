import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import axios from 'axios';
import { getToken } from '../../utils/getToken';

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.1.54:8000';

export default function IkigaiStatementScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [statements, setStatements] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [customText, setCustomText] = useState('');

  const fetchAndGenerateStatements = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) throw new Error("Missing auth token. Please log in again.");

      const finalRes = await axios.get(`${BACKEND}/final/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const { topLove, topGoodAt, topWorldNeed } = finalRes.data?.data || {};

      if (!topLove || !topGoodAt || !topWorldNeed) {
        throw new Error('Incomplete top choices. Please complete previous steps.');
      }

      setGenerating(true);
      const genRes = await axios.post(`${BACKEND}/ikigai/statement`, {
        love: topLove,
        goodAt: topGoodAt,
        worldNeed: topWorldNeed,
      });

      const raw: string = genRes.data.statements || '';
      const parsed = raw
        .split(/\n?\d+\.\s+/)
        .map(s => s.trim())
        .filter(s => s.length > 10);

      setStatements(parsed.slice(0, 3));
    } catch (err: any) {
      console.error('❌ Failed to generate:', err.message);
      Alert.alert('Error', err.message || 'Could not generate statements.');
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) fetchAndGenerateStatements();
  }, [sessionId]);

  const handleSaveStatement = async () => {
    const finalStatement = selectedIndex !== null
      ? statements[selectedIndex]
      : customText.trim();

    if (!finalStatement) {
      return Alert.alert('⚠️ Missing Statement', 'Please select or write a statement first.');
    }

    try {
      const token = await getToken();
      if (!token) throw new Error("Missing auth token. Please log in again.");

      await axios.post(`${BACKEND}/save-statement`, {
        sessionId,
        finalStatement
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Alert.alert('✅ Saved!', 'Your Ikigai statement has been saved.');
      router.push(`/chatbot?sessionId=${sessionId}`);
    } catch (err: any) {
      console.error('❌ Save error:', err.message);
      Alert.alert('Error', err.message || 'Failed to save statement.');
    }
  };

  return (
    <View className="flex-1 bg-zinc-900">
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} className="px-5 pt-6">
        <Text className="text-white text-3xl font-bold mb-2 text-center">✨ Your Ikigai Statement</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#3B82F6" />
        ) : (
          <View className="space-y-4">
            {generating && (
              <Text className="text-gray-300 text-sm">🔄 Generating statements...</Text>
            )}

            {statements.length > 0 && !generating && (
              <>
                <Text className="text-white text-lg font-semibold mb-2">Choose one:</Text>
                {statements.map((stmt, index) => (
                  <TouchableOpacity
                    key={index}
                    className={`p-4 rounded-2xl ${
                      selectedIndex === index ? 'bg-blue-600' : 'bg-zinc-800'
                    }`}
                    onPress={() => {
                      setSelectedIndex(index);
                      setCustomText('');
                    }}
                  >
                    <Text className="text-white text-base">{stmt}</Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            <View className="mt-6">
              <Text className="text-white text-lg font-semibold mb-2">✍️ Or write your own:</Text>
              <TextInput
                className="bg-zinc-800 text-white rounded-xl px-4 py-3 text-base"
                multiline
                numberOfLines={4}
                value={customText}
                onChangeText={(t) => {
                  setCustomText(t);
                  setSelectedIndex(null);
                }}
                placeholder="Write your custom Ikigai statement..."
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 px-5 pb-6 bg-zinc-900 border-t border-zinc-800">
        <TouchableOpacity
          className={`py-4 rounded-xl ${generating || loading ? 'bg-gray-500' : 'bg-blue-600'}`}
          onPress={handleSaveStatement}
          disabled={generating || loading}
        >
          <Text className="text-white text-center text-lg">
            {generating ? 'Generating...' : '💾 Save My Statement'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
