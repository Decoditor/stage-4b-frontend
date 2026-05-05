// src/services/messageService.js
import api from "./api";
import { encryptMessage, decryptMessage } from "../utils/crypto";

// Send an encrypted message
export const sendEncryptedMessage = async (
  toUserId,
  messageText,
  recipientPublicKeyJwk,
) => {
  try {
    const encryptedPackage = await encryptMessage(
      messageText,
      recipientPublicKeyJwk,
    );

    const response = await api.post("/messages", {
      toUserId: toUserId,
      encryptedContent: JSON.stringify(encryptedPackage),
      originalText: messageText, // Make sure this line exists!
    });

    return response.data;
  } catch (error) {
    console.error("Failed to send encrypted message:", error);
    throw new Error("Failed to encrypt and send message");
  }
};

// Fetch and decrypt messages
export const fetchAndDecryptMessages = async (privateKey, currentUserId) => {
  try {
    console.log("📥 Fetching messages...");
    const response = await api.get("/messages");
    const messages = response.data.messages || [];

    console.log(`📨 Received ${messages.length} messages`);

    // Decrypt each message
    const decryptedMessages = await Promise.all(
      messages.map(async (message) => {
        // If the message is sent by current user, we don't need to decrypt
        if (message.from_user_id === currentUserId) {
          return {
            ...message,
            decryptedContent: "✨ Message sent",
            decryptedSuccessfully: true,
            isSentByMe: true,
          };
        }

        // Otherwise decrypt received message
        try {
          const encryptedPackage = JSON.parse(message.encrypted_content);
          const decryptedText = await decryptMessage(
            encryptedPackage,
            privateKey,
          );

          return {
            ...message,
            decryptedContent: decryptedText,
            decryptedSuccessfully: true,
            isSentByMe: false,
          };
        } catch (error) {
          console.error(`Failed to decrypt message ${message.id}:`, error);
          return {
            ...message,
            decryptedContent: "🔒 Failed to decrypt message",
            decryptedSuccessfully: false,
            isSentByMe: false,
          };
        }
      }),
    );

    return decryptedMessages;
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    throw new Error("Failed to fetch messages");
  }
};

// Search for users
export const searchUsersByUsername = async (query) => {
  try {
    const response = await api.get(
      `/users/search?q=${encodeURIComponent(query)}`,
    );
    return response.data.users || [];
  } catch (error) {
    console.error("Failed to search users:", error);
    throw new Error("Failed to search users");
  }
};

// Get user's public key
export const fetchUserPublicKey = async (userId) => {
  try {
    const response = await api.get(`/users/${userId}/public-key`);
    return response.data.publicKey;
  } catch (error) {
    console.error("Failed to fetch public key:", error);
    throw new Error("Failed to fetch recipient's public key");
  }
};
