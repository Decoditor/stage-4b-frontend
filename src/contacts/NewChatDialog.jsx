import { useState } from "react";
import { Search, X, Send } from "lucide-react";
import { Button } from "../components/ui/button";
import LoadingSpinner from "../components/LoadingSpinner";
import Avatar from "../components/Avatar";

function NewChatDialog({
  isOpen,
  onClose,
  onSearch,
  onSelectContact,
  searchResults,
  searching,
  selectedContact,
  setSelectedContact,
  onSend,
  sending,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [message, setMessage] = useState("");

  if (!isOpen) return null;

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onSearch(searchQuery);
    }
  };

  const handleSelect = (contact) => {
    onSelectContact(contact);
    setSearchQuery("");
  };

  const handleSend = () => {
    if (message.trim() && selectedContact) {
      onSend(selectedContact, message);
      setMessage("");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-md border border-gray-800 shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-white text-lg font-semibold">New Chat</h2>
          <Button
            onClick={onClose}
            className="p-1 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </Button>
        </div>

        {!selectedContact ? (
          <>
            <div className="p-4">
              <div className="flex space-x-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    className="w-full bg-gray-800 text-white placeholder-gray-500 rounded-lg pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={searching}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  {searching ? <LoadingSpinner size="sm" /> : "Search"}
                </Button>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {searchResults.map((result) => (
                <div
                  key={result.id}
                  onClick={() => handleSelect(result)}
                  className="flex items-center space-x-3 p-3 hover:bg-gray-800 cursor-pointer transition-colors"
                >
                  <Avatar username={result.username} size="md" />
                  <div>
                    <p className="text-white font-medium">{result.username}</p>
                    <p className="text-xs text-gray-500">Click to start chat</p>
                  </div>
                </div>
              ))}

              {searchResults.length === 0 && searchQuery && !searching && (
                <div className="text-center py-8">
                  <p className="text-gray-400">No users found</p>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-4">
            <div className="mb-4 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
              <p className="text-sm text-gray-400">Sending to:</p>
              <div className="flex items-center space-x-2 mt-1">
                <Avatar username={selectedContact.username} size="sm" />
                <p className="text-white font-semibold">
                  {selectedContact.username}
                </p>
              </div>
            </div>

            <textarea
              placeholder="Type your first message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="w-full bg-gray-800 text-white placeholder-gray-500 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none"
              autoFocus
            />

            <div className="flex space-x-3 mt-4">
              <Button
                onClick={() => setSelectedContact(null)}
                className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Back
              </Button>
              <Button
                onClick={handleSend}
                disabled={sending || !message.trim()}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {sending ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Send</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default NewChatDialog;
