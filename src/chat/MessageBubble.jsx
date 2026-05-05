import { useState } from "react";
import { CheckCheck, Reply } from "lucide-react";

function MessageBubble({ message, isOwn, onReply }) {
  const [showActions, setShowActions] = useState(false);

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div
      className={`flex ${isOwn ? "justify-end" : "justify-start"} group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={`max-w-[70%] ${isOwn ? "order-1" : "order-2"}`}>
        <div
          className={`relative rounded-2xl px-4 py-2 ${
            isOwn
              ? "bg-green-500 text-white rounded-br-sm"
              : "bg-gray-800 text-gray-100 rounded-bl-sm"
          }`}
        >
          <p className="text-sm wrap-break-words whitespace-pre-wrap">
            {message.decryptedContent}
          </p>

          {/* Reply button */}
          {showActions && (
            <button
              onClick={() => onReply && onReply(message)}
              className={`absolute -top-8 p-1.5 bg-gray-800 rounded-full shadow-lg hover:bg-gray-700 transition-all ${
                isOwn ? "-left-2" : "-right-2"
              }`}
            >
              <Reply className="w-3 h-3 text-gray-400" />
            </button>
          )}
        </div>

        <div
          className={`flex items-center space-x-1 mt-1 text-xs ${isOwn ? "justify-end" : "justify-start"}`}
        >
          <span className="text-gray-500">
            {formatTime(message.created_at)}
          </span>
          {isOwn && <CheckCheck className="w-3 h-3 text-gray-500" />}
        </div>
      </div>
    </div>
  );
}

export default MessageBubble;
