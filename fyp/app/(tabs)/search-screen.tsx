import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const BACKEND =
  Platform.OS === 'web'
    ? 'http://localhost:8000'
    : 'http://192.168.100.17:8000';

type UserItem = {
  _id: string;
  username: string;
  fullName: string;
  avatar: string;
};

type PostItem = {
  _id: string;
  content: string;
  user: { username: string; avatar: string };
};

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'people' | 'posts'>('people');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState<UserItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  const doSearch = useCallback(async () => {
    const term = query.trim();
    if (!term) {
      setUsers([]);
      setPosts([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      const url =
        mode === 'people'
          ? `${BACKEND}/api/v1/users/search?query=${encodeURIComponent(term)}`
          : `${BACKEND}/api/v1/posts/search?query=${encodeURIComponent(term)}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Search failed');
      if (mode === 'people') setUsers(body.data);
      else setPosts(body.data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [query, mode]);

  useEffect(() => {
    const t = setTimeout(doSearch, 300);
    return () => clearTimeout(t);
  }, [query, mode]);

  const renderUser = ({ item }: { item: UserItem }) => (
    <TouchableOpacity
      className="flex-row items-center p-4 border-b border-gray-700"
      onPress={() =>
        router.push({ pathname: '/profile/[userId]', params: { userId: item._id } })
      }
    >
      <Image source={{ uri: item.avatar }} className="w-12 h-12 rounded-full mr-4 border border-gray-600" />
      <View>
        <Text className="text-white font-semibold">@{item.username}</Text>
        <Text className="text-gray-400">{item.fullName}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderPost = ({ item }: { item: PostItem }) => (
    <TouchableOpacity
      className="flex-row p-4 border-b border-gray-700"
      onPress={() =>
        router.push({ pathname: '/post/[postId]', params: { postId: item._id } })
      }
    >
      <Image source={{ uri: item.user.avatar }} className="w-12 h-12 rounded-full mr-4 border border-gray-600" />
      <View className="flex-1">
        <Text className="text-white font-semibold">@{item.user.username}</Text>
        <Text className="text-gray-300 mt-1" numberOfLines={2}>
          {item.content}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-900">
      {/* Header */}
      <View className="py-4 bg-gray-900 border-b border-gray-700">
        <Text className="text-white text-2xl font-bold text-center">Search</Text>
      </View>

      {/* Search Input */}
      <View className="px-4 py-3 bg-gray-800 border-b border-gray-700">
        <TextInput
          className="bg-gray-700 text-white rounded-full px-4 py-2 text-base"
          placeholder="Search..."
          placeholderTextColor="#aaa"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
        />
      </View>

      {/* Tabs */}
      <View className="flex-row justify-around bg-gray-900 border-b border-gray-700">
        {['people', 'posts'].map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMode(m as any)}
            className={`px-4 pb-2 ${
              mode === m ? 'border-b-2 border-blue-600' : ''
            }`}
          >
            <Text
              className={`text-lg ${
                mode === m ? 'text-blue-600 font-bold' : 'text-gray-400'
              }`}
            >
              {m === 'people' ? 'People' : 'Posts'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Results */}
      {loading ? (
        <ActivityIndicator className="mt-6" color="#3b82f6" />
      ) : error ? (
        <Text className="text-red-400 text-center mt-4">{error}</Text>
      ) : mode === 'people' ? (
        users.length === 0 ? (
          <Text className="text-gray-500 text-center mt-6">No users found</Text>
        ) : (
          <FlatList
            data={users}
            keyExtractor={(item) => item._id}
            renderItem={renderUser}
          />
        )
      ) : posts.length === 0 ? (
        <Text className="text-gray-500 text-center mt-6">No posts found</Text>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item._id}
          renderItem={renderPost}
        />
      )}
    </SafeAreaView>
  );
}
