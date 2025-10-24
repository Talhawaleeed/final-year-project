import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Alert,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { PlusCircle } from "lucide-react-native";
import { Video, ResizeMode } from "expo-av";

const BACKEND =
  Platform.OS === "web"
    ? "http://localhost:8000"
    : "http://192.168.100.17:8000";

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [taggedPosts, setTaggedPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedGrid, setSelectedGrid] = useState("posts");

  const { width: screenWidth } = Dimensions.get("window");
  const numColumns = 3;
  const itemSize = useMemo(() => screenWidth / numColumns, [screenWidth, numColumns]);

  const getToken = async () =>
    Platform.OS === "web"
      ? AsyncStorage.getItem("accessToken")
      : SecureStore.getItemAsync("accessToken");

  const getSessionId = async () =>
    Platform.OS === "web"
      ? AsyncStorage.getItem("sessionId")
      : SecureStore.getItemAsync("sessionId");

  const pickBanner = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "We need access to your photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });

    if (result.canceled) return;

    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated.");
      const uri = result.assets[0].uri;
      const form = new FormData();

      if (Platform.OS === "web") {
        const resp = await fetch(uri);
        const blob = await resp.blob();
        const file = new File([blob], "banner.jpg", { type: blob.type });
        form.append("banner", file);
      } else {
        form.append("banner", {
          uri,
          name: "banner.jpg",
          type: "image/jpeg",
        } as any);
      }

      const res = await fetch(`${BACKEND}/api/v1/users/banner`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Upload failed.");
      setUser(body.data);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    setLoading(true);

    try {
      const token = await getToken();
      if (!token) throw new Error("Missing authentication token");

      const userRes = await fetch(`${BACKEND}/api/v1/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const userData = await userRes.json();
      if (!userRes.ok) throw new Error(userData.message);

      setUser(userData.data.user);

      const postsRes = await fetch(
        `${BACKEND}/api/v1/posts/user/${userData.data.user._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const postsData = await postsRes.json();
      if (!postsRes.ok) throw new Error(postsData.message);
      setPosts(postsData.data);

      const taggedRes = await fetch(
        `${BACKEND}/api/v1/posts/tagged/${userData.data.user._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const taggedData = await taggedRes.json();
      if (!taggedRes.ok) throw new Error(taggedData.message);
      setTaggedPosts(taggedData.data);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);




const renderGridItem = ({ item }: { item: any }) => {
  const mediaUrl = item.media?.[0];
  const isVideo = mediaUrl && /\.(mp4|mov|webm|ogg)$/i.test(mediaUrl);

  return (
    <TouchableOpacity
      onPress={() =>
        router.push({ pathname: "/post/[postId]", params: { postId: item._id } })
      }
      style={{
        width: itemSize,
        height: itemSize,
        overflow: "hidden", // ensures no extra spacing or black bars
        backgroundColor: "#000", // fallback color
      }}
    >
      {mediaUrl ? (
        isVideo ? (
          <Video
            source={{ uri: mediaUrl }}
            style={{
              width: "100%",
              height: "100%",
              ...(Platform.OS === "web" ? { objectFit: "cover" } : {}),
            }}
            shouldPlay={false}
            isMuted
            isLooping={false}
            useNativeControls={false}
            resizeMode={ResizeMode.COVER} // crops edges to fill box
            posterSource={
              Platform.OS === "web"
                ? { uri: mediaUrl + "#t=0.1" }
                : undefined
            }
          />
        ) : (
          <Image
            source={{ uri: mediaUrl }}
            style={{
              width: "100%",
              height: "100%",
              ...(Platform.OS === "web" ? { objectFit: "cover" } : {}),
            }}
            resizeMode="cover"
          />
        )
      ) : (
        <View className="flex-1 justify-center items-center p-2 bg-black-800">
          <Text className="text-white text-xs text-center" numberOfLines={4}>
            {item.prompt || item.content || "No content"}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};



  const filteredPosts =
    selectedGrid === "videos"
      ? posts.filter((item) => {
          const mediaUrl = item.media?.[0];
          return mediaUrl && /\.(mp4|mov|webm|ogg)$/i.test(mediaUrl);
        })
      : selectedGrid === "tagged"
      ? taggedPosts
      : posts;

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
        <Text className="text-white">No profile data available</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-black-950"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchData} tintColor="#fff" />}
    >
      <TouchableOpacity onPress={pickBanner} activeOpacity={0.7}>
        <View className="h-48 bg-black-900 relative">
          {user.coverImage ? (
            <Image source={{ uri: user.coverImage }} className="w-full h-full" resizeMode="cover" />
          ) : (
            <View className="flex-1 bg-black-900" />
          )}
          <TouchableOpacity
            onPress={pickBanner}
            style={{
              position: "absolute",
              top: 15,
              right: 15,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "center",
              alignItems: "center",
            }}
            activeOpacity={0.7}
          >
            <PlusCircle size={20} color="white" />
          </TouchableOpacity>
          <View className="absolute -bottom-16 left-4">
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} className="w-32 h-32 rounded-full border-4 border-black-950" />
            ) : (
              <View className="w-32 h-32 rounded-full bg-black-800 border-4 border-black-950 justify-center items-center">
                <Text className="text-4xl text-white">{user.username[0]?.toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View className="mt-20 px-4">
        <View className="flex-row justify-between items-start">
          <View>
            <Text className="text-2xl font-bold text-white">{user.fullName}</Text>
            <Text className="text-black-500">@{user.username}</Text>
          </View>
          <TouchableOpacity
            className="bg-black-900 px-6 py-2 rounded-full border border-black-700"
            onPress={() => router.push("/edit-profile")}
          >
            <Text className="text-white font-medium">Edit profile</Text>
          </TouchableOpacity>
        </View>

        {/* Ikigai Section */}
        <TouchableOpacity
          onPress={() => router.push("/edit-profile")}
          activeOpacity={0.7}
          className="mt-4 bg-black-900 p-4 rounded-2xl border border-black-700"
        >
          {user.ikigaiStatement ? (
            <>
              <Text className="text-white text-sm">{user.ikigaiStatement}</Text>
              <Text className="text-black-500 mt-2 italic">Tap to edit your Ikigai 🧭</Text>
            </>
          ) : (
            <Text className="text-black-500 text-sm italic">
              You haven't written your Ikigai yet. Tap here to add 🧭
            </Text>
          )}
        </TouchableOpacity>

        <View className="flex-row gap-6 mt-4">
          <Text className="text-white font-bold">
            {user.following?.length || 0}
            <Text className="text-black-500 font-normal"> Following</Text>
          </Text>
          <Text className="text-white font-bold">
            {user.followers?.length || 0}
            <Text className="text-black-500 font-normal"> Followers</Text>
          </Text>
          <Text className="text-white font-bold">
            {posts.length}
            <Text className="text-black-500 font-normal"> Posts</Text>
          </Text>
        </View>
      </View>

      <View className="mt-6 border-t border-black-800">
        <View className="flex-row justify-around mt-2">
          {["Posts", "Videos", "Tagged"].map((tab) => (
            <TouchableOpacity key={tab} className="py-4" onPress={() => setSelectedGrid(tab.toLowerCase())}>
              <Text
                className={`text-sm font-medium ${
                  selectedGrid === tab.toLowerCase() ? "text-white border-b-2 border-white" : "text-black-500"
                }`}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <FlatList
          data={filteredPosts}
          keyExtractor={(item) => item._id}
          renderItem={renderGridItem}
          numColumns={numColumns}
          scrollEnabled={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </ScrollView>
  );
}
