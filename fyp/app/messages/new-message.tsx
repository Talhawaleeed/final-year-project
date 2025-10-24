import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebaseConfig';

const BACKEND = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.100.17:8000';

export default function NewMessageScreen() {
  const { userId: passedUserId } = useLocalSearchParams<{ userId?: string }>();
  const [users, setUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const router = useRouter();

  // Platform-safe token fetcher
  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  // Get current user ID from backend
  const fetchCurrentUserId = async () => {
    const token = await getToken();
    const res = await fetch(`${BACKEND}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) setCurrentUserId(data.data.user._id);
    else throw new Error(data.message);
  };

  // Checks if a conversation already exists, else creates one
  const startConversation = async (otherUserId: string) => {
    if (!currentUserId) return;
    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', currentUserId)
      );
      const snapshot = await getDocs(q);

      let existingConversation = null;
      snapshot.forEach(doc => {
        const participants = doc.data().participants;
        if (participants.includes(otherUserId)) {
          existingConversation = doc.id;
        }
      });

      if (existingConversation) {
        // Navigate to existing conversation
        router.replace({ pathname: '/messages/[conversationId]', params: { conversationId: existingConversation } });
      } else {
        // Create new conversation
        const newDoc = await addDoc(collection(db, 'conversations'), {
          participants: [currentUserId, otherUserId],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastMessage: '',
          unreadCounts: {
            [currentUserId]: 0,
            [otherUserId]: 0,
          },
        });
        router.replace({ pathname: '/messages/[conversationId]', params: { conversationId: newDoc.id } });
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to start conversation.');
    }
  };

  // Auto-start conversation if userId is passed in params
  useEffect(() => {
    (async () => {
      try {
        await fetchCurrentUserId();
      } catch (err: any) {
        Alert.alert('Error', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Once userId and currentUserId are both known
  useEffect(() => {
    if (!loading && passedUserId && currentUserId) {
      startConversation(passedUserId);
    }
  }, [passedUserId, currentUserId, loading]);

  // Manual user search
  const fetchUsers = async (queryText: string) => {
    if (!queryText.trim()) return;
    setSearching(true);
    try {
      const token = await getToken();
      const url = `${BACKEND}/api/v1/users/search?query=${encodeURIComponent(queryText)}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setUsers(data.data);
      else throw new Error(data.message);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSearching(false);
    }
  };

  if (loading || (passedUserId && !currentUserId)) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-900">
        <ActivityIndicator color="#FFF" />
      </View>
    );
  }

  // Normal manual message UI (if no userId passed)
  return (
    <View className="flex-1 bg-gray-900">

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-900">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-orange-500 font-bold text-lg">{'< Back'}</Text>
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg">Start New Message</Text>
        <View className="w-12" /> {/* spacer */}
      </View>

      {/* Search Input */}
      <View className="flex-row items-center px-4 py-2 bg-gray-900">
        <TextInput
          placeholder="Search users..."
          placeholderTextColor="#aaa"
          value={searchQuery}
          onChangeText={setSearchQuery}
          className="flex-1 text-white px-4 py-2 bg-gray-800 rounded-full"
        />
        <TouchableOpacity
          onPress={() => searchQuery.trim() && fetchUsers(searchQuery)}
          disabled={!searchQuery.trim() || searching}
          className={`ml-2 px-4 py-2 rounded-full ${
            !searchQuery.trim() || searching ? 'bg-gray-600' : 'bg-orange-500'
          }`}
        >
          {searching ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text className="text-white font-bold">Search</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Users List */}
      <FlatList
        data={users.filter(u => u._id !== currentUserId)}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            className="bg-gray-800 rounded-2xl px-4 py-3 mb-3"
            onPress={() => startConversation(item._id)}
          >
            <Text className="text-white text-lg font-semibold">{item.fullName}</Text>
            <Text className="text-gray-400 text-sm">@{item.username}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
