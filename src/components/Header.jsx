import { LogOut, Shield } from "lucide-react";
import Avatar from "./Avatar";
import { Button } from "./ui/button";

function Header({ user, onLogout }) {
  return (
    <div className="bg-gray-900 border-b border-gray-800 px-6 py-3">
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-white font-semibold">WhisperBox</h1>
            <p className="text-green-400 text-xs">End-to-End Encrypted</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Avatar username={user?.username} size="sm" />
            <span className="text-white text-sm hidden sm:inline">
              {user?.username}
            </span>
          </div>
          <Button
            onClick={onLogout}
            className="p-2 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4 text-gray-400" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Header;
