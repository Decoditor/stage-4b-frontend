import Avatar from "../components/Avatar";

function ContactItem({ contact, isSelected, onSelect, showLastMessage }) {
  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  return (
    <div
      onClick={onSelect}
      className={`flex items-center space-x-3 p-3 cursor-pointer transition-all ${
        isSelected
          ? "bg-green-500/10 border-l-4 border-green-500"
          : "hover:bg-gray-800"
      }`}
    >
      <Avatar username={contact.username} size="md" />

      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline">
          <h4 className="text-white font-medium truncate">
            {contact.username}
          </h4>
          {showLastMessage && contact.last_message_time && (
            <span className="text-xs text-gray-500">
              {formatTime(contact.last_message_time)}
            </span>
          )}
        </div>

        {showLastMessage && contact.last_message && (
          <p className="text-sm text-gray-400 truncate">
            {contact.last_message}
          </p>
        )}
      </div>
    </div>
  );
}

export default ContactItem;
