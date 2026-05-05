import { useEffect, useRef } from "react";
import LoadingSpinner from "../components/LoadingSpinner";
import MessageBubble from "./MessageBubble";

function ChatWindow({ messages, loading, onReply }) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <span className="text-4xl">💬</span>
        </div>
        <p className="text-gray-400">No messages yet</p>
        <p className="text-gray-500 text-sm mt-2">
          Send a message to start the conversation
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id || index}
          message={message}
          isOwn={message.from_user_id === message.currentUserId}
          onReply={() => onReply(message)}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
}

export default ChatWindow;
