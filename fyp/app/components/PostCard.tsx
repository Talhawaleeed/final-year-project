import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  Animated, TextInput, FlatList, Image, Alert, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Heart, MessageCircle, Mic } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';

type Props = { postId: string; autoOpenComments?: boolean };

interface Comment {
  _id: string;
  user: {
    _id: string;
    username: string;
    avatar?: string;
    fullName?: string;
  };
  commentType: 'text' | 'voice';
  content?: string;
  voiceNoteUrl?: string;
}

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.100.17:8000';
const MAX_THRESHOLD = 30;
const PAGE_SIZE = 20;

export default function PostCard({ postId, autoOpenComments = false }: Props) {
  const router = useRouter();

  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(0);
  const [loadingPulse, setLoadingPulse] = useState(false);
  const fillAnim = useRef(new Animated.Value(0)).current;

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [textComment, setTextComment] = useState('');
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [sending, setSending] = useState(false);

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const [cntRes, stRes] = await Promise.all([
          fetch(`${BACKEND}/api/v1/pulses/post/${postId}/count`),
          fetch(`${BACKEND}/api/v1/pulses/post/${postId}/status`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        const cntB = await cntRes.json();
        const stB = await stRes.json();
        setCount(cntB.data);
        setLiked(stB.data.liked);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [postId]);

  useEffect(() => {
    const pct = Math.min(count / MAX_THRESHOLD, 1);
    Animated.timing(fillAnim, {
      toValue: pct * 100,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [count]);

  useEffect(() => {
    if (autoOpenComments) {
      setShowComments(true);
      loadComments();
    }
  }, [autoOpenComments]);

  const togglePulse = async () => {
    setLoadingPulse(true);
    try {
      const token = await getToken();
      if (liked) {
        await fetch(`${BACKEND}/api/v1/pulses/post/${postId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        setCount(c => c - 1);
      } else {
        await fetch(`${BACKEND}/api/v1/pulses`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ postId })
        });
        setCount(c => c + 1);
      }
      setLiked(l => !l);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPulse(false);
    }
  };

  const getBarColor = () => {
    if (count >= MAX_THRESHOLD) return 'rainbow';
    if (count >= 20) return '#F97316';
    if (count >= 10) return '#FBBF24';
    if (count > 0) return '#A3E635';
    return '#374151';
  };

  const widthStyle = fillAnim.interpolate({
    inputRange: [0, 100], outputRange: ['0%', '100%']
  });

  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `${BACKEND}/api/v1/comments/post/${postId}?page=1&limit=${PAGE_SIZE}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const b = await res.json();
      setComments(b.data.comments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingComments(false);
    }
  };

  const toggleComments = () => {
    if (!showComments) loadComments();
    setShowComments(s => !s);
  };

  const sendTextComment = async () => {
    if (!textComment.trim()) return;
    setSending(true);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          post: postId,
          content: textComment,
          commentType: 'text'
        })
      });
      const b = await res.json();
      if (!res.ok) throw new Error(b.message);
      setTextComment('');
      loadComments();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSending(false);
    }
  };

  const onRecordPress = async () => {
    try {
      if (!recording) {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission required', 'Cannot record without permission');
          return;
        }
        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
        const rec = new Audio.Recording();
        await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HighQuality);
        await rec.startAsync();
        setRecording(rec);
      } else {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI()!;
        setRecording(null);
        const token = await getToken();
        const form = new FormData();
        form.append('post', postId);
        form.append('commentType', 'voice');
        const name = uri.split('/').pop()!;
        const ext = /\.(\w+)$/.exec(name);
        form.append('voiceNote', { uri, name, type: ext ? `audio/${ext[1]}` : 'audio' } as any);
        const res = await fetch(`${BACKEND}/api/v1/comments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          },
          body: form
        });
        const b = await res.json();
        if (!res.ok) throw new Error(b.message);
        loadComments();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const goToProfile = (userId: string) =>
    router.push({ pathname: '/profile/[userId]', params: { userId } });

  return (

    <View className="bg-gray-800 p-4 rounded-2xl shadow mt-1 mb-4">
  {/* Pulse/Comment Row */}
  <View className="flex-row items-center">
    <TouchableOpacity onPress={togglePulse} disabled={loadingPulse}>
      {loadingPulse
        ? <ActivityIndicator color="#FFF" />
        : <Heart className={`w-6 h-6 ${liked ? 'text-blue-500' : 'text-gray-400'}`} />}
    </TouchableOpacity>
    <Text className="text-white ml-2">{count}</Text>

    <View className="flex-1 mx-4 h-1 bg-gray-700 rounded overflow-hidden">
      {getBarColor() === 'rainbow' ? (
        <Animated.View style={{ width: widthStyle, height: '100%' }}>
          <LinearGradient
            colors={['#60A5FA', '#3B82F6', '#06B6D4', '#9333EA']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      ) : (
        <Animated.View style={{
          width: widthStyle,
          height: '100%',
          backgroundColor: getBarColor()
        }} />
      )}
    </View>

    <TouchableOpacity onPress={toggleComments} className="mr-4">
      <MessageCircle className="w-6 h-6 text-gray-400" />
    </TouchableOpacity>

  </View>

  {/* Comments Panel */}
  {showComments && (
    <View className="mt-4 border-t border-gray-700 pt-3">
      {loadingComments ? (
        <ActivityIndicator color="#FFF" />
      ) : (
        <View style={{ maxHeight: 300 }}>
          <FlatList
            scrollEnabled={false}
            data={comments}
            keyExtractor={c => c._id}
            renderItem={({ item }) => (
              <View className="flex-row items-start bg-gray-700 rounded-lg p-3 mb-3">
                <TouchableOpacity onPress={() => goToProfile(item.user._id)}>
                  <Image
                    source={{ uri: item.user.avatar ?? 'https://via.placeholder.com/40' }}
                    className="w-10 h-10 rounded-full mr-3 border border-gray-600"
                  />
                </TouchableOpacity>
                <View className="flex-1">
                  <View className="flex-row gap-2">
                    <TouchableOpacity onPress={() => goToProfile(item.user._id)}>
                      <Text className="text-white font-bold">{item.user.fullName}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => goToProfile(item.user._id)}>
                      <Text className="text-gray-300">@{item.user.username}</Text>
                    </TouchableOpacity>
                  </View>
                  {item.commentType === 'text' ? (
                    <Text className="text-gray-300">{item.content}</Text>
                  ) : (
                    <TouchableOpacity>
                      <Text className="text-blue-500">▶️ Play voice</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* New Comment Input */}
      <View className="flex-row items-center mt-2">
        <TextInput
          className="flex-1 bg-gray-700 text-white rounded-full px-3 py-2"
          placeholder="Write a comment…"
          placeholderTextColor="#666"
          value={textComment}
          onChangeText={setTextComment}
        />
        <TouchableOpacity onPress={sendTextComment} disabled={sending} className="ml-3">
          <Text className="text-blue-500 font-semibold">Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  )}
</View>

    
  );
}
