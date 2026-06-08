import React, { useState, useEffect, useRef, useCallback } from "react";
import { getSocket } from "./socket";
import API from "./api";
import { decryptData, encryptData } from "./utility/apiService";
import Sidebar from "./components/Sidebar";
import MessageBubble from "./components/MessageBubble";
import MessageInput from "./components/MessageInput";
import TypingIndicator from "./components/TypingIndicator";
import notificationService from "./Service/notificationService";
import GroupSettings from "./components/GroupSettings";
import UserInfoModal from "./components/UserInfoModal";
import CallModal from "./components/CallModal";

const DEFAULT_AVATAR =
  "https://ui-avatars.com/api/?name=User&background=6366f1&color=fff";

export default function App() {
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [groups, setGroups] = useState([]);

  const [activeChatUser, setActiveChatUser] = useState(null);
  const [activeGroup, setActiveGroup] = useState(null);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState(null);

  const [activeChat, setActiveChat] = useState(null);
  const [activeChatType, setActiveChatType] = useState("user");
  const [activeChatName, setActiveChatName] = useState(null);

  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typing, setTyping] = useState(null);

  const [serverOnline, setServerOnline] = useState(true);
  const [unreadCounts, setUnreadCounts] = useState({});

  const socketRef = useRef(null);
  const activeChatRef = useRef(activeChat);
  const activeChatTypeRef = useRef(activeChatType);
  const userRef = useRef(user);

  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);
  useEffect(() => { activeChatTypeRef.current = activeChatType; }, [activeChatType]);
  useEffect(() => { userRef.current = user; }, [user]);

  const pushOrReplaceMessage = useCallback((msg) => {
    setMessages((prev) => {
      if (msg?.id) {
        const i = prev.findIndex((m) => String(m.id) === String(msg.id));
        if (i !== -1) {
          const copy = [...prev];
          copy[i] = msg;
          return copy;
        }
      }
      return [...prev, msg];
    });
  }, []);

  const handleDeleteMessage = useCallback((messageId) => {
    setMessages(prevMessages => prevMessages.filter(msg => msg._id !== messageId && msg.id !== messageId));
  }, []);

  const handleMessageDeletedForEveryone = useCallback(({ messageId, updatedMessage }) => {
    setMessages(prevMessages => prevMessages.map(msg => {
      if (msg._id === messageId) {
        return updatedMessage || { ...msg, type: 'deleted', message: '', mediaUrl: '' };
      }
      return msg;
    }));
  }, []);

  /* NOTIFICATIONS */
  useEffect(() => {
    const initNotifications = async () => {
      if ('serviceWorker' in navigator) {
        try { await navigator.serviceWorker.register('/sw.js'); } catch { }
      }
      await notificationService.requestPermission();
    };
    initNotifications();
  }, []);


  const fetchUnreadCounts = async () => {
    try {
      const res = await API.get("/messages/unread-counts");
      const counts = {};

      res.data.private.forEach(item => {
        counts[`user_${item._id}`] = item.count;
      });

      res.data.group.forEach(item => {
        counts[`group_${item._id}`] = item.count;
      });

      setUnreadCounts(counts);
    } catch { }
  };


  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (!storedUser) return;

    setUser(storedUser);

    const load = async () => {
      try {
        const [u, g] = await Promise.allSettled([
          API.get("/auth/users"),
          API.get("/groups"),
        ]);

        if (u.status === "fulfilled") {
          setAllUsers([
            {
              _id: "ai-bot",
              name: "Echo Bot",
              avatar: "https://ui-avatars.com/api/?name=Echo+Bot&background=6366f1&color=fff",
            },
            ...u.value.data
          ]);
        }
        if (g.status === "fulfilled") setGroups(g.value.data);

        fetchUnreadCounts();
      } catch { }
    };
    load();
  }, []);

  useEffect(() => {
    if (!user) return;

    const socket = getSocket();
    socketRef.current = socket;

    socket.connect();

    socket.on("connect", () => setServerOnline(true));
    socket.on("disconnect", () => setServerOnline(false));
    socket.on("connect_error", () => setServerOnline(false));

    socket.on("online_users", (list) => setOnlineUsers(list));

    socket.on("unread_count_update", (data) => {
      setUnreadCounts(prev => {
        const key = `${data.type}_${data.chatId}`;
        const current = prev[key] || 0;
        return { ...prev, [key]: current + data.increment };
      });
    });

    /* ---- RECEIVE PRIVATE MESSAGE ---- */
    socket.on("receive_message", (rawData) => {
      let data = rawData;
      if (data.encryptedData) {
        data = decryptData(data.encryptedData) || data;
      }

      const chatId =
        data.chatId ||
        data.fromId ||
        data.toId ||
        (data.from?._id) ||
        (data.to?._id);

      if (
        activeChatRef.current &&
        activeChatTypeRef.current === "user" &&
        String(chatId) === String(activeChatRef.current)
      ) {
        pushOrReplaceMessage(data);
        
        // If chat is open, emit read. Otherwise, delivered.
        const s = socketRef.current || getSocket();
        s.emit('messages_read', {
          encryptedData: encryptData({
            messageIds: [data._id || data.id],
            senderId: data.from?._id || data.from,
            chatId: userRef.current?._id
          })
        });
      } else {
        const s = socketRef.current || getSocket();
        s.emit('message_delivered', {
          encryptedData: encryptData({
            messageId: data._id || data.id,
            senderId: data.from?._id || data.from,
            chatId: userRef.current?._id
          })
        });
      }
    });

    /* ---- RECEIVE GROUP MESSAGE ---- */
    socket.on("receive_group_message", (rawData) => {
      let data = rawData;
      if (data.encryptedData) {
        data = decryptData(data.encryptedData) || data;
      }

      if (
        activeChatRef.current &&
        activeChatTypeRef.current === "group" &&
        String(data.groupId) === String(activeChatRef.current)
      ) {
        pushOrReplaceMessage(data);
      }
    });

    socket.on('delete_message_for_everyone', handleMessageDeletedForEveryone);
    
    socket.on('message_starred', (data) => {
      setMessages(prev => prev.map(m => {
        if (m._id === data.messageId) {
          return { ...m, starredBy: data.starredBy };
        }
        return m;
      }));
    });

    socket.on("message_status_update", (data) => {
      setMessages(prev => {
        let updated = false;
        const newMsgs = prev.map(m => {
          if (data.messageIds && data.messageIds.includes(m._id)) {
            updated = true;
            return { ...m, status: data.status, seen: data.status === 'read' };
          }
          if (data.messageId && m._id === data.messageId) {
            updated = true;
            return { ...m, status: data.status };
          }
          return m;
        });
        return updated ? newMsgs : prev;
      });
    });

    socket.on("reaction_added", (rawData) => {
      let data = rawData.encryptedData ? decryptData(rawData.encryptedData) : rawData;
      setMessages(prev => {
        const i = prev.findIndex(m => m._id === data.messageId);
        if (i !== -1) {
          const copy = [...prev];
          copy[i] = { ...copy[i], reactions: data.reactions };
          return copy;
        }
        return prev;
      });
    });

    /* ------------------------ TYPING EVENTS ------------------------ */
    socket.on("typing", (payload) => {
      if (!payload) return;

      if (payload.groupId) {
        if (
          String(payload.groupId) === String(activeChatRef.current) &&
          activeChatTypeRef.current === "group" &&
          String(payload.from) !== String(userRef.current?._id)
        ) {
          const who = allUsers.find(u => String(u._id) === String(payload.from));
          setTyping(who?.name || "Someone");
          setTimeout(() => setTyping(null), 1200);
        }
      } else {
        if (
          activeChatTypeRef.current === "user" &&
          String(payload.from) !== String(userRef.current?._id)
        ) {
          if (String(payload.from) === String(activeChatRef.current)) {
            const who = allUsers.find(u => String(u._id) === String(payload.from));
            setTyping(who?.name || "Typing...");
            setTimeout(() => setTyping(null), 1200);
          }
        }
      }
    });

    /* ------------------------ CALL EVENTS ------------------------ */
    socket.on("incoming-call", ({ callerId, callerName }) => {
      setCallerName(callerName);
      setIsIncomingCall(true);
    });

    socket.on("call-accepted", () => {
      setIsCalling(false);
      setIsInCall(true);
    });

    socket.on("call-rejected", () => {
      setIsCalling(false);
      alert("Call was rejected.");
    });

    socket.on("call-ended", () => {
      endCall();
    });

    return () => socket.removeAllListeners();

  }, [user, pushOrReplaceMessage, allUsers]);

  const reconnectSocket = () => {
    const s = getSocket();
    socketRef.current = s;
    s.connect();
  };

  /* ------------------------ OPEN A CHAT ------------------------ */
  const openChat = async (peerId) => {
    setActiveChat(peerId);
    setActiveChatType("user");


    const activeUser = allUsers.find((x) => String(x._id) === String(peerId));
    setActiveChatName(activeUser?.name || "User");
    setActiveChatUser(activeUser);

    if (peerId === "ai-bot") {
      setMessages([{
        id: "ai-welcome",
        chatId: "ai-bot",
        from: { _id: "ai-bot", name: "Echo Bot", avatar: "https://ui-avatars.com/api/?name=Echo+Bot&background=6366f1&color=fff" },
        to: user?._id,
        message: "Hello! I'm your local Echo Bot. I don't use any API quotas. Send me a message!",
        time: new Date().toISOString(),
      }]);
      return;
    }

    const s = socketRef.current || getSocket();
    s.emit("join_room", String(peerId));

    try {
      const res = await API.get(`/messages/${peerId}`);
      setMessages(res.data || []);

      await API.post("/messages/mark-as-read", {
        chatId: peerId,
        type: "private",
      });

      setUnreadCounts(prev => {
        const c = { ...prev };
        delete c[`user_${peerId}`];
        return c;
      });
    } catch {
      setMessages([]);
    }

    setUnreadCounts(prev => {
      const c = { ...prev };
      delete c[`user_${peerId}`];
      return c;
    });
  };

  /* ------------------------ OPEN GROUP CHAT ------------------------ */
  const openGroupChat = async (groupId) => {
    setActiveChat(groupId);
    setActiveChatType("group");


    const group = groups.find(g => String(g._id) === String(groupId));
    setActiveGroup(group);
    setActiveChatName(group?.name || "Group Chat");

    const s = socketRef.current || getSocket();
    s.emit("join_group", String(groupId));

    try {
      const res = await API.get(`/messages/group/${groupId}`);
      setMessages(res.data);
    } catch {
      setMessages([]);
    }

    setUnreadCounts(prev => {
      const c = { ...prev };
      delete c[`group_${groupId}`];
      return c;
    });


  };

  /* ------------------------ SEND TEXT MESSAGE ------------------------ */
  const sendMessage = async (text) => {
    if (!text.trim()) return;


    const tempId = `temp-${Date.now()}`;

    if (activeChatType === "user" && activeChat === "ai-bot") {
      const payload = {
        id: tempId,
        chatId: "ai-bot",
        from: user._id,
        to: "ai-bot",
        message: text,
        time: new Date().toISOString(),
      };
      setMessages(p => [...p, payload]);
      setTyping("Echo Bot");

      try {
        // Collect last 10 messages for context memory
        const chatHistory = messages
          .filter(m => m.chatId === "ai-bot" || m.from === "ai-bot" || m.to === "ai-bot")
          .slice(-10)
          .map(m => ({
            role: m.from === user._id ? "user" : "model",
            message: m.message
          }));

        const aiRes = await API.post('/ai/chat', { 
          message: text,
          history: chatHistory 
        });
        const aiResponsePayload = {
          id: `ai-${Date.now()}`,
          chatId: "ai-bot",
          from: { _id: "ai-bot", name: "Echo Bot", avatar: "https://ui-avatars.com/api/?name=Echo+Bot&background=6366f1&color=fff" },
          to: user._id,
          message: aiRes.data.message || "I didn't quite catch that.",
          time: new Date().toISOString(),
        };
        setMessages(p => [...p, aiResponsePayload]);
      } catch (err) {
        console.error("AI chat failed", err);
      } finally {
        setTyping(null);
      }
      return;
    }

    const s = socketRef.current || getSocket();
    if (!s.connected) s.connect();

    if (activeChatType === "group") {
      const payload = {
        id: tempId,
        groupId: activeChat,
        from: user._id,
        message: text,
        time: new Date().toISOString(),
        replyTo: replyToMessage ? replyToMessage._id : null
      };

      if (replyToMessage) payload.replyToObj = replyToMessage;
      setReplyToMessage(null);

      setMessages(p => [...p, { ...payload, replyTo: payload.replyToObj }]);
      s.emit("send_group_message", { encryptedData: encryptData(payload) });
    } else {
      const payload = {
        id: tempId,
        chatId: activeChat,
        from: user._id,
        to: activeChat,
        message: text,
        time: new Date().toISOString(),
        replyTo: replyToMessage ? replyToMessage._id : null
      };

      if (replyToMessage) payload.replyToObj = replyToMessage;
      setReplyToMessage(null);

      setMessages(p => [...p, { ...payload, replyTo: payload.replyToObj }]);
      s.emit("send_message", { encryptedData: encryptData(payload) });
    }


  };

  const sendMediaMessage = async (file) => {
    try {
      const formData = new FormData();
      formData.append("media", file);


      const uploadRes = await API.post("/messages/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const { url, type } = uploadRes.data;

      const s = socketRef.current || getSocket();
      const tempId = `temp-${Date.now()}`;

      const payload = {
        id: tempId,
        from: user._id,
        message: "",
        type,
        mediaUrl: url,
        time: new Date().toISOString(),
      };

      if (activeChatType === "group") {
        payload.groupId = activeChat;
        setMessages(p => [...p, payload]);
        s.emit("send_group_message", { encryptedData: encryptData(payload) });
      } else {
        payload.chatId = activeChat;
        payload.to = activeChat;
        setMessages(p => [...p, payload]);
        s.emit("send_message", { encryptedData: encryptData(payload) });
      }
    } catch { }


  };

  /* ------------------------ TYPING ------------------------ */
  const emitTyping = () => {
    if (activeChat === "ai-bot") return;
    const s = socketRef.current || getSocket();
    s.emit("typing", { encryptedData: encryptData({
      to: activeChat,
      from: user?._id,
      type: activeChatType,
    })});
  };

  /* ------------------------ AUTO SCROLL ------------------------ */
  const msgListRef = useRef();
  useEffect(() => {
    if (msgListRef.current) {
      msgListRef.current.scrollTop = msgListRef.current.scrollHeight;
    }
  }, [messages]);



  const [isInCall, setIsInCall] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [isCalling, setIsCalling] = useState(false);

  const [callerName, setCallerName] = useState("");
  const [calleeName, setCalleeName] = useState("");

  const [localStream, setLocalStream] = useState(null);

  /* ---- GET CAMERA + MIC ---- */
  useEffect(() => {
    if (!user) return;


    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);
      } catch (err) {
        console.error("Media error:", err);
      }
    };

    initMedia();


  }, [user]);

  /* ---- OUTGOING CALL ---- */
  const initiateVoiceCall = () => {
    if (!activeChatUser) return;


    setCalleeName(activeChatUser.name);
    setIsCalling(true);

    const socket = getSocket();
    socket.emit("call-user", {
      userId: activeChatUser._id,
      callerId: user._id,
      callerName: user.name,
    });

  };

  const initiateVideoCall = () => {
    initiateVoiceCall();
  };

  /* ---- ACCEPT CALL ---- */
  const acceptCall = () => {
    setIsIncomingCall(false);
    setIsInCall(true);


    const socket = getSocket();
    socket.emit("accept-call", {
      callerId: callerName,
    });


  };

  /* ---- REJECT CALL ---- */
  const rejectCall = () => {
    setIsIncomingCall(false);

    const socket = getSocket();
    socket.emit("reject-call", callerName);


  };

  /* ---- END CALL ---- */
  const endCall = () => {
    setIsInCall(false);
    setIsIncomingCall(false);
    setIsCalling(false);
    setCallerName("");
    setCalleeName("");

    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
    }

    const socket = getSocket();
    socket.emit("end-call", activeChatUser?._id);


  };


  return (<div className="h-screen bg-gradient-to-br from-slate-900 via-[#111827] to-indigo-950 text-gray-200 flex overflow-hidden font-sans">
    <Sidebar
    onOpenChat={openChat}
    onOpenGroupChat={openGroupChat}
    allUsers={allUsers}
    groups={groups}
    setGroups={setGroups}
    onlineUsers={onlineUsers}
    user={user}
    defaultAvatar={DEFAULT_AVATAR}
    unreadCounts={unreadCounts}
  />

    <div className="flex-1 flex flex-col relative min-w-0 bg-white/5 backdrop-blur-xl border-l border-white/10 shadow-2xl">
      <div className="p-4 bg-black/20 border-b border-white/10 flex items-center justify-between relative shrink-0 backdrop-blur-md z-10">
        {!serverOnline && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-red-500 text-white text-xs px-2 py-1 rounded-b">
            Server Offline — Retrying...
            <button onClick={reconnectSocket} className="underline ml-2">
              Retry
            </button>
          </div>
        )}

        {activeChat ? (
          <>
            {activeChatType === "user" ? (
              <div className="flex items-center gap-4">
                <img
                  src={activeChatUser?.avatar || DEFAULT_AVATAR}
                  onError={(e) => (e.target.src = DEFAULT_AVATAR)}
                  className="w-10 h-10 rounded-full object-cover"
                />

                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white truncate">{activeChatName}</div>
                  <div className={`text-xs ${onlineUsers.some((u) => String(u[0]) === String(activeChat)) ? 'text-green-500' : 'text-gray-500'}`}>
                    {onlineUsers.some((u) => String(u[0]) === String(activeChat))
                      ? "Online"
                      : "Offline"}
                  </div>
                </div>
      
                <button
                  onClick={initiateVoiceCall}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-all"
                  title="Voice Call"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </button>
    
                <button
                  onClick={initiateVideoCall}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-all"
                  title="Video Call"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>

                <button
                  onClick={() => setShowUserInfo(true)}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-all"
                  title="Info"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <img
                  src={activeGroup?.avatar || "/group-avatar.png"}
                  className="w-10 h-10 rounded-full"
                  onError={(e) => (e.target.src = "/group-avatar.png")}
                />

                <div
                  className="flex-1 cursor-pointer min-w-0"
                  onClick={() => setShowGroupSettings(true)}
                >
                  <div className="font-semibold text-white truncate">{activeChatName}</div>
                  <div className="text-xs text-gray-500">Group Chat</div>
                </div>
                <button
                  onClick={initiateVideoCall}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-all"
                  title="Group Video Call"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
                <button
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-all"
                  title="Info"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>

              </div>
            )}
          </>
        ) : (
          <div className="w-full text-center py-4 text-gray-500">
            Select a chat to start messaging
          </div>
        )}
      </div>

      {/* ------- MESSAGES + INPUT ------- */}
      <div className="flex-1 overflow-hidden flex flex-col relative z-0">
        <div
          ref={msgListRef}
          className="flex-1 overflow-y-auto p-4 lg:p-8 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
        >
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 py-10">
              No messages yet. Start a conversation!
            </div>
          ) : (
            <div className="max-w-4xl mx-auto w-full">
              <div className="flex items-center justify-center my-6">
                <span className="px-4 py-1.5 rounded-full bg-white/5 backdrop-blur-md text-gray-300 text-xs font-medium border border-white/10 shadow-sm">Today</span>
              </div>
              <div className="flex flex-col space-y-6">
                {messages.map((m) => (
                  <MessageBubble
                    key={m._id || m.id}
                    message={m}
                    meId={user?._id}
                    allUsers={allUsers}
                    onDelete={handleDeleteMessage}
                    onReply={(m) => setReplyToMessage(m)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 pb-4 max-w-4xl mx-auto w-full">
            <TypingIndicator typingFrom={typing} />
            <div className="p-4 bg-[#0b0f19]/80 backdrop-blur-md border-t border-white/5 rounded-3xl">
              <MessageInput
                onSend={sendMessage}
                onTyping={() => {
                  const s = socketRef.current || getSocket();
                  if (activeChatType === "group") {
                    s.emit("typing", { encryptedData: encryptData({ type: "group", to: activeChat, from: user._id, groupId: activeChat }) });
                  } else {
                    s.emit("typing", { encryptedData: encryptData({ type: "user", to: activeChat, from: user._id }) });
                  }
                }}
                onMediaSend={sendMediaMessage}
                replyTo={replyToMessage}
                onCancelReply={() => setReplyToMessage(null)}
              />
            </div>
        </div>
    </div>

    {/* ------- GROUP SETTINGS MODAL ------- */}
    {showGroupSettings && activeGroup && (
      <GroupSettings
        group={activeGroup}
        user={user}
        allUsers={allUsers}
        onUpdateGroup={(updatedGroup) => {
          setGroups((prev) =>
            prev.map((g) =>
              String(g._id) === String(updatedGroup._id) ? updatedGroup : g
            )
          );
          if (String(activeGroup._id) === String(updatedGroup._id)) {
            setActiveGroup(updatedGroup);
          }
        }}
        onDeleteGroup={(groupId) => {
          setGroups((prev) =>
            prev.filter((g) => String(g._id) !== String(groupId))
          );
          if (String(activeGroup._id) === String(groupId)) {
            setActiveChat(null);
            setActiveGroup(null);
            setShowGroupSettings(false);
          }
        }}
        onAddMember={(updatedGroup) => {
          setGroups((prev) =>
            prev.map((g) =>
              String(g._id) === String(updatedGroup._id) ? updatedGroup : g
            )
          );
          if (String(activeGroup._id) === String(updatedGroup._id)) {
            setActiveGroup(updatedGroup);
          }
        }}
        onRemoveMember={(updatedGroup) => {
          setGroups((prev) =>
            prev.map((g) =>
              String(g._id) === String(updatedGroup._id) ? updatedGroup : g
            )
          );
          if (String(activeGroup._id) === String(updatedGroup._id)) {
            setActiveGroup(updatedGroup);
          }
        }}
        onClose={() => setShowGroupSettings(false)}
      />
    )}

    {/* ------- CALL MODAL ------- */}
    {(isIncomingCall || isCalling || isInCall) && (
      <CallModal
        isIncomingCall={isIncomingCall}
        callerName={callerName}
        isCalling={isCalling}
        calleeName={calleeName}
        onAccept={acceptCall}
        onReject={rejectCall}
        onEndCall={endCall}
        localStream={localStream}
      />
    )}
      {showUserInfo && activeChatUser && (
        <UserInfoModal
          user={activeChatUser}
          isOnline={onlineUsers.some((u) => String(u[0]) === String(activeChat))}
          onClose={() => setShowUserInfo(false)}
          defaultAvatar={DEFAULT_AVATAR}
        />
      )}
    </div>
  </div>
  );
}
