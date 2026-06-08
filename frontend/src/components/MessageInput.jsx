import React, { useState, useRef, useEffect } from 'react';
import Picker from 'emoji-picker-react';
import aiSuggestionService from '../Service/AiSuggestion';

export default function MessageInput({ onSend, onTyping, onMediaSend, replyTo, onCancelReply }) {
  const [text, setText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const suggestionsRef = useRef(null);

  // AI suggestions disabled due to quota limits
  useEffect(() => {
    // Left empty deliberately to stop API errors
  }, [text]);

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSend(text);
      setText('');
      setShowEmojiPicker(false);
      setShowSuggestions(false);
    }
  };

  const handleTyping = () => {
    if (text.trim()) {
      onTyping();
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      onMediaSend(file);
    }
  };

  const handleEmojiClick = (emojiData) => {
    const emoji = emojiData.emoji;
    const newText = text + emoji;
    setText(newText);
    
    // Focus back on textarea
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 0);
  };

  const insertEmoji = (emoji) => {
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const newText = text.substring(0, start) + emoji + text.substring(end);
    setText(newText);
    
    // Maintain cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = start + emoji.length;
        textareaRef.current.selectionEnd = start + emoji.length;
        textareaRef.current.focus();
      }
    }, 0);
  };

  const useSuggestion = (suggestion) => {
    setText(suggestion);
    setShowSuggestions(false);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        // Move cursor to end of text
        textareaRef.current.selectionStart = suggestion.length;
        textareaRef.current.selectionEnd = suggestion.length;
      }
    }, 0);
  };

  const handleKeyDown = (e) => {
    if (showSuggestions) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveSuggestionIndex((prev) => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveSuggestionIndex((prev) => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (suggestions.length > 0) {
          useSuggestion(suggestions[activeSuggestionIndex]);
        }
      } else if (e.key === 'Escape') {
        setShowSuggestions(false);
      }
    } else {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e);
      }
    }
  };

  return (
    <div className="w-full flex flex-col max-w-4xl mx-auto">
      {replyTo && (
        <div className="flex items-center justify-between bg-black/40 backdrop-blur-xl p-3 mx-4 rounded-t-2xl border border-white/10 border-b-0">
          <div className="flex-1 border-l-4 border-indigo-400 pl-3 opacity-90 overflow-hidden">
            <div className="text-xs font-semibold text-indigo-300 mb-0.5">Replying to {replyTo.from?.name || 'Someone'}</div>
            <div className="text-sm text-gray-200 truncate">{replyTo.message || (replyTo.type === 'image' ? '📸 Photo' : '🎥 Video')}</div>
          </div>
          <button onClick={onCancelReply} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors ml-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className={`flex items-end gap-3 relative bg-black/40 backdrop-blur-xl p-2.5 border border-white/10 shadow-2xl mx-auto w-full ${replyTo ? 'rounded-b-3xl rounded-t-none' : 'rounded-3xl'}`}>
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          className="w-12 h-12 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        
        {showEmojiPicker && (
          <div className="absolute bottom-full left-0 mb-2 z-10">
            <Picker 
              onEmojiClick={handleEmojiClick} 
              theme="dark"
              height={350}
              width={300}
              previewConfig={{showPreview: false}}
            />
          </div>
        )}
      </div>
      
      <div className="flex-1 relative" ref={suggestionsRef}>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="w-full px-4 py-3 bg-transparent border-none focus:ring-0 text-gray-200 placeholder-gray-400 resize-none max-h-32 text-sm focus:outline-none scrollbar-thin scrollbar-thumb-white/10"
          rows="1"
        />
        
        {/* AI Suggestions Dropdown */}
        {showSuggestions && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#0f172a]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 z-20 overflow-hidden">
            <div className="py-1">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  type="button"
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-[#24272c] text-gray-300 transition-colors ${
                    index === activeSuggestionIndex ? 'bg-[#24272c]' : ''
                  }`}
                  onClick={() => useSuggestion(suggestion)}
                >
                  <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                       <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                    </svg>
                    <span>{suggestion}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="px-4 py-2 text-xs text-gray-500 border-t border-gray-800 bg-[#131418]">
              Press ↑↓ to navigate, Enter to select, Esc to dismiss
            </div>
          </div>
        )}
      </div>
      
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        accept="image/*,video/*"
      />
      
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-12 h-12 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors shrink-0"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
      </button>
      
      <button
        type="submit"
        disabled={!text.trim()}
        className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-full hover:shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 transition-all shrink-0"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-90 translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      </button>
    </form>
    </div>
  );
}