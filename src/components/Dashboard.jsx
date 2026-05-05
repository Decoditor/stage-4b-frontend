// src/components/Dashboard.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  sendEncryptedMessage,
  searchUsersByUsername,
  fetchUserPublicKey,
} from "../services/messageService";
import api from "../services/api";

function Dashboard() {
  const { user, privateKey, logout } = useAuth();
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const isMounted = useRef(true);

  // Load conversations
  const loadConversations = useCallback(async () => {
    if (!user) return;

    try {
      const response = await api.get("/conversations");
      if (isMounted.current) {
        setConversations(response.data.conversations || []);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }, [user]);

  // Load messages for selected user
  const loadMessages = useCallback(async () => {
    if (!privateKey || !selectedUser || !user) return;

    setLoading(true);
    try {
      const response = await api.get("/messages");
      const allMessages = response.data.messages || [];

      const conversationMessages = allMessages.filter(
        (msg) =>
          (msg.from_user_id === selectedUser.user_id &&
            msg.to_user_id === user.id) ||
          (msg.from_user_id === user.id &&
            msg.to_user_id === selectedUser.user_id),
      );

      const processedMessages = [];

      for (const msg of conversationMessages) {
        if (msg.from_user_id === user.id) {
          const displayText = msg.original_text || "Message sent";
          processedMessages.push({
            ...msg,
            decryptedContent: displayText,
            isOwn: true,
          });
        } else {
          try {
            const encryptedPackage = JSON.parse(msg.encrypted_content);
            const decryptedText = await decryptMessage(
              encryptedPackage,
              privateKey,
            );
            processedMessages.push({
              ...msg,
              decryptedContent: decryptedText,
              isOwn: false,
            });
          } catch (error) {
            console.error(`Decryption failed for message ${msg.id}:`, error);
            processedMessages.push({
              ...msg,
              decryptedContent: "🔒 Failed to decrypt",
              isOwn: false,
            });
          }
        }
      }

      processedMessages.sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at),
      );

      setMessages(processedMessages);
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setLoading(false);
    }
  }, [privateKey, selectedUser, user]);

  // Initial load
  useEffect(() => {
    isMounted.current = true;
    if (user) {
      loadConversations();
    }
    return () => {
      isMounted.current = false;
    };
  }, [user, loadConversations]);

  // Load messages when selected user changes
  useEffect(() => {
    if (selectedUser && privateKey) {
      loadMessages();
      // On mobile, hide sidebar when a chat is selected
      if (window.innerWidth < 768) {
        setShowSidebar(false);
      }
    }
  }, [selectedUser, privateKey, loadMessages]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedUser && privateKey && isMounted.current) {
        loadMessages();
      }
      if (user && isMounted.current) {
        loadConversations();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedUser, privateKey, user, loadMessages, loadConversations]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setShowSidebar(true);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleSendMessage = async () => {
    if (!selectedUser || !messageInput.trim() || sending) return;

    const messageText = messageInput;
    setSending(true);
    setMessageInput("");

    const tempId = Date.now();
    const tempMessage = {
      id: tempId,
      from_user_id: user.id,
      to_user_id: selectedUser.user_id,
      decryptedContent: messageText,
      isOwn: true,
      created_at: new Date().toISOString(),
      isTemp: true,
    };
    setMessages((prev) => [...prev, tempMessage]);

    try {
      const publicKeyJwk = await fetchUserPublicKey(selectedUser.user_id);
      if (!publicKeyJwk) throw new Error("No public key");

      await sendEncryptedMessage(
        selectedUser.user_id,
        messageText,
        publicKeyJwk,
      );

      await loadMessages();
      await loadConversations();
    } catch (error) {
      console.error("Failed to send:", error);
      alert("Failed to send: " + error.message);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setMessageInput(messageText);
    } finally {
      setSending(false);
    }
  };

  const handleSearchUsers = async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await searchUsersByUsername(searchQuery);
      setSearchResults(results.filter((r) => r.id !== user?.id));
    } catch (error) {
      console.error("Search failed:", error);
      alert("Failed to search users");
    }
  };

  const handleStartNewChat = (contact) => {
    setSelectedUser({
      user_id: contact.id,
      username: contact.username,
    });
    setShowNewChat(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleBackToChats = () => {
    setShowSidebar(true);
    setSelectedUser(null);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-950">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 sm:px-6 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-3">
            {/* Mobile back button */}
            {!showSidebar && selectedUser && (
              <button
                onClick={handleBackToChats}
                className="md:hidden p-2 -ml-2 text-gray-400 hover:text-white"
              >
                ←
              </button>
            )}
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm">🔐</span>
            </div>
            <h1 className="text-white font-semibold text-lg sm:text-xl">
              WhisperBox
            </h1>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <span className="text-gray-300 text-xs sm:text-sm hidden sm:inline">
              {user?.username}
            </span>
            <button
              onClick={logout}
              className="px-2 sm:px-3 py-1 bg-red-500/20 text-red-300 rounded-lg text-xs sm:text-sm hover:bg-red-500/30 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar - Conditionally show on mobile */}
        <div
          className={`
            ${showSidebar ? "flex" : "hidden md:flex"}
            w-full md:w-80 bg-gray-900 border-r border-gray-800 flex-col
            absolute md:relative inset-0 z-10 md:z-auto
          `}
        >
          <div className="p-4 border-b border-gray-800">
            <button
              onClick={() => setShowNewChat(true)}
              className="w-full bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors text-sm sm:text-base"
            >
              + New Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations.map((conv) => (
              <div
                key={conv.user_id}
                onClick={() => setSelectedUser(conv)}
                className={`p-3 cursor-pointer hover:bg-gray-800 transition-colors ${
                  selectedUser?.user_id === conv.user_id
                    ? "bg-gray-800 border-l-4 border-green-500"
                    : ""
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold text-sm">
                      {conv.username?.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">
                      {conv.username}
                    </p>
                    {conv.last_message && (
                      <p className="text-gray-400 text-xs truncate">
                        {conv.last_message.substring(0, 50)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {conversations.length === 0 && (
              <div className="text-center py-8 px-4">
                <p className="text-gray-500 text-sm">No conversations yet</p>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-2 text-green-500 text-sm hover:text-green-400"
                >
                  Start a new chat
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col w-full">
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="bg-gray-900 border-b border-gray-800 px-4 sm:px-6 py-3">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold text-xs sm:text-sm">
                      {selectedUser.username?.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-white font-semibold text-base sm:text-lg truncate">
                      {selectedUser.username}
                    </h2>
                    <p className="text-green-500 text-xs">● Online</p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
                {loading && messages.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    Loading...
                  </div>
                )}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isOwn ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-3 sm:px-4 py-2 ${
                        msg.isOwn
                          ? "bg-green-500 text-white rounded-br-sm"
                          : "bg-gray-800 text-white rounded-bl-sm"
                      }`}
                    >
                      <p className="text-sm sm:text-base break-words whitespace-pre-wrap">
                        {msg.decryptedContent}
                      </p>
                      <div className="text-xs mt-1 opacity-70">
                        {msg.isTemp
                          ? "Sending..."
                          : new Date(msg.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                      </div>
                    </div>
                  </div>
                ))}

                {messages.length === 0 && !loading && (
                  <div className="text-center py-12 text-gray-500 text-sm sm:text-base">
                    No messages yet. Send a message to start the conversation.
                  </div>
                )}
              </div>

              {/* Message Input */}
              <div className="bg-gray-900 border-t border-gray-800 px-3 sm:px-4 py-3">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder="Type a message..."
                    disabled={sending}
                    className="flex-1 bg-gray-800 text-white placeholder-gray-500 rounded-full px-4 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || !messageInput.trim()}
                    className="px-4 sm:px-5 py-2 bg-green-500 text-white rounded-full hover:bg-green-600 disabled:opacity-50 transition-colors text-sm sm:text-base"
                  >
                    {sending ? "..." : "Send"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl sm:text-4xl">💬</span>
                </div>
                <p className="text-gray-400 text-sm sm:text-base">
                  Select a chat or start a new conversation
                </p>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-4 px-4 sm:px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm sm:text-base"
                >
                  Start New Chat
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Dialog - Mobile Responsive */}
      {showNewChat && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setShowNewChat(false)}
        >
          <div
            className="bg-gray-900 rounded-xl w-full max-w-md p-4 sm:p-6 mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-white text-lg sm:text-xl mb-4">New Chat</h2>

            <div className="flex space-x-2 mb-4">
              <input
                type="text"
                placeholder="Search username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearchUsers()}
                className="flex-1 bg-gray-800 text-white placeholder-gray-500 rounded-lg px-3 sm:px-4 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <button
                onClick={handleSearchUsers}
                className="px-3 sm:px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm sm:text-base"
              >
                Search
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {searchResults.length === 0 && searchQuery && (
                <div className="text-center py-8">
                  <p className="text-gray-500 text-sm">No users found</p>
                </div>
              )}

              {searchResults.map((result) => (
                <div
                  key={result.id}
                  onClick={() => handleStartNewChat(result)}
                  className="flex items-center space-x-3 p-3 hover:bg-gray-800 cursor-pointer rounded-lg transition-colors"
                >
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold text-sm">
                      {result.username.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm sm:text-base truncate">
                      {result.username}
                    </p>
                    <p className="text-gray-500 text-xs">
                      Click to start chatting
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setShowNewChat(false);
                setSearchQuery("");
                setSearchResults([]);
              }}
              className="mt-4 w-full px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm sm:text-base"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Decryption helper
async function decryptMessage(encryptedPackage, privateKey) {
  const { iv, encryptedAesKey, encryptedMessage } = encryptedPackage;

  const encryptedAesKeyBuffer = Uint8Array.from(atob(encryptedAesKey), (c) =>
    c.charCodeAt(0),
  );
  const decryptedAesKey = await window.crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    encryptedAesKeyBuffer,
  );

  const aesKey = await window.crypto.subtle.importKey(
    "raw",
    decryptedAesKey,
    { name: "AES-GCM", length: 256 },
    true,
    ["decrypt"],
  );

  const ivBuffer = Uint8Array.from(atob(iv), (c) => c.charCodeAt(0));
  const encryptedMessageBuffer = Uint8Array.from(atob(encryptedMessage), (c) =>
    c.charCodeAt(0),
  );

  const decryptedMessage = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ivBuffer },
    aesKey,
    encryptedMessageBuffer,
  );

  return new TextDecoder().decode(decryptedMessage);
}

export default Dashboard;
