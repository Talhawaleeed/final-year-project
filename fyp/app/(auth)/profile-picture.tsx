import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { Camera, ImagePlus, UserCircle, CheckCircle, AlertTriangle } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.100.17:8000';

export default function ProfilePictureScreen() {
  const [image, setImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission required', 'Camera access is needed to take a profile photo.');
        }
      }
    })();
  }, []);

  const getToken = async () => {
    try {
      if (Platform.OS === 'web') {
        return AsyncStorage.getItem('accessToken');
      } else {
        return SecureStore.getItemAsync('accessToken');
      }
    } catch {
      setUploadError('Authentication error. Please log in again.');
      throw new Error('Authentication error. Please log in again.');
    }
  };

  const handleImageSelect = useCallback(async (source: 'camera' | 'library') => {
    try {
      const picker =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.5,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.5,
            });

      if (!picker.canceled) {
        setImage(picker.assets[0].uri);
        setUploadError(null);
      }
    } catch (err: any) {
      setUploadError(`Error selecting image: ${err.message}`);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    }
  }, []);

  const handleUpload = useCallback(async () => {
    if (!image) {
      setUploadError('No image selected.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const token = await getToken();
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const resp = await fetch(image);
        const blob = await resp.blob();
        formData.append('avatar', blob, 'avatar.jpg');
      } else {
        formData.append('avatar', {
          uri: image,
          type: 'image/jpeg',
          name: 'avatar.jpg',
        } as any);
      }

      const res = await fetch(`${BACKEND}/api/v1/users/profile-picture`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const body = await res.json();
      if (!res.ok) {
        let msg = body?.message || 'Avatar upload failed';
        if (res.status === 401) msg = 'Authentication failed. Please log in again.';
        else if (res.status === 413) msg = 'Image too large. Please select a smaller one.';
        throw new Error(msg);
      }

      setUploadSuccess(true);
      setTimeout(() => {
        setUploadSuccess(false);
        router.push('/(auth)/welcome');
      }, 2000);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload avatar.');
      Alert.alert('Upload Error', err.message);
    } finally {
      setIsUploading(false);
    }
  }, [image]);

  const avatarBorderClass = useMemo(() => {
    if (uploadSuccess) return 'border-green-500';
    if (uploadError) return 'border-red-500';
    return 'border-zinc-700';
  }, [uploadSuccess, uploadError]);

  return (
    <View className="flex-1 bg-black-950 items-center justify-center px-6 py-16">
      <View className="space-y-8 w-full max-w-md">
        <View className="space-y-2">
          <Text className="text-white text-3xl font-bold text-center">
            {uploadSuccess ? 'Avatar Updated!' : 'Add a Profile Picture'}
          </Text>
          <Text className="text-zinc-400 text-base text-center">
            Upload a photo so people can recognize you.
          </Text>
        </View>

        <View
          className={`relative w-32 h-32 rounded-full border-2 ${avatarBorderClass} overflow-hidden items-center justify-center self-center`}
        >
          {uploadSuccess ? (
            <CheckCircle size={64} color="#22c55e" />
          ) : image ? (
            <Image
              source={{ uri: image }}
              style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
            />
          ) : (
            <UserCircle size={64} color="#71717a" />
          )}
        </View>

        {uploadError && (
          <View className="bg-red-500/20 p-3 rounded-md flex-row items-center space-x-2">
            <AlertTriangle color="#f87171" size={20} />
            <Text className="text-red-500">{uploadError}</Text>
          </View>
        )}

        {!uploadSuccess && (
          <>
            <View className="flex-row justify-center space-x-4">
              <TouchableOpacity
                onPress={() => handleImageSelect('camera')}
                disabled={isUploading}
                className="bg-zinc-800 px-4 py-2 rounded-md flex-row items-center"
              >
                <Camera size={20} color="#d4d4d8" className="mr-2" />
                <Text className="text-white">Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleImageSelect('library')}
                disabled={isUploading}
                className="bg-zinc-800 px-4 py-2 rounded-md flex-row items-center"
              >
                <ImagePlus size={20} color="#d4d4d8" className="mr-2" />
                <Text className="text-white">Choose Library</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleUpload}
              disabled={isUploading}
              className="bg-blue-600 py-3 rounded-xl shadow-lg mt-4"
            >
              {isUploading ? (
                <View className="flex-row items-center justify-center">
                  <ActivityIndicator color="#fff" className="mr-2" />
                  <Text className="text-white">Uploading...</Text>
                </View>
              ) : (
                <Text className="text-white text-center font-semibold text-lg">
                  Upload Avatar
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}
