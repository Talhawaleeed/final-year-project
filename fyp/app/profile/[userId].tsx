import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Video, ResizeMode } from "expo-av";

const BACKEND =
  Platform.OS === "web"
    ? "http://localhost:8000"
    : "http://192.168.100.17:8000";

export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedGrid, setSelectedGrid] = useState<"posts" | "videos" | "tagged">("posts");
  const [following, setFollowing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const getToken = async () =>
    Platform.OS === "web"
      ? AsyncStorage.getItem("accessToken")
      : SecureStore.getItemAsync("accessToken");

  // Fetch the logged-in user's ID
  const fetchCurrentUserId = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND}/api/v1/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (res.ok) setCurrentUserId(body.data.user._id);
    } catch (err) {
      console.log("Failed to fetch current user ID", err);
    }
  };

  // Load profile details and posts
  const fetchProfile = useCallback(async () => {
    setRefreshing(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Missing auth token");

      // Get user by ID, includes isFollowed flag
      const uRes = await fetch(`${BACKEND}/api/v1/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const uBody = await uRes.json();
      if (!uRes.ok) throw new Error(uBody.message);
      setUser(uBody.data.user);
      setFollowing(!!uBody.data.user.isFollowed);

      // Get that user's posts
      const pRes = await fetch(`${BACKEND}/api/v1/posts/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const pBody = await pRes.json();
      if (!pRes.ok) throw new Error(pBody.message);
      setPosts(pBody.data);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to load profile");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  // Toggle follow/unfollow
  const toggleFollow = async () => {
    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");
      const method = following ? "DELETE" : "POST";
      const res = await fetch(`${BACKEND}/api/v1/users/${userId}/follow`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.message);
      }
      // Immediately update UI
      setFollowing(!following);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchProfile();
      fetchCurrentUserId();
    }
  }, [fetchProfile]);

  if (loading) {
    return (
      <View className="flex-1 bg-black-950 justify-center items-center">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 bg-black-950 justify-center items-center p-4">
        <Text className="text-white">No profile data available.</Text>
      </View>
    );
  }

  const renderGridItem = ({ item }: { item: any }) => {
    const mediaUrl = item.media?.[0];
    const isVideo = mediaUrl?.match(/\.(mp4|mov|webm|ogg)$/i);
    return (
      <TouchableOpacity
        onPress={() =>
          router.push({ pathname: "/post/[postId]", params: { postId: item._id } })
        }
        className="flex-1 aspect-square border border-black-900 m-0.5"
      >
        {mediaUrl ? (
          isVideo ? (
            <Video
              source={{ uri: mediaUrl }}
              resizeMode={ResizeMode.COVER}
              style={{ width: "100%", height: "100%" }}
              isMuted
              shouldPlay={false}
              useNativeControls={false}
            />
          ) : (
            <Image
              source={{ uri: mediaUrl }}
              className="w-full h-full"
              resizeMode="cover"
            />
          )
        ) : (
          <View className="w-full h-full bg-black-800" />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-black-950"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={fetchProfile} tintColor="#fff" />
      }
    >
      {/* Banner + Avatar */}
      <View className="h-48 bg-black-900 relative">
        {user.coverImage ? (
          <Image
            source={{ uri: user.coverImage }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View className="flex-1 bg-black-900" />
        )}
        <View className="absolute -bottom-16 left-4">
          {user.avatar ? (
            <Image
              source={{ uri: user.avatar }}
              className="w-32 h-32 rounded-full border-4 border-black-950"
            />
          ) : (
            <View className="w-32 h-32 rounded-full bg-black-800 border-4 border-black-950 justify-center items-center">
              <Text className="text-4xl text-white">
                {user.username[0]?.toUpperCase()}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Info + Actions + Stats */}
      <View className="mt-20 px-4">
        <View className="flex-row justify-between items-start">
          <View>
            <Text className="text-2xl font-bold text-white">
              {user.fullName || user.username}
            </Text>
            <Text className="text-black-500">
              @{user.username.replace(/^@/, "")}
            </Text>
          </View>
          {currentUserId === userId ? (
            <TouchableOpacity
              onPress={() => router.push("/(auth)/edit-profile")}
              className="px-4 py-2 rounded-full bg-green-600"
            >
              <Text className="text-white font-medium">Edit Profile</Text>
            </TouchableOpacity>
          ) : (
            <View className="flex-row space-x-2">
              <TouchableOpacity
                onPress={toggleFollow}
                className={`px-4 py-2 rounded-full ${
                  following ? "bg-gray-700" : "bg-orange-500"
                }`}
              >
                <Text className="text-white font-medium">
                  {following ? "Unfollow" : "Follow"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  router.push({ pathname: "/messages/new-message", params: { userId } })
                }
                className="px-4 py-2 rounded-full bg-blue-600"
              >
                <Text className="text-white font-medium">Message</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View className="mt-4 bg-black-900 p-4 rounded-2xl">
          <Text className="text-white text-sm">
            I am passionate {user.passion} & my super powers are {user.skills}
            {"\n"}I will use my powers to help {user.mission} so that {user.impact}.
          </Text>
          <Text className="text-black-500 mt-2">{user.vocation}</Text>
        </View>

        <View className="flex-row gap-6 mt-4">
          <TouchableOpacity>
            <Text className="text-white font-bold">
              {user.following?.length || 0}
              <Text className="text-black-500 font-normal"> Following</Text>
            </Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text className="text-white font-bold">
              {user.followers?.length || 0}
              <Text className="text-black-500 font-normal"> Followers</Text>
            </Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text className="text-white font-bold">
              {posts.length}
              <Text className="text-black-500 font-normal"> Posts</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs + Grid */}
      <View className="mt-6 border-t border-black-800">
        <View className="flex-row justify-around mt-2">
          {["Posts", "Videos", "Tagged"].map((tab) => (
            <TouchableOpacity
              key={tab}
              className="py-4"
              onPress={() => setSelectedGrid(tab.toLowerCase() as any)}
            >
              <Text
                className={`text-sm font-medium ${
                  selectedGrid === tab.toLowerCase()
                    ? "text-white border-b-2 border-white"
                    : "text-black-500"
                }`}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={posts}
          keyExtractor={(item) => item._id}
          renderItem={renderGridItem}
          numColumns={3}
          scrollEnabled={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </ScrollView>
  );
}
