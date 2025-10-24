import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { PlusCircle } from "lucide-react-native";

const BACKEND =
  Platform.OS === "web"
    ? "http://localhost:8000"
    : "http://192.168.100.17:8000";

export default function EditProfileScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [ikigai, setIkigai] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarChanged, setAvatarChanged] = useState(false);

  const getToken = async () =>
    Platform.OS === "web"
      ? AsyncStorage.getItem("accessToken")
      : SecureStore.getItemAsync("accessToken");

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("Not authenticated");
        const res = await fetch(`${BACKEND}/api/v1/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message);

        const me = body.data.user;
        setUsername(me.username);
        setFullName(me.fullName || "");
        if (me.dateOfBirth) {
          setDateOfBirth(new Date(me.dateOfBirth).toISOString().split("T")[0]);
        }
        setAvatarUri(me.avatar || null);

        if (me.ikigaiStatement) {
          setIkigai(me.ikigaiStatement);
        }
      } catch (err: any) {
        Alert.alert("Error", err.message);
        router.back();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "We need access to your photos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });
    if (!result.canceled && result.assets[0].uri) {
      setAvatarUri(result.assets[0].uri);
      setAvatarChanged(true);
    }
  };

  const handleSave = async () => {
    if (!username.trim() || !fullName.trim() || !dateOfBirth) {
      Alert.alert("Missing fields", "Username, full name & DOB are required.");
      return;
    }
    setSaving(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated.");

      const detailsRes = await fetch(`${BACKEND}/api/v1/users/profile-details`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: username.trim(),
          fullName: fullName.trim(),
          dateOfBirth,
          ikigaiStatement: ikigai.trim(),
        }),
      });
      const detailsBody = await detailsRes.json();
      if (!detailsRes.ok) throw new Error(detailsBody.message || "Save failed.");

      if (avatarChanged && avatarUri) {
        const form = new FormData();
        if (Platform.OS === "web") {
          const resp = await fetch(avatarUri);
          const blob = await resp.blob();
          form.append("avatar", new File([blob], "avatar.jpg", { type: blob.type }));
        } else {
          form.append("avatar", {
            uri: avatarUri,
            name: "avatar.jpg",
            type: "image/jpeg",
          } as any);
        }
        const picRes = await fetch(
          `${BACKEND}/api/v1/users/profile-picture`,
          {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          }
        );
        const picBody = await picRes.json();
        if (!picRes.ok) throw new Error(picBody.message || "Avatar upload failed.");
      }

      router.back();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-black-950 justify-center items-center">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-black-950 p-5">
      {/* Avatar Picker */}
      <View className="items-center mb-6">
        <TouchableOpacity onPress={pickAvatar} activeOpacity={0.7}>
          <View className="relative">
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                className="w-24 h-24 rounded-full border border-zinc-700"
              />
            ) : (
              <View className="w-24 h-24 rounded-full bg-zinc-800 border border-zinc-700" />
            )}
            <View className="absolute bottom-0 right-0 bg-zinc-700 rounded-full p-1 border border-zinc-500">
              <PlusCircle size={20} color="#fff" />
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Form Fields */}
      {[
        { label: "Username", value: username, setter: setUsername },
        { label: "Full Name", value: fullName, setter: setFullName },
        { label: "Date of Birth (YYYY-MM-DD)", value: dateOfBirth, setter: setDateOfBirth },
      ].map(({ label, value, setter }) => (
        <View key={label} className="mb-5">
          <Text className="text-gray-400 mb-1">{label}</Text>
          <TextInput
            value={value}
            onChangeText={setter}
            placeholder={label}
            placeholderTextColor="#777"
            className="bg-zinc-800 text-white rounded-lg px-4 py-3 border border-zinc-700"
          />
        </View>
      ))}

      {/* Ikigai Statement */}
      <View className="mb-5">
        <Text className="text-gray-400 mb-1">Ikigai Statement</Text>
        <TextInput
          value={ikigai}
          onChangeText={setIkigai}
          placeholder="Write your Ikigai statement"
          placeholderTextColor="#777"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          className="bg-zinc-800 text-white rounded-lg px-4 py-3 border border-zinc-700"
        />
      </View>

      {/* Cancel / Save */}
      <View className="flex-row justify-between mt-8 space-x-3">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-1 bg-zinc-700 py-3 rounded-full border border-zinc-600"
        >
          <Text className="text-center text-white font-medium">Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          className="flex-1 bg-blue-500 py-3 rounded-full border border-indigo-500"
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-center text-white font-semibold">Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
