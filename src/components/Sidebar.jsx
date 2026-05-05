import { MessageSquare, Users } from "lucide-react";

function Sidebar({ activeTab, onTabChange, onNewChat }) {
  return (
    <div className="w-16 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-4 space-y-4">
      <button
        onClick={() => onTabChange("chats")}
        className={`p-3 rounded-xl transition-all ${
          activeTab === "chats"
            ? "bg-green-500/20 text-green-500"
            : "text-gray-400 hover:bg-gray-800 hover:text-white"
        }`}
        title="Chats"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      <button
        onClick={() => onTabChange("contacts")}
        className={`p-3 rounded-xl transition-all ${
          activeTab === "contacts"
            ? "bg-green-500/20 text-green-500"
            : "text-gray-400 hover:bg-gray-800 hover:text-white"
        }`}
        title="Contacts"
      >
        <Users className="w-5 h-5" />
      </button>

      <button
        onClick={onNewChat}
        className="mt-auto p-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all"
        title="New Chat"
      >
        <MessageSquare className="w-5 h-5" />
      </button>
    </div>
  );
}

export default Sidebar;
