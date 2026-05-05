import { useState } from "react";
import { Send, Paperclip, Smile, X } from "lucide-react";

function MessageInput({ onSend, disabled, replyTo, onClearReply, sending }) {
  const [message, setMessage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && !disabled && !sending) {
      onSend(message.trim());
      setMessage("");
    }
  };

  return (
    <div className="bg-gray-900 border-t border-gray-800 px-4 py-3">
      {replyTo && (
        <div className="mb-2 p-2 bg-gray-800 rounded-lg flex justify-between items-center">
          <div className="flex-1">
            <p className="text-xs text-green-500">Replying to:</p>
            <p className="text-sm text-gray-300 truncate">
              {replyTo.decryptedContent}
            </p>
          </div>
          <button
            onClick={onClearReply}
            className="p-1 hover:bg-gray-700 rounded transition-colors"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center space-x-2">
        <button
          type="button"
          className="p-2 text-gray-400 hover:text-white transition-colors"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <button
          type="button"
          className="p-2 text-gray-400 hover:text-white transition-colors"
        >
          <Smile className="w-5 h-5" />
        </button>

        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            disabled ? "Select a chat to start messaging" : "Type a message..."
          }
          disabled={disabled || sending}
          className="flex-1 bg-gray-800 text-white placeholder-gray-500 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/50 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!message.trim() || disabled || sending}
          className="p-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </form>
    </div>
  );
}

export default MessageInput;
