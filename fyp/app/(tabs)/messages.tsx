import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert, Platform, Image } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { collection, query, where, orderBy, Timestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebaseConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.100.17:8000';

type ConversationItem = {
  id: string;
  participants: string[];
  lastMessage?: string;
  updatedAt?: Timestamp;
  unreadCounts?: Record<string, number>;
};

type UserInfo = {
  fullName: string;
  username: string;
  avatar: string;
};

export default function MessagesScreen() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  const fetchCurrentUserId = async () => {
    const token = await getToken();
    const res = await fetch(`${BACKEND}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) return data.data.user._id;
    throw new Error(data.message);
  };

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        const userId = await fetchCurrentUserId();
        setCurrentUserId(userId);

        const q = query(
          collection(db, 'conversations'),
          where('participants', 'array-contains', userId),
          orderBy('updatedAt', 'desc')
        );

        unsubscribe = onSnapshot(q, snapshot => {
          const convoData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ConversationItem[];

          convoData.sort((a, b) => {
            const aHasMsg = typeof a.lastMessage === 'string' && a.lastMessage.trim() !== '';
            const bHasMsg = typeof b.lastMessage === 'string' && b.lastMessage.trim() !== '';

            if (aHasMsg && !bHasMsg) return -1;
            if (!aHasMsg && bHasMsg) return 1;

            const aTime = a.updatedAt?.toDate()?.getTime() || 0;
            const bTime = b.updatedAt?.toDate()?.getTime() || 0;

            return bTime - aTime;
          });

          setConversations(convoData);
        });
      } catch (err: any) {
        Alert.alert('Error', err.message);
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
    }, [currentUserId])
  );

  const getOtherUserInfo = async (userId: string): Promise<UserInfo> => {
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) return data.data.user;
      throw new Error(data.message);
    } catch {
      return { fullName: 'Unknown', username: 'unknown', avatar: '' };
    }
  };

  const formatTimestamp = (ts?: Timestamp) =>
    ts?.toDate ? dayjs(ts.toDate()).fromNow() : '';


  const renderItem = ({ item }: { item: ConversationItem }) => {
  const otherUserId = item.participants.find((id) => id !== currentUserId);
  const unread = item.unreadCounts?.[currentUserId!] || 0;
  const isUnread = unread > 0;

  return (
    <TouchableOpacity
      className={`rounded-lg p-3 mb-3 ${isUnread ? 'bg-gray-700' : 'bg-gray-800'}`}
      onPress={() =>
        router.push({ pathname: '/messages/[conversationId]', params: { conversationId: item.id } })
      }
    >
      <View className="flex-row justify-between items-center">
        <UserDisplay otherUserId={otherUserId!} getOtherUserInfo={getOtherUserInfo} />
        {isUnread && (
          <View className="bg-red-500 px-2 py-1 rounded-full ml-2">
            <Text className="text-white text-xs font-bold">{unread}</Text>
          </View>
        )}
      </View>

      {item.lastMessage ? (
        <Text
          className={`mt-1 text-sm ${isUnread ? 'text-white font-semibold' : 'text-gray-400'}`}
          numberOfLines={1}
        >
          {item.lastMessage}
        </Text>
      ) : null}

      <Text className="text-gray-500 text-xs mt-1">{formatTimestamp(item.updatedAt)}</Text>
    </TouchableOpacity>
  );
};


  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-900">
        <ActivityIndicator color="#FFF" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-900 p-4">
      <Text className="text-white text-2xl font-bold mb-4">Messages</Text>
      {conversations.length === 0 ? (
        <Text className="text-gray-400 text-center mt-20">No conversations yet.</Text>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </View>
  );
}

const UserDisplay = ({ otherUserId, getOtherUserInfo }: { otherUserId: string; getOtherUserInfo: (userId: string) => Promise<UserInfo> }) => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  useEffect(() => {
    (async () => {
      const data = await getOtherUserInfo(otherUserId);
      setUserInfo(data);
    })();
  }, []);

  if (!userInfo) return <ActivityIndicator color="#FFF" size="small" />;

  return (
    <View className="flex-row items-center">
      {userInfo.avatar ? (
        <Image
          source={{ uri: userInfo.avatar }}
          className="w-10 h-10 rounded-full mr-3 border border-gray-700"
        />
      ) : (
        <View className="w-10 h-10 rounded-full bg-gray-600 mr-3" />
      )}
      <View>
        <Text className="text-white text-lg font-semibold">{userInfo.fullName}</Text>
        <Text className="text-gray-400">@{userInfo.username}</Text>
      </View>
    </View>
  );
};
