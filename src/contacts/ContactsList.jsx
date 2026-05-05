import { useState } from "react";
import { Search } from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner";
import ContactItem from "./ContactItem";

function ContactsList({ contacts, onSelectContact, loading, onSearch }) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch(query);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="p-3 border-b border-gray-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={handleSearch}
            className="w-full bg-gray-800 text-white placeholder-gray-500 rounded-lg pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/50"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {contacts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">No contacts found</p>
          </div>
        ) : (
          contacts.map((contact) => (
            <ContactItem
              key={contact.id}
              contact={contact}
              onSelect={() => onSelectContact(contact)}
              showLastMessage={false}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default ContactsList;
