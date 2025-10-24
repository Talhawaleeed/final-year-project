import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { useRouter } from 'expo-router'

const BACKEND =
  Platform.OS === 'web'
    ? 'http://localhost:8000'
    : 'http://192.168.100.17:8000'

const PAGE_SIZE = 20

export default function NotificationsScreen() {
  const router = useRouter()
  const [notes, setNotes] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken')

  const fetchNotifications = useCallback(
    async (reset = false) => {
      if (loading) return
      setLoading(true)
      try {
        const token = await getToken()
        const currentPage = reset ? 1 : page
        const res = await fetch(
          `${BACKEND}/api/v1/notifications?page=${currentPage}&limit=${PAGE_SIZE}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )
        const body = await res.json()
        if (!res.ok) throw new Error(body.message || 'Failed to load notifications')
        const { notifications, total } = body.data

        setNotes(prev => reset ? notifications : [...prev, ...notifications])
        const loadedCount = reset ? notifications.length : notes.length + notifications.length
        setHasMore(loadedCount < total)
        setPage(reset ? 2 : page + 1)
      } catch (err: any) {
        console.error('Notifications load error:', err.message)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [page, loading, notes.length]
  )

  const handlePress = async (notif: any) => {
    try {
      const token = await getToken()
      await fetch(`${BACKEND}/api/v1/notifications/${notif._id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      })

      setNotes(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n))

      if (notif.type === 'follow') {
        router.push(`/profile/${notif.actor._id}`)
      } else {
        router.push(`/post/${notif.post._id}`)
      }
    } catch (err: any) {
      console.error('Mark read / navigate error:', err.message)
    }
  }

  useEffect(() => {
    fetchNotifications(true)
  }, [])

  const onRefresh = () => {
    setRefreshing(true)
    fetchNotifications(true)
  }

  const onEndReached = () => {
    if (hasMore && !loading) fetchNotifications()
  }

  const renderItem = ({ item }: { item: any }) => {
    const actor = item.actor
    let message = ''
    switch (item.type) {
      case 'follow':
        message = `${actor.username} started following you.`
        break
      case 'comment':
        message = `${actor.username} commented on your post.`
        break
      case 'pulse':
        message = `${actor.username} liked your post.`
        break
      default:
        message = 'You have a new notification.'
    }
    return (
      <TouchableOpacity
        className={`flex-row items-center px-4 py-3 border-b border-gray-800 ${
          item.isRead ? 'bg-gray-900' : 'bg-gray-800'
        }`}
        onPress={() => handlePress(item)}
      >
        <Image
          source={{ uri: actor.avatar }}
          className="w-10 h-10 rounded-full mr-4 border border-gray-600"
        />
        <View className="flex-1">
          <Text className="text-white text-sm font-medium">{message}</Text>
          <Text className="text-xs text-gray-400 mt-1">
            {new Date(item.createdAt).toLocaleString()}
          </Text>
        </View>
      </TouchableOpacity>
    )
  }

  if (loading && notes.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-900">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    )
  }

  return (
    <View className="flex-1 bg-gray-900">
      <Text className="text-white text-2xl font-bold text-center my-4">
        Notifications
      </Text>

      {notes.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-400">No notifications yet.</Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={n => n._id}
          renderItem={renderItem}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
          }
          ListFooterComponent={
            loading ? <ActivityIndicator className="my-4" color="#3b82f6" /> : null
          }
        />
      )}
    </View>
  )
}
