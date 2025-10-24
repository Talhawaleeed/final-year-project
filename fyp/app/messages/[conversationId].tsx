import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import {
  collection,
  query,
  orderBy,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  onSnapshot,
  getDoc,
  increment,
} from 'firebase/firestore';
import { db } from '../lib/firebaseConfig';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const BACKEND = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.100.17:8000';

export default function ChatScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const router = useRouter();

  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUserId, setOtherUserId] = useState<string | null>(null);
  const [otherUserInfo, setOtherUserInfo] = useState<any>(null);

  const flatListRef = useRef<FlatList>(null);

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  const fetchCurrentUserId = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setCurrentUserId(data.data.user._id);
      else throw new Error(data.message);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load user.');
    }
  };

  const fetchOtherUserInfo = async (id: string) => {
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setOtherUserInfo(data.data.user);
    } catch (err: any) {
      console.error('Failed to fetch user info:', err.message);
    }
  };

  const resetUnreadCount = async () => {
    if (!currentUserId || !conversationId) return;
    try {
      const convoRef = doc(db, 'conversations', conversationId);
      await updateDoc(convoRef, {
        [`unreadCounts.${currentUserId}`]: 0,
      });
    } catch (err: any) {
      console.error('Failed to reset unread count:', err.message);
    }
  };

  useEffect(() => {
    fetchCurrentUserId();
  }, []);

  useEffect(() => {
    if (!conversationId) return;

    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, snapshot => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    });

    return () => unsubscribe();
  }, [conversationId]);

  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const convoSnap = await getDoc(doc(db, 'conversations', conversationId));
        const participants = convoSnap.data()?.participants || [];
        const other = participants.find((id: string) => id !== currentUserId);
        setOtherUserId(other || null);
        if (other) await fetchOtherUserInfo(other);
      } catch (err: any) {
        console.error('Error fetching participants:', err.message);
      }
    };

    if (currentUserId) fetchParticipants();
  }, [conversationId, currentUserId]);

  useFocusEffect(
    useCallback(() => {
      if (conversationId && currentUserId) {
        resetUnreadCount();
      }
    }, [conversationId, currentUserId])
  );

  const sendMessage = async () => {
    if (!messageText.trim() || !currentUserId || !conversationId || !otherUserId) return;

    setSending(true);

    try {
      await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
        text: messageText.trim(),
        senderId: currentUserId,
        createdAt: serverTimestamp(),
      });

      const convoRef = doc(db, 'conversations', conversationId);
      await updateDoc(convoRef, {
        lastMessage: messageText.trim(),
        updatedAt: serverTimestamp(),
        [`unreadCounts.${otherUserId}`]: increment(1),
      });

      setMessageText('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp?: any) =>
    timestamp?.toDate ? dayjs(timestamp.toDate()).format('hh:mm A') : '';

  const renderItem = ({ item }: { item: any }) => (
    <View
      style={{
        backgroundColor: item.senderId === currentUserId ? '#1f2937' : '#f97316',
        padding: 10,
        marginVertical: 5,
        alignSelf: item.senderId === currentUserId ? 'flex-end' : 'flex-start',
        borderRadius: 16,
        maxWidth: '80%',
      }}
    >
      <Text style={{ color: '#fff' }}>{item.text}</Text>
      <Text style={{ color: '#ccc', fontSize: 12, marginTop: 4, textAlign: 'right' }}>
        {formatTime(item.createdAt)}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0f172a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: '#1e293b', backgroundColor: '#0f172a' }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: '#3b82f6', fontWeight: 'bold', fontSize: 18 }}>{'< Back'}</Text>
        </TouchableOpacity>
        {otherUserInfo ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {otherUserInfo.avatar ? (
              <Image source={{ uri: otherUserInfo.avatar }} style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }} />
            ) : (
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#475569', marginRight: 8, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                  {otherUserInfo?.username?.[0]?.toUpperCase() || '?'}
                </Text>
              </View>
            )}
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}>{otherUserInfo.fullName}</Text>
          </View>
        ) : (
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}>Chat</Text>
        )}
        <View style={{ width: 48 }} />
      </View>

      {/* Messages */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : messages.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: '#94a3b8' }}>Start the conversation 🗨️</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />
      )}

      {/* Input */}
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#0f172a', borderTopWidth: 1, borderTopColor: '#1e293b' }}>
        <TextInput
          value={messageText}
          onChangeText={setMessageText}
          placeholder="Type your message..."
          placeholderTextColor="#94a3b8"
          style={{ flex: 1, color: '#fff', backgroundColor: '#1e293b', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999 }}
        />
        <TouchableOpacity
          onPress={sendMessage}
          disabled={!messageText.trim() || sending}
          style={{ marginLeft: 8, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: !messageText.trim() || sending ? '#64748b' : '#f97316' }}
        >
          {sending ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}













// improve ui





