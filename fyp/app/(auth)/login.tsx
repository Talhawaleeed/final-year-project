import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Keyboard
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const BACKEND = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.100.17:8000';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required');
      return;
    }

    setLoading(true);
    setError('');
    Keyboard.dismiss();

    try {
      const res = await fetch(`${BACKEND}/api/v1/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Login failed');

      const { accessToken } = body.data;

      if (Platform.OS === 'web') {
        await AsyncStorage.setItem('accessToken', accessToken);
      } else {
        await SecureStore.setItemAsync('accessToken', accessToken);
      }

      router.push('/(tabs)/home');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-black-950"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="px-8 py-16"
        keyboardShouldPersistTaps="handled"
      >
        <View className="space-y-12">

          <View className="space-y-3">
            <Text
              style={{
                fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif',
                fontWeight: '900',
                fontSize: 40,
                textAlign: 'center',
                letterSpacing: 1,
                color: 'white'
              }}
            >
              PRISMA
            </Text>

            <Text className="text-zinc-400 text-base text-center leading-6">
              Find clarity, spark growth, and build the life you're meant to lead.
            </Text>
          </View>

          <View className="space-y-5">
            {error !== '' && (
              <Text className="text-red-500 text-center">{error}</Text>
            )}

            <TextInput
              className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700"
              placeholder="Email"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              returnKeyType="next"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={() => Keyboard.dismiss()}
              accessible
              accessibilityLabel="Email input field"
            />

            <TextInput
              className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700"
              placeholder="Password"
              placeholderTextColor="#9ca3af"
              secureTextEntry
              returnKeyType="done"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={handleLogin}
              accessible
              accessibilityLabel="Password input field"
            />

   
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              className="bg-blue-600 py-4 rounded-xl shadow-lg mt-2"
              accessible
              accessibilityLabel="Login button"
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-center font-semibold text-lg">Log In</Text>
              )}
            </TouchableOpacity>
          </View>

          <View className="pt-4 flex-row justify-center space-x-1">
            <Text className="text-zinc-400">Don't have an account?</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text className="text-blue-500 font-semibold">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
