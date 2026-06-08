export default function TypingIndicator({ typingFrom }) {
  // Don't render if no typing indicator
  if (!typingFrom) return null;
  
  // Handle different typingFrom formats
  let displayName = '';
  if (typeof typingFrom === 'string') {
    displayName = typingFrom;
  } else if (typeof typingFrom === 'object') {
    displayName = typingFrom.name || typingFrom.displayName || 'Someone';
  } else {
    displayName = 'Someone';
  }
  
  return (
    <div className="text-sm text-gray-500 mb-1 flex items-center">
      <span>{displayName} is typing</span>
      <div className="flex ml-2">
        <div className="w-2 h-2 bg-gray-400 rounded-full mx-0.5 animate-bounce"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full mx-0.5 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full mx-0.5 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
      </div>
    </div>
  );
}