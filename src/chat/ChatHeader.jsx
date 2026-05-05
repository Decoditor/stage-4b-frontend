import { ArrowLeft, MoreVertical } from "lucide-react";
import Avatar from "../components/Avatar";

function ChatHeader({ contact, onBack }) {
  return (
    <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <button
          onClick={onBack}
          className="lg:hidden p-2 hover:bg-gray-800 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <Avatar username={contact?.username} size="md" />
        <div>
          <h3 className="text-white font-semibold">{contact?.username}</h3>
          <p className="text-green-500 text-xs">Online</p>
        </div>
      </div>

      <button className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
        <MoreVertical className="w-5 h-5 text-gray-400" />
      </button>
    </div>
  );
}

export default ChatHeader;
