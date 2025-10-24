// ✅ CreatePostScreen.tsx (Frontend - Fixed & Optimized)
import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import VideoItem from '../components/VideoItem'


const BACKEND = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.100.17:8000'


type MediaFile = { uri: string; type: 'image' | 'video' }


export default function CreatePostScreen() {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const [loading, setLoading] = useState(false)


  const getToken = async () =>
    Platform.OS === 'web'
      ? await AsyncStorage.getItem('accessToken')
      : await SecureStore.getItemAsync('accessToken')


  const pickMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      return Alert.alert('Permission required', 'We need access to your media.')
    }


    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      selectionLimit: 5 - mediaFiles.length,
      quality: 0.7,
    })


    if (!result.canceled && result.assets) {
      const newFiles = result.assets.map((a) => ({
        uri: a.uri,
        type: a.type as 'image' | 'video',
      }))
      setMediaFiles((prev) => [...prev, ...newFiles].slice(0, 5))
    }
  }


  const removeMedia = (uri: string) => {
    setMediaFiles((prev) => prev.filter((f) => f.uri !== uri))
  }


  const handleSubmit = async () => {
    if (!content.trim() && mediaFiles.length === 0) {
      return Alert.alert('Validation', 'Add text or at least one media file.')
    }


    setLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Not authenticated.')


      const form = new FormData()
      form.append('content', content.trim())


      for (const file of mediaFiles) {
        const filename = file.uri.split('/').pop() || 'file.mp4'
        const ext = /\.(\w+)$/.exec(filename)?.[1] || (file.type === 'video' ? 'mp4' : 'jpg')
        const mimeType = file.type === 'video' ? 'video/mp4' : `image/${ext}`


        let filePart: any
        if (Platform.OS === 'web') {
          const blob = await fetch(file.uri).then((r) => r.blob())
          filePart = new File([blob], filename, { type: mimeType })
        } else {
          filePart = { uri: file.uri, name: filename, type: mimeType }
        }


        form.append('media', filePart)
      }


      const res = await fetch(`${BACKEND}/api/v1/posts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      })


      const body = await res.json()
      if (!res.ok) throw new Error(body.message || 'Upload failed.')


      router.back()
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setLoading(false)
    }
  }


  return (
    <ScrollView className="flex-1 bg-gray-900 px-4 py-6">
      <Text className="text-orange-400 text-2xl font-bold mb-4 text-center">Create Post</Text>


      <TextInput
        multiline
        placeholder="What's on your mind?"
        placeholderTextColor="#aaa"
        value={content}
        onChangeText={setContent}
        className="bg-gray-800 text-white rounded-lg px-4 py-3 mb-6 min-h-[120px]"
      />


      {mediaFiles.length > 0 && (
        <View className="flex-row flex-wrap mb-6">
          {mediaFiles.map((file) => {
            return file.type === 'image' ? (
              <View key={file.uri} className="relative mr-3 mb-3">
                <Image
                  source={{ uri: file.uri }}
                  className="w-24 h-24 rounded-lg border border-gray-600"
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => removeMedia(file.uri)}
                  className="absolute -top-2 -right-2 bg-red-500 rounded-full w-6 h-6 items-center justify-center"
                >
                  <Text className="text-white text-xs font-bold">X</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <VideoItem
                key={file.uri}
                uri={file.uri}
                onRemove={() => removeMedia(file.uri)}
              />
            )
          })}
        </View>
      )}


      <TouchableOpacity onPress={pickMedia} className="bg-gray-700 rounded-full px-6 py-3 mb-6">
        <Text className="text-white text-center font-medium">Add Images or Videos</Text>
      </TouchableOpacity>


      <TouchableOpacity onPress={handleSubmit} disabled={loading} className="bg-orange-500 rounded-full px-6 py-3">
        <Text className="text-white text-center font-semibold">
          {loading ? 'Posting...' : 'Post'}
        </Text>
      </TouchableOpacity>


      {loading && <ActivityIndicator className="mt-4" color="#fff" />}
    </ScrollView>
  )
}




