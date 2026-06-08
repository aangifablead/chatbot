import React, { useEffect, useState } from 'react';
import API from '../api';

export default function Sidebar({
  onOpenChat,
  onOpenGroupChat,
  allUsers,
  groups,
  setGroups,
  onlineUsers,
  user,
  defaultAvatar,
  unreadCounts
}) {

  const [isPushEnabled, setIsPushEnabled] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      const disabled = localStorage.getItem('push_disabled');
      setIsPushEnabled(Notification.permission === 'granted' && disabled !== 'true');
    }
  }, []);

  const handleToggleNotification = async () => {
    const service = (await import('../Service/notificationService')).default;
    if (isPushEnabled) {
      await service.toggleNotifications(false);
      setIsPushEnabled(false);
    } else {
      const res = await service.toggleNotifications(true);
      if (res) {
        setIsPushEnabled(true);
      }
    }
  };

  const onlineUsersMap = Object.fromEntries(onlineUsers);
  const [showModal, setShowModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);

  const createGroup = async () => {
    if (!groupName.trim()) return alert("Group name required");
    if (selectedMembers.length < 2) return alert("Select at least 2 members");

    try {
      const res = await API.post('/groups', { name: groupName, members: selectedMembers });
      setGroups(prev => [...prev, res.data]);
      setShowModal(false);
      setGroupName("");
      setSelectedMembers([]);
    } catch (err) {
      console.error("Failed to create group:", err);
    }
  };

  const toggleMemberSelect = (id) => {
    setSelectedMembers(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  };

  const handleGroupClick = (id) => {
    setActiveChatId(id);
    onOpenGroupChat(id);
  };

  const handleUserClick = (id) => {
    setActiveChatId(id);
    onOpenChat(id);
  };

  return (
  <div className="w-[340px] bg-black/40 backdrop-blur-2xl border-r border-white/10 flex flex-col text-gray-300 relative z-20 shadow-2xl"> 
    <div className="p-4 border-b border-gray-800"> 
      <div className="flex items-center justify-between mb-5"> 
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223zM8.25 10.875a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25zM10.875 12a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875-1.125a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25z" clipRule="evenodd" />
            </svg>
          </div>
          <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 text-xl tracking-wider">chathub</span>
        </div>

        <div className="flex gap-2">
          <button onClick={() => setShowModal(true)} className="p-2 rounded-lg bg-[#1a1d21] text-gray-400 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>

          <button onClick={() => window.location.href = '/profile'} className="p-2 rounded-lg bg-[#1a1d21] text-gray-400 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-4 w-4 text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
          </svg>
        </div>
        <input type="text" placeholder="Search" className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:bg-white/10 placeholder-gray-500 text-gray-200 transition-all shadow-inner" />
      </div>


    </div>

    <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
      {/* Groups Section */}
      <div className="py-4">
        <div className="px-5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Groups</div>

        {groups.length === 0 ? (
          <div className="px-5 text-gray-600 text-sm">No groups found</div>
        ) : (
          groups.map(group => {
            const unread = unreadCounts[`group_${group._id}`] || 0;
            const isActive = activeChatId === group._id;
            return (
              <div 
                key={group._id} 
                className={`flex items-center gap-3 px-5 py-3 cursor-pointer transition-all border-l-4 ${isActive ? 'bg-white/10 border-indigo-500 shadow-md' : 'border-transparent hover:bg-white/5'}`} 
                onClick={() => handleGroupClick(group._id)}
              >
                <div className="relative">
                  {group.avatar && group.avatar !== "" && group.avatar !== "/avatar.png" ? (
                    <img src={group.avatar} className="w-11 h-11 rounded-full object-cover" onError={(e) => { e.target.onerror = null; e.target.src = defaultAvatar; }} />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gray-700 flex items-center justify-center text-white font-semibold">
                      {group.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {unread > 0 && (
                    <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full border-2 border-[#111315]">{unread}</span>
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className={`font-medium truncate ${isActive ? 'text-white' : 'text-gray-300'}`}>{group.name}</div>
                  <div className="text-xs text-gray-500 truncate">{group.members?.length || 0} members</div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Users Section */}
      <div className="py-2">
        <div className="px-5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Chats</div>

        {allUsers.filter(u => u._id !== user?._id).map(contact => {
          const isOnline = onlineUsersMap.hasOwnProperty(contact._id);
          const unread = unreadCounts[`user_${contact._id}`] || 0;
          const isActive = activeChatId === contact._id;

          return (
            <div 
              key={contact._id} 
              className={`flex items-center gap-3 px-5 py-3 cursor-pointer transition-all border-l-4 ${isActive ? 'bg-white/10 border-indigo-500 shadow-md' : 'border-transparent hover:bg-white/5'}`} 
              onClick={() => handleUserClick(contact._id)}
            >
              <div className="relative">
                <div className="w-11 h-11 rounded-full bg-gray-700 flex items-center justify-center text-white font-semibold overflow-hidden">
                   {contact.avatar && contact.avatar !== "" && contact.avatar !== "/avatar.png" ? (
                     <img src={contact.avatar} className="w-full h-full object-cover" onError={(e) => { e.target.onerror = null; e.target.src = defaultAvatar; }} />
                   ) : (
                     <span className="text-lg">{contact.name.substring(0, 2).toUpperCase()}</span>
                   )}
                </div>
                {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#111315]"></div>}
                {unread > 0 && <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full border-2 border-[#111315]">{unread}</span>}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className={`font-medium truncate ${isActive ? 'text-white' : 'text-gray-300'}`}>{contact.name}</div>
                <div className="text-xs text-gray-500 truncate">{isOnline ? "Online" : "Offline"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* Create Group Modal */}
    {showModal && (
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
        <div className="bg-[#1a1d21] p-6 rounded-2xl w-80 shadow-2xl border border-gray-800">
          <h2 className="text-lg font-semibold mb-4 text-white">Create Group</h2>
          <input type="text" placeholder="Group Name" value={groupName} onChange={(e) => setGroupName(e.target.value)} className="w-full p-2.5 bg-[#111315] border-none rounded-xl mb-4 text-sm focus:outline-none focus:ring-1 focus:ring-gray-600 text-white" />
          <div className="max-h-48 overflow-y-auto rounded-xl p-2 mb-4 bg-[#111315]">
            {allUsers.filter(u => u._id !== user?._id).length > 0 ? (
              allUsers.filter(u => u._id !== user?._id).map(member => (
                <label key={member._id} className="flex items-center gap-3 py-2 px-2 hover:bg-[#1a1d21] rounded-lg cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={selectedMembers.includes(member._id)} 
                    onChange={() => toggleMemberSelect(member._id)} 
                    className="w-4 h-4 text-green-500 rounded border-gray-700 bg-gray-800 focus:ring-green-500"
                  />
                  <div className="flex items-center gap-2">
                     <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs text-white">
                       {member.name.charAt(0).toUpperCase()}
                     </div>
                     <span className="text-sm text-gray-300">{member.name}</span>
                  </div>
                </label>
              ))
            ) : (
              <div className="text-sm text-gray-500 text-center py-3">No other users available</div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm font-medium transition-colors">Cancel</button>
            <button onClick={createGroup} className="px-4 py-2 bg-green-500 hover:bg-green-600 text-[#111315] text-sm font-semibold rounded-lg transition-colors">Create</button>
          </div>
        </div>
      </div>
    )}
  </div>
  );
}
