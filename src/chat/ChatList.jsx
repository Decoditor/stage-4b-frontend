import LoadingSpinner from "../components/LoadingSpinner";
import ContactItem from "../contacts/ContactItem";

function ChatList({ conversations, selectedChat, onSelectChat, loading }) {
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <span className="text-3xl">💬</span>
        </div>
        <p className="text-gray-400">No conversations yet</p>
        <p className="text-gray-500 text-sm mt-2">
          Start a new chat to begin messaging
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation) => (
        <ContactItem
          key={conversation.user_id}
          contact={conversation}
          isSelected={selectedChat?.user_id === conversation.user_id}
          onSelect={() => onSelectChat(conversation)}
          showLastMessage
        />
      ))}
    </div>
  );
}

export default ChatList;
