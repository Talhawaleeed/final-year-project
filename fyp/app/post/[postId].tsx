import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Video, ResizeMode } from 'expo-av';
import PostCard from '../components/PostCard';
import moment from 'moment';

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.100.17:8000';

export default function PostDetailScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const maxContentWidth = Math.min(width, 480); // responsive limit

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');

  useEffect(() => {
    if (!postId) return;
    (async () => {
      setLoading(true);
      try {
        const token = await getToken();
        const res = await fetch(`${BACKEND}/api/v1/posts/${postId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const b = await res.json();
        if (!res.ok) throw new Error(b.message);
        setPost(b.data);
      } catch (e: any) {
        console.error('❌ Failed to load post:', e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [postId]);

  if (loading) {
    return (
      <View className="flex-1 bg-gray-900 justify-center items-center">
        <ActivityIndicator size="large" color="#FFF" />
      </View>
    );
  }

  if (!post) {
    return (
      <View className="flex-1 bg-gray-900 justify-center items-center p-4">
        <Text className="text-gray-400">Post not found.</Text>
      </View>
    );
  }

  const timeDisplay = moment(post.createdAt).isAfter(moment().subtract(24, 'hours'))
    ? moment(post.createdAt).fromNow(true)
    : moment(post.createdAt).format('MMM D');

  return (
    <ScrollView className="flex-1 bg-gray-900">
      {/* User Header */}
      <View className="flex-row justify-between items-start px-4 pt-4 mb-4">
        <View className="flex-row items-center">
          <Image
            source={{ uri: post.user.avatar }}
            className="w-10 h-10 rounded-full mr-3 border border-gray-700"
          />
          <View>
            <Text className="text-white font-bold">{post.user.fullName || 'Unknown'}</Text>
            <Text className="text-gray-400 text-sm">@{post.user.username || 'unknown'}</Text>
          </View>
        </View>
        <Text className="text-gray-400 text-xs">{timeDisplay}</Text>
      </View>

      {/* Post Content */}
      {post.content && (
        <Text className="text-white px-4 mb-4 text-base leading-relaxed">
          {post.content}
        </Text>
      )}

      {/* Media Section */}
      {post.media?.length > 0 && (
        <View className="w-full items-center px-4">
          {post.media.map((uri: string, i: number) => {
            const isVideo = uri.match(/\.(mp4|mov|webm|ogg)$/i);
            return isVideo ? (
              <View
                key={i}
                style={{
                  width: maxContentWidth,
                  aspectRatio: 9 / 16,
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: 'black',
                  marginBottom: 16,
                }}
              >
                <Video
                  source={{ uri }}
                  useNativeControls
                  resizeMode={ResizeMode.COVER}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
            ) : (
              <Image
                key={i}
                source={{ uri }}
                resizeMode="cover"
                style={{
                  width: maxContentWidth,
                  aspectRatio: 1,
                  borderRadius: 12,
                  marginBottom: 16,
                }}
              />
            );
          })}
        </View>
      )}

      {/* Comments Section */}
      <View className="px-4 pb-10">
        <PostCard postId={postId} autoOpenComments />
      </View>
    </ScrollView>
  );
}
