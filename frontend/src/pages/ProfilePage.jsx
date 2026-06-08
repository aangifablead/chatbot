import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import { getSocket } from '../socket';

export default function ProfilePage() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [avatar, setAvatar] = useState(user.avatar || '/avatar.png');
  const nav = useNavigate();
  const socket = getSocket();

  useEffect(() => {
    // Listen for avatar updates from other users
    socket.on('avatar_updated', ({ userId, avatar }) => {
      // Update the user in localStorage if it's the current user
      if (userId === user._id) {
        const updatedUser = { ...user, avatar };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    });

    return () => {
      socket.off('avatar_updated');
    };
  }, [user, socket]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    nav('/login');
  };

  const handleSave = async () => {
    try {
      // Save the profile changes to the backend
      const res = await API.put('/auth/profile', {
        userId: user._id,
        name,
        email,
        avatar
      });
      
      // Update local storage
      const updatedUser = { ...user, name, email, avatar };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      // Emit avatar update event to notify other users
      socket.emit('update_avatar', { userId: user._id, avatar });
      
      alert('Profile updated successfully!');
    } catch (err) {
      alert('Failed to update profile: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAvatar(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0d10]">
      {/* Header */}
      <div className="bg-[#131418] border-b border-gray-800 text-white p-4 flex justify-between items-center">
        <button 
          onClick={() => window.history.back()}
          className="text-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <h1 className="text-xl font-bold tracking-wide">Profile</h1>
        <button 
          onClick={handleLogout}
          className="text-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      {/* Profile Content */}
      <div className="max-w-2xl mx-auto p-6 mt-4">
        <div className="bg-[#1a1d21] rounded-2xl shadow-2xl border border-gray-800 p-6">
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              <img 
                src={avatar} 
                alt="Profile" 
                className="w-32 h-32 rounded-full object-cover border-4 border-[#1a1d21] shadow-lg"
              />
              <label className="absolute bottom-2 right-2 bg-green-500 hover:bg-green-600 transition-colors rounded-full p-2.5 cursor-pointer shadow-lg text-[#111315]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleAvatarChange}
                />
              </label>
            </div>
            <h2 className="text-2xl font-bold mt-4 text-white">{user.name || 'User'}</h2>
            <p className="text-gray-400">{user.email || 'user@example.com'}</p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-600 focus:border-gray-600 text-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-600 focus:border-gray-600 text-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Avatar URL</label>
              <input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-600 focus:border-gray-600 text-white transition-colors"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-6">
              <button
                onClick={handleSave}
                className="bg-green-500 hover:bg-green-600 text-[#111315] px-6 py-3.5 rounded-xl font-semibold w-full transition duration-300 ease-in-out transform hover:-translate-y-0.5"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}