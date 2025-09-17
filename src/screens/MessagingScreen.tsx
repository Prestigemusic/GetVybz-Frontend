// src/screens/MessagingScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { apiGet } from "../api/client";

export default function MessagingScreen() {
  const [messages, setMessages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMessages() {
      try {
        const data = await apiGet("/api/messages");
        setMessages(data.messages || []);
      } catch (err: any) {
        console.error("Messages error:", err);
        setMessages(["❌ Could not fetch messages"]);
      } finally {
        setLoading(false);
      }
    }
    loadMessages();
  }, []);

  const renderMessage = ({ item, index }: { item: string; index: number }) => (
    <View style={styles.messageItem}>
      <Text style={styles.messageText}>- {item}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📩 Messages:</Text>
      {loading ? (
        <Text style={styles.loadingText}>Loading messages...</Text>
      ) : (
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item, index) => index.toString()}
          style={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#1E1E2F',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  list: {
    flex: 1,
  },
  messageItem: {
    backgroundColor: '#303045',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
  },
  messageText: {
    color: '#fff',
    fontSize: 16,
  },
  loadingText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});