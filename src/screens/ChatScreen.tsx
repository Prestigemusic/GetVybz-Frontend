// src/screens/ChatScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { io } from "socket.io-client";
import axios from "axios";

const BACKEND_URL = "http://10.0.2.2:8000"; 
// Android emulator use 10.0.2.2 instead of localhost
// Replace with your server IP when testing on a device

const socket = io(BACKEND_URL);

export default function ChatScreen({ route }) {
  const { userId, otherUserId, token } = route.params;

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  // Register on socket connect
  useEffect(() => {
    socket.emit("register", userId);

    // Fetch old conversation
    const fetchMessages = async () => {
      try {
        const res = await axios.get(
          `${BACKEND_URL}/api/messages/${otherUserId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessages(res.data || []);
      } catch (err) {
        console.error("❌ Error fetching messages:", err.response?.data || err);
      }
    };

    fetchMessages();

    // Listen for new messages
    socket.on("newMessage", (msg) => {
      if (
        (msg.sender === userId && msg.receiver === otherUserId) ||
        (msg.sender === otherUserId && msg.receiver === userId)
      ) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    return () => {
      socket.off("newMessage");
    };
  }, [userId, otherUserId]);

  // Send a message
  const sendMessage = async () => {
    if (!text.trim()) return;
    socket.emit("sendMessage", {
      sender: userId,
      receiver: otherUserId,
      content: text.trim(),
    });
    setText("");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.message,
              item.sender === userId ? styles.myMessage : styles.theirMessage,
            ]}
          >
            <Text style={styles.messageText}>{item.content}</Text>
          </View>
        )}
        contentContainerStyle={{ padding: 10 }}
      />

      <View style={styles.inputContainer}>
        <TextInput
          value={text}
          onChangeText={setText}
          style={styles.input}
          placeholder="Type a message..."
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={{ color: "#fff" }}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  message: {
    maxWidth: "70%",
    padding: 10,
    borderRadius: 10,
    marginVertical: 4,
  },
  myMessage: {
    backgroundColor: "#007AFF",
    alignSelf: "flex-end",
    borderBottomRightRadius: 0,
  },
  theirMessage: {
    backgroundColor: "#E5E5EA",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 0,
  },
  messageText: { color: "#000" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#ddd",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 10,
  },
  sendBtn: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
});
