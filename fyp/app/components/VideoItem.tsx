import React from 'react'
import { View, TouchableOpacity, Text } from 'react-native'
import { useVideoPlayer, VideoView } from 'expo-video'

export default function VideoItem({
  uri,
  onRemove,
}: {
  uri: string
  onRemove: () => void
}) {
  const player = useVideoPlayer(uri, p => p.pause())

  return (
    <View className="relative mr-3 mb-3">
      <VideoView
        player={player}
        style={{ width: 96, height: 96, borderRadius: 8 }}
        allowsFullscreen
        allowsPictureInPicture
      />
      <TouchableOpacity
        onPress={onRemove}
        className="absolute -top-2 -right-2 bg-red-500 rounded-full w-6 h-6 items-center justify-center"
      >
        <Text className="text-white text-xs font-bold">X</Text>
      </TouchableOpacity>
    </View>
  )
}
