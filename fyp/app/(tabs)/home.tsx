import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Text,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebaseConfig';
import PostItem from '../components/PostItem';


const BACKEND =
  Platform.OS === 'web'
    ? 'http://localhost:8000'
    : 'http://192.168.100.17:8000';


export default function HomeScreen() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);


  const router = useRouter();


  const getToken = async () =>
    Platform.OS === 'web'
      ? await AsyncStorage.getItem('accessToken')
      : await SecureStore.getItemAsync('accessToken');


  const fetchCurrentUserId = async () => {
    const token = await getToken();
    const res = await fetch(`${BACKEND}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) return data.data.user._id;
    throw new Error(data.message);
  };


  const fetchPosts = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/posts`, {
        headers: { Authorization: `Bearer ${token}` },
      });


      const body = await res.json();
      if (!res.ok) throw new Error(body.message);


      setPosts(Array.isArray(body.data) ? body.data : []);
    } catch (err) {
      console.error('Error loading posts:', err);
    } finally {
      setLoading(false);
    }
  };


  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPosts();
    setRefreshing(false);
  }, []);


  useEffect(() => {
    fetchPosts();
  }, []);


  useEffect(() => {
    let unsubscribe: () => void;


    const startRealtimeUnreadListener = async () => {
      try {
        const userId = await fetchCurrentUserId();
        setCurrentUserId(userId);


        const convQuery = query(
          collection(db, 'conversations'),
          where('participants', 'array-contains', userId)
        );


        unsubscribe = onSnapshot(convQuery, (snapshot) => {
          let totalUnread = 0;
          snapshot.forEach((doc) => {
            const data = doc.data();
            const count = data.unreadCounts?.[userId] || 0;
            totalUnread += count;
          });
          setUnreadCount(totalUnread);
        });
      } catch (err) {
        console.error('Realtime unread error:', err);
      }
    };


    startRealtimeUnreadListener();


    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);


  return (
    <View className="flex-1 bg-gray-900 pt-2">
      {/* Header with title and message icon */}
      <View className="py-4 px-4 bg-gray-900 border-b border-gray-800 flex-row justify-between items-center">
        <Text className="text-orange-400 text-2xl font-bold">Prisma</Text>
        <TouchableOpacity onPress={() => router.push('/messages')} className="relative">
          <Ionicons name="chatbubble-ellipses-outline" size={24} color="#f97316" />
          {unreadCount > 0 && (
            <View className="absolute -top-2 -right-2 bg-red-500 rounded-full w-5 h-5 justify-center items-center">
              <Text className="text-white text-xs font-bold">{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>


      {/* Main Feed */}
      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#fff" />
        </View>
      ) : posts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-white text-lg">No posts yet.</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <PostItem
              post={item}
              onDeleted={() =>
                setPosts((prev) => prev.filter((p) => p._id !== item._id))
              }
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#fff"
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}
    </View>
  );
}






