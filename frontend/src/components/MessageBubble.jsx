import React, { useState, useRef } from 'react';
import format from 'date-fns/format';
import API from '../api';
import { getSocket } from '../socket';
import DeleteModal from './DeleteModal';

export default function MessageBubble({ message, meId, allUsers, onDelete, onReply }) {
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteType, setDeleteType] = useState('');
  const [showReactions, setShowReactions] = useState(false);
  
  const deleteMenuRef = useRef(null);
  const messageRef = useRef(null);

  const fromId = message.from?._id || message.from;
  const liveUser = allUsers?.find(u => String(u._id) === String(fromId));

  const senderName = liveUser?.name || message.from?.name || "Unknown";
  const senderAvatar = liveUser?.avatar || message.from?.avatar || "/avatar.png";

  const mine = meId && fromId && String(fromId) === String(meId);
  const isReceiver = meId && message.to && String(message.to._id || message.to) === String(meId);

  const handleClickOutside = (event) => {
    if (deleteMenuRef.current && !deleteMenuRef.current.contains(event.target)) {
      setShowDeleteMenu(false);
      setShowReactions(false);
    }
  };

  React.useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getMessageId = () => message._id || message.id;

  const handleDeleteForMe = () => {
    setDeleteType('me');
    setShowDeleteModal(true);
    setShowDeleteMenu(false);
  };

  const handleDeleteForEveryone = () => {
    setDeleteType('everyone');
    setShowDeleteModal(true);
    setShowDeleteMenu(false);
  };

  const confirmDelete = async () => {
    const messageId = getMessageId();
    if (!messageId) return;

    try {
      if (deleteType === 'everyone') {
        await API.delete(`/messages/${messageId}?forEveryone=true`);
        getSocket().emit('delete_message_for_everyone', { messageId });
      } else {
        await API.delete(`/messages/${messageId}`);
      }
      onDelete(messageId);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
    setShowDeleteModal(false);
  };

  const handleAddReaction = (emoji) => {
    const messageId = getMessageId();
    if (!messageId || messageId.startsWith('temp-') || messageId.startsWith('ai-')) return;
    
    getSocket().emit('add_reaction', { 
      encryptedData: window.encryptData ? window.encryptData({ messageId, emoji }) : { messageId, emoji } 
    });
    setShowReactions(false);
  };

  const handleStarMessage = async () => {
    const messageId = getMessageId();
    if (!messageId || messageId.startsWith('temp-') || messageId.startsWith('ai-')) return;

    try {
      const res = await API.post(`/messages/${messageId}/star`);
      const isStarred = res.data.starred;
      const currentStars = message.starredBy || [];
      const newStarredBy = isStarred 
        ? [...currentStars, meId] 
        : currentStars.filter(id => String(id) !== String(meId));
        
      getSocket().emit('message_starred', { 
        encryptedData: window.encryptData ? window.encryptData({ messageId, starredBy: newStarredBy }) : { messageId, starredBy: newStarredBy }
      });
    } catch (error) {
      console.error('Error starring message:', error);
    }
  };

  const renderMessageContent = () => {
    if (message.type === 'deleted') {
      return (
        <div className="flex items-center gap-2 text-sm italic opacity-75 py-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
          This message was deleted.
        </div>
      );
    } else if (message.type === 'image') {
      return (
        <img src={message.mediaUrl} alt="Shared content" className="max-w-xs max-h-60 rounded-lg object-contain" />
      );
    } else if (message.type === 'video') {
      return (
        <video src={message.mediaUrl} controls className="max-w-xs max-h-60 rounded-lg" />
      );
    } else {
      return (
        <div className="whitespace-pre-wrap break-words min-h-[20px]">
          {message.message || " "}
        </div>
      );
    }
  };

  const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

  return (
    <div className={`flex gap-2 my-2 ${mine ? 'justify-end' : 'justify-start'}`}>

      {!mine && (
        <div className="flex flex-col items-center mt-auto mb-1">
          {senderAvatar ? (
            <img src={senderAvatar} className="w-8 h-8 rounded-full object-cover shadow-sm" alt="avatar" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white text-xs font-semibold shadow-sm">
              {senderName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      )}

      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'} max-w-[75%]`}>
        {!mine && (
          <div className="text-xs font-medium text-gray-400 mb-1 ml-1">{senderName}</div>
        )}

        <div
          ref={messageRef}
          className={`relative group px-4 py-2.5 rounded-2xl shadow-sm transition-all ${
            mine
              ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-sm'
              : 'bg-[#202c33] text-[#e9edef] rounded-tl-sm'
          }`}
        >
          {/* Reply To Preview */}
          {message.replyTo && (
            <div className={`text-xs p-2 mb-2 rounded bg-black/20 border-l-4 ${mine ? 'border-indigo-300' : 'border-gray-400'} opacity-80 overflow-hidden`}>
              <div className="font-semibold truncate text-white">{message.replyTo?.from?.name || 'Someone'}</div>
              <div className="truncate opacity-75">{message.replyTo?.message || (message.replyTo?.type === 'image' ? '📸 Photo' : '🎥 Video')}</div>
            </div>
          )}

          {renderMessageContent()}

          {/* Action Menu (Reply, React, Delete) */}
          <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity" ref={deleteMenuRef}>
            <button 
              onClick={() => setShowDeleteMenu(!showDeleteMenu)} 
              className={`p-1 rounded-bl-lg rounded-tr-2xl hover:bg-black/20 text-gray-300 transition-colors`} 
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            
            {showDeleteMenu && (
              <div className="absolute top-full mt-1 right-0 bg-[#233138] rounded-md shadow-xl py-1 z-50 w-40 min-w-[150px] border border-white/5">
                <button onClick={() => { onReply(message); setShowDeleteMenu(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-[#182229]">Reply</button>
                <button onClick={() => { setShowReactions(!showReactions); }} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-[#182229]">React</button>
                <button onClick={() => { handleStarMessage(); setShowDeleteMenu(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-[#182229]">{message.starredBy?.includes(meId) ? "Unstar" : "Star"}</button>
                <button onClick={handleDeleteForMe} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-[#182229]">Delete for me</button>
                {mine && (
                  <button onClick={handleDeleteForEveryone} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-[#182229]">Delete for everyone</button>
                )}
              </div>
            )}

            {showReactions && (
              <div className="absolute top-full mt-12 right-0 bg-[#233138] rounded-full p-1.5 shadow-xl flex gap-1 z-50 border border-white/5">
                {EMOJIS.map(e => (
                  <button key={e} onClick={() => handleAddReaction(e)} className="hover:scale-125 transition-transform text-lg px-1">{e}</button>
                ))}
              </div>
            )}
          </div>

          <div className={`text-[10px] mt-1 ${mine ? 'text-indigo-100' : 'text-gray-400'} text-right flex items-center justify-end gap-1 font-medium`}>
            {message.starredBy && message.starredBy.includes(meId) && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            )}
            <span>{message.time ? format(new Date(message.time), 'HH:mm') : ''}</span>

            {mine && (
              <div className="flex">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-3 w-3 ${message.status === 'read' ? 'text-blue-300' : 'text-white'}`} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                {(message.status === 'delivered' || message.status === 'read') && (
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-3 w-3 -ml-1 ${message.status === 'read' ? 'text-blue-300' : 'text-white'}`} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            )}
          </div>
          
          {/* Render Reactions */}
          {message.reactions && message.reactions.length > 0 && (
            <div className={`absolute -bottom-2 ${mine ? 'right-2' : 'left-2'} flex gap-0.5 bg-[#1e293b] rounded-full px-1 border border-white/10 shadow-sm`}>
              {message.reactions.map((r, i) => (
                <span key={i} className="text-[10px]" title={r.user?.name}>{r.emoji}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      <DeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        messageType={message.type === 'image' ? 'image' : message.type === 'video' ? 'video' : 'message'}
      />
    </div>
  );
}