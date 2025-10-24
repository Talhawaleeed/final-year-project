import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
  Dimensions,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import PostCard from './PostCard'; // ✅ Make sure the path is correct

const BACKEND =
  Platform.OS === 'web'
    ? 'http://localhost:8000'
    : 'http://192.168.100.17:8000';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface PostItemProps {
  post: any;
  onDeleted?: () => void;
}

const PostItem = ({ post, onDeleted }: PostItemProps) => {
  const router = useRouter();
  const [menuVisible, setMenuVisible] = useState(false);

  const goToPost = () => router.push(`/post/${post._id}`);

  const deletePost = async () => {
    try {
      setMenuVisible(false);
      const token =
        Platform.OS === 'web'
          ? await AsyncStorage.getItem('accessToken')
          : await SecureStore.getItemAsync('accessToken');

      const res = await fetch(`${BACKEND}/api/v1/posts/${post._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const body = await res.json();

      if (!res.ok) throw new Error(body.message);
      Alert.alert('Deleted!', 'Post has been removed.');
      onDeleted?.();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to delete post');
    }
  };

  const renderMedia = () => {
    if (!post.media?.length) return null;

    const uri = post.media[0];
    const isVideo = uri.match(/\.(mp4|mov|webm|ogg)$/i);
    const width = Math.min(SCREEN_WIDTH, 500);
    const height = isVideo ? width * (9 / 16) : width;

    return isVideo ? (
      <TouchableOpacity onPress={goToPost} activeOpacity={0.95}>
        <VideoView
          player={useVideoPlayer(uri)}
          allowsFullscreen
          allowsPictureInPicture
          className="rounded-xl mb-3 bg-black"
          style={{ width, height }}
        />
      </TouchableOpacity>
    ) : (
      <TouchableOpacity onPress={goToPost} activeOpacity={0.95}>
        <Image
          source={{ uri }}
          resizeMode="cover"
          className="rounded-xl mb-3 bg-gray-900"
          style={{ width, height }}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View className="w-full bg-gray-900 mb-6 pb-2 rounded-2xl">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-2">
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: '/profile/[userId]',
              params: { userId: post.user._id },
            })
          }
          className="flex-row items-center"
        >
          <Image
            source={{ uri: post.user.avatar }}
            className="w-10 h-10 rounded-full mr-3 border border-gray-700"
          />
          <View>
            <Text className="text-white font-bold">
              {post.user.fullName || 'Unknown'}
            </Text>
            <Text className="text-gray-400 text-sm">
              @{post.user.username || 'unknown'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setMenuVisible(true)}>
          <FontAwesome name="ellipsis-v" size={18} color="#888" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      {post.content ? (
        <Text className="text-white px-4 pb-2">{post.content}</Text>
      ) : null}

      {/* Media */}
      <View className="w-full items-center px-4">{renderMedia()}</View>

      {/* ✅ PostCard (pulses + comments) */}
      <View className="px-4">
        <PostCard postId={post._id} />
      </View>

      {/* Modal for Delete */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
          <View className="flex-1 bg-black/30 justify-end">
            <View className="bg-zinc-900 py-4 rounded-t-xl px-4 space-y-3">
              <TouchableOpacity
                onPress={deletePost}
                className="py-3 border-b border-zinc-700"
              >
                <Text className="text-red-500 text-center text-base font-semibold">
                  🗑️ Delete Post
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMenuVisible(false)}
                className="py-3"
              >
                <Text className="text-white text-center text-base">Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

export default PostItem;
