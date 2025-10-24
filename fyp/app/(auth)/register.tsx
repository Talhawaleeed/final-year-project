import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView
} from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const BACKEND = Platform.OS === 'web'
    ? 'http://localhost:8000'
    : 'http://192.168.100.17:8000';

async function saveAccessToken(key: string, value: string) {
    try {
        if (Platform.OS === 'web') {
            await AsyncStorage.setItem(key, value);
        } else {
            await SecureStore.setItemAsync(key, value);
        }
    } catch (error: any) {
        console.error("Error saving access token:", error);
        throw error;
    }
}

export default function RegisterScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!email || !password) {
            setError('Email and password are required');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`${BACKEND}/api/v1/users/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const body = await res.json();
            if (!res.ok) throw new Error(body.message || 'Registration failed');

            await saveAccessToken('accessToken', body.data.accessToken);
            router.push('/(auth)/profile-details');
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
                className="px-8 py-16"
                keyboardShouldPersistTaps="handled"
            >
                <View className="space-y-12">

                    <View className="space-y-1">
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
                            Know yourself. Shape your future. Make your mark.
                        </Text>
                    </View>

                    <View className="space-y-2">
                        <Text className="text-white text-xl font-semibold text-center">
                            Create Your Account
                        </Text>
                        <Text className="text-zinc-400 text-sm text-center">
                            Unlock insights and start your self-discovery.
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
                            autoCapitalize="none"
                            value={email}
                            onChangeText={setEmail}
                        />

                        <TextInput
                            className="bg-zinc-800 text-white px-5 py-4 rounded-xl border border-zinc-700"
                            placeholder="Password"
                            placeholderTextColor="#9ca3af"
                            secureTextEntry
                            value={password}
                            onChangeText={setPassword}
                        />

                        <TouchableOpacity
                            onPress={handleRegister}
                            disabled={loading}
                            className="bg-blue-600 py-4 rounded-xl shadow-lg mt-3"
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text className="text-white text-center font-semibold text-lg">
                                    Register
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    <View className="pt-4 flex-row justify-center space-x-1">
                        <Text className="text-zinc-400">Already have an account?</Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                            <Text className="text-blue-500 font-semibold">Log In</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
