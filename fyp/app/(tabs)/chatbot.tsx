import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, Button,
  FlatList, TouchableOpacity, ActivityIndicator, Platform, Alert, KeyboardAvoidingView
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { v4 as uuid } from 'uuid';
import * as Clipboard from 'expo-clipboard';

type Message = {
  from: 'me' | 'bot';
  text: string;
  payload?: any;
  vague?: boolean;
};

const BACKEND = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : 'http://192.168.1.54:8000';

export default function ChatbotScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [contexts, setContexts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [prioritizationDone, setPrioritizationDone] = useState(false);
  const [finalPicks, setFinalPicks] = useState<{ topLove: string; topGoodAt: string; topWorldNeed: string } | null>(null);
  const [ikigaiStatement, setIkigaiStatement] = useState<string | null>(null);

  const SESSION_KEY = 'ikigai_session_id';

 
  const getToken = async () =>
    Platform.OS === 'web'
      ? AsyncStorage.getItem('accessToken')
      : SecureStore.getItemAsync('accessToken');


  useEffect(() => {
    (async () => {
      const fromParams = params.sessionId;
      const paramId = Array.isArray(fromParams) ? fromParams[0] : fromParams;
      if (paramId) {
        await AsyncStorage.setItem(SESSION_KEY, paramId);
        setSessionId(paramId);
      } else {
        const stored = await AsyncStorage.getItem(SESSION_KEY);
        if (stored) setSessionId(stored);
        else {
          const newId = uuid();
          await AsyncStorage.setItem(SESSION_KEY, newId);
          setSessionId(newId);
        }
      }
    })();
  }, [params.sessionId]);


  useEffect(() => {
    if (!sessionId) return;

    const fetchChatHistory = async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${BACKEND}/history/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } });
        const history = res.data.messages || [];
        setMessages(history.map((m: any) => ({ from: m.sender === 'user' ? 'me' : 'bot', text: m.text })));
        if (!history.length) sendToBot({ eventName: 'WELCOME' });
      } catch (err: any) {
        console.warn('No history or failed to load:', err.message);
        sendToBot({ eventName: 'WELCOME' });
      }
    };

    const checkIfPrioritized = async () => {
      try {
        const token = await getToken();
        const [prioritiesRes, finalRes] = await Promise.all([
          axios.get(`${BACKEND}/summary/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${BACKEND}/final/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
        ]);
        const hasPriorities = prioritiesRes.data?.loves?.length > 0 || prioritiesRes.data?.goodAts?.length > 0 || prioritiesRes.data?.worldNeeds?.length > 0;
        const hasFinal = finalRes?.data?.data?.topLove && finalRes?.data?.data?.topGoodAt && finalRes?.data?.data?.topWorldNeed;
        if (hasFinal) setFinalPicks(finalRes.data.data);
        setPrioritizationDone(hasPriorities || hasFinal);
      } catch (err: any) {
        console.warn(' Could not check prioritization:', err.message);
      }
    };

    fetchChatHistory();
    checkIfPrioritized();
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    (async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${BACKEND}/ikigai-statement/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.data.success && res.data.data?.statement) {
          setIkigaiStatement(res.data.data.statement);
          console.log('🎉 Fetched Ikigai statement:', res.data.data.statement);
        }
      } catch (err: any) {
        if (err.response?.status !== 404) console.warn(' Could not fetch statement:', err.message);
      }
    })();
  }, [sessionId]);

  const sendToBot = useCallback(async ({ text, eventName }: { text?: string; eventName?: string }) => {
    if (!sessionId) return;
    if (text) setMessages(m => [...m, { from: 'me', text }]);
    setLoading(true);
    try {
      const token = await getToken(); if (!token) throw new Error('Not authenticated');
      const body: any = { sessionId, ...(contexts.length && { contexts }), ...(eventName ? { eventName } : { message: text }) };
      const res = await axios.post(`${BACKEND}/chat`, body, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });
      setContexts(res.data.contexts || []);
      setMessages(m => [...m, { from: 'bot', text: res.data.reply, payload: res.data.payload, vague: res.data.vague }]);
      if (res.data.payload?.navigate === 'PRIORITIZE_SCREEN') router.push(`/ikigai/prioritize?sessionId=${encodeURIComponent(sessionId)}&category=love`);
    } catch (err) {
      console.error('SendToBot error:', err);
      Alert.alert('Error', 'Something went wrong. Please try again.');
      setMessages(m => [...m, { from: 'bot', text: '😞 Something went wrong, try again.', vague: false }]);
    } finally { setLoading(false); }
  }, [contexts, sessionId]);

  const resetChat = async () => {
    Alert.alert('Reset Chat', 'Are you sure you want to clear the conversation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset', style: 'destructive', onPress: async () => {
          try {
            const token = await getToken();
            await axios.delete(`${BACKEND}/history/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } });
            setMessages([]); setContexts([]); setPrioritizationDone(false); setFinalPicks(null); setIkigaiStatement(null);
            sendToBot({ eventName: 'WELCOME' });
          } catch {
            Alert.alert('Error', 'Failed to reset chat');
          }
        }
      }
    ]);
  };

  const onSubmit = () => { const t = input.trim(); if (!t) return; sendToBot({ text: t }); setInput(''); };
  const handleChipPress = (fields: any) => { const e = fields?.event?.stringValue || fields?.event?.name; const t = fields?.text?.stringValue; if (e) sendToBot({ eventName: e }); else if (t) sendToBot({ text: t }); };
  const renderMessageItem = ({ item }: { item: Message }) => {
    const isMe = item.from === 'me';
    return (
      <View className={`mx-4 my-2 p-3 max-w-[80%] ${isMe ? 'self-end bg-blue-600 rounded-tl-2xl rounded-tr-xl rounded-bl-2xl' : item.vague ? 'self-start bg-red-600 rounded-tr-2xl rounded-bl-xl rounded-br-2xl' : 'self-start bg-zinc-800 rounded-tr-2xl rounded-bl-xl rounded-br-2xl'}`}>
        <Text className="text-white">{item.text}</Text>
        {item.vague && (<Text className="text-white text-xs mt-1">Hint: Try listing specific hobbies or activities you enjoy.</Text>)}
        {item.payload?.fields?.richContent?.listValue?.values.map((row: any, rI: number) => (
          <View key={rI} className="flex-row flex-wrap mt-2">
            {row.listValue.values.flatMap((cell: any) => {
              const f = cell.structValue.fields;
              if (f.type.stringValue === 'chips') {
                return f.options.listValue.values.map((opt: any, oI: number) => (
                  <TouchableOpacity key={oI} className="bg-blue-500 px-3 py-1 rounded-full mr-2 mb-2" onPress={() => handleChipPress(opt.structValue.fields)} disabled={loading}>
                    <Text className="text-white text-sm">{opt.structValue.fields.text.stringValue}</Text>
                  </TouchableOpacity>
                ));
              }
              return [];
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-black-900" behavior="padding">
      <FlatList
        data={messages}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderMessageItem}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 300 }}
        ref={ref => { if (ref && messages.length) ref.scrollToEnd({ animated: true }); }}
      />

      {/* Final Picks + Generate Button (only if no statement) */}
      {finalPicks && !ikigaiStatement && (
        <View className="absolute bottom-[180px] left-4 right-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
          <Text className="text-white text-base mb-1 font-semibold">🌟 Your Top Ikigai Picks</Text>
          <Text className="text-white">❤️ Love: {finalPicks.topLove}</Text>
          <Text className="text-white">💪 Good at: {finalPicks.topGoodAt}</Text>
          <Text className="text-white">🌍 World needs: {finalPicks.topWorldNeed}</Text>
          <TouchableOpacity onPress={() => router.push(`/ikigai/statement?sessionId=${encodeURIComponent(sessionId)}`)} className="mt-4 bg-purple-600 py-3 px-4 rounded-xl">
            <Text className="text-white text-center font-semibold">✨ Generate My Ikigai Statement</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Saved Ikigai Statement (if exists) */}
      {ikigaiStatement && (
        <View className="absolute bottom-[180px] left-4 right-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
          <Text className="text-white text-base mb-1 font-semibold">📝 Your Ikigai Statement</Text>
          <Text className="text-white mb-4">{ikigaiStatement}</Text>
          <Text className="text-white text-sm mb-2">Copy and paste this into your profile. Then tap "Edit Profile" to update your bio.</Text>
          <View className="flex-row justify-between">
            <TouchableOpacity onPress={async () => { await Clipboard.setStringAsync(ikigaiStatement); Alert.alert('Copied!', 'Your Ikigai statement is now in your clipboard.'); }} className="flex-1 mr-2 bg-blue-500 py-2 px-3 rounded-xl">
              <Text className="text-white text-center font-semibold">Copy Statement</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/edit-profile')} className="flex-1 ml-2 bg-green-600 py-2 px-3 rounded-xl">
              <Text className="text-white text-center font-semibold">Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Prioritize Button (existing) */}
      {messages.length > 0 && messages[messages.length - 1].text.includes('Let’s move forward to the next part of your journey') && !prioritizationDone && (
        <View className="absolute bottom-[120px] left-4 right-4">
          <TouchableOpacity onPress={() => router.push(`/ikigai/prioritize?sessionId=${encodeURIComponent(sessionId)}&category=love`)} className="bg-blue-600 py-3 px-4 rounded-2xl shadow-lg">
            <Text className="text-white text-center text-lg">✨ Start Prioritizing Now</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Input & Reset Bar (existing) */}
      <View className="absolute bottom-0 left-0 right-0 bg-black-950 border-t border-zinc-800 px-4 pt-4 pb-6 space-y-3">
        <TouchableOpacity onPress={resetChat} className="self-start px-3 py-1.5 rounded-full border border-red-600">
          <Text className="text-red-500 text-sm">🗑️ Reset Chat</Text>
        </TouchableOpacity>
        <View className="flex-row items-center">
          <TextInput
            className="flex-1 bg-zinc-800 text-white px-4 py-2 rounded-full mr-2"
            placeholder="Type your message…"
            placeholderTextColor="#6b7280"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={onSubmit}
            returnKeyType="send"
          />
          <Button title="Send" onPress={onSubmit} disabled={loading} color="#3B82F6" />
        </View>
        {loading && <ActivityIndicator size="small" color="#fff" />}
      </View>
    </KeyboardAvoidingView>
  );
}
