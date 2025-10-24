import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const BACKEND = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.100.17:8000';

export default function ProfileDetailsScreen() {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [dob, setDob] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDateChange = (_: any, selected?: Date) => {
    if (selected) setDob(selected);
    setShowPicker(false);
  };

  const getToken = async () => {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem('accessToken');
    } else {
      return await SecureStore.getItemAsync('accessToken');
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim() || !username.trim()) {
      setError('Name and handle are required');
      return;
    }

    if (username.includes(' ')) {
      setError('Username should not contain spaces');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const token = await getToken();

      const res = await fetch(`${BACKEND}/api/v1/users/profile-details`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName,
          username,
          dateOfBirth: dob.toISOString(),
        }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Save failed');
      router.push('/(auth)/profile-picture');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-black-950"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="px-6 py-20"
        keyboardShouldPersistTaps="handled"
      >
        <View className="space-y-10">
          <View className="space-y-2">
            <Text className="text-white text-3xl font-bold text-center">Tell us about yourself</Text>
            <Text className="text-zinc-400 text-base text-center">
              Complete your profile to help others connect with you.
            </Text>
          </View>

          <View className="space-y-5">
            {error !== '' && <Text className="text-red-500 text-center">{error}</Text>}

            <TextInput
              className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700"
              placeholder="Full Name"
              placeholderTextColor="#9ca3af"
              value={fullName}
              onChangeText={setFullName}
            />

            <TextInput
              className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700"
              placeholder="Username (handle)"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />

            {Platform.OS === 'web' ? (
              <input
                type="date"
                value={dob.toISOString().split('T')[0]}
                onChange={(e) => setDob(new Date(e.target.value))}
                className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700 w-full"
                max={new Date().toISOString().split('T')[0]}
              />
            ) : (
              <>
                <TouchableOpacity
                  onPress={() => setShowPicker(true)}
                  className="bg-zinc-800 px-5 py-4 rounded-xl border border-zinc-700"
                >
                  <Text className="text-white">{dob.toDateString()}</Text>
                </TouchableOpacity>
                {showPicker && (
                  <DateTimePicker
                    value={dob}
                    mode="date"
                    display="default"
                    maximumDate={new Date()}
                    onChange={handleDateChange}
                  />
                )}
              </>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              className="bg-blue-600 py-4 rounded-xl shadow-lg mt-2"
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-center font-semibold text-lg">Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

