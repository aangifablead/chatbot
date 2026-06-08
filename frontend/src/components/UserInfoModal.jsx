import React from "react";

export default function UserInfoModal({ user, isOnline, onClose, defaultAvatar }) {
  if (!user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#1e293b] w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col">
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-white/10 bg-black/20">
          <h2 className="text-xl font-bold text-white">Contact Info</h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
          <div className="relative mb-6 group">
            <img 
              src={user.avatar || defaultAvatar} 
              alt={user.name} 
              className="w-32 h-32 rounded-full object-cover ring-4 ring-indigo-500/30 shadow-xl"
              onError={(e) => {
                e.target.src = defaultAvatar;
              }}
            />
            {isOnline && (
              <div className="absolute bottom-2 right-2 w-5 h-5 bg-green-500 border-4 border-[#1e293b] rounded-full shadow-lg"></div>
            )}
          </div>
          
          <h3 className="text-2xl font-bold text-white mb-1">{user.name}</h3>
          
          <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full mt-2">
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-500'}`}></div>
            <span className={`text-sm font-medium ${isOnline ? 'text-green-400' : 'text-gray-400'}`}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="w-full mt-8 space-y-3">
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Email address</div>
                <div className="text-sm text-gray-200 truncate">{user.email || 'Private'}</div>
              </div>
            </div>
            
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex items-center gap-4">
               <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
               </div>
               <div className="flex-1 min-w-0">
                  <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">About</div>
                  <div className="text-sm text-gray-200 truncate">Hey there! I am using ChatApp.</div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
