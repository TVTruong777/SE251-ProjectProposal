import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Separator } from './ui/separator';
import { MessageSquare, Send, Users, X, Circle, Paperclip, Image, Smile, ArrowDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

interface Message {
  senderId: number;
  senderName: string | null;
  senderAvatarUrl: string | null;
  senderColorTheme?: string;
  content: string;
  sentAt: string;
}

// Helper to bridge your UI type (which uses a simplified Message)
interface UIMessage extends Message {
    id: string; // Needed for React keys
    senderInitials: string; // Derived from name
    senderColor: string; // Derived from senderColorTheme
    time: string; // Derived from sentAt
}

interface Member {
  id: number;
  name: string;
  initials: string;
  color: string;
  role: string;
  online: boolean;
}

const getSessionId = () => {
    return localStorage.getItem('session_id_for_ws') || '';
};

const formatMessageForUI = (msg: Message, members: Member[]): UIMessage => {

    const senderName = msg.senderName || 'Unknown User';

    const memberInfo = members.find(m => m.id === msg.senderId);

    const nameForInitials = memberInfo?.name || senderName;
    const initials = nameForInitials
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);

    let color: string;
    if (memberInfo) {
        color = memberInfo.color;
    } else {
        const idHash = (msg.senderId * 3) % 5;
        const defaultColors = ['bg-red-500', 'bg-green-500', 'bg-purple-500', 'bg-yellow-600', 'bg-teal-500'];
        color = defaultColors[idHash];
    }

    const sentDate = new Date(msg.sentAt);
    const time = sentDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    return {
        ...msg,
        id: (new Date().getTime().toString() + Math.random().toString(36).substring(2, 9)),
        senderName: senderName, // Use the name from the message data
        senderInitials: initials,
        senderColor: color,
        time: time
    };
};

interface ChatProps {
  projectId: string;
  projectName: string;
  members: Member[];
  currentUserId: number;
  onClose: () => void;
}

export default function Chat({ projectId, projectName, members, currentUserId, onClose }: ChatProps) {
  // Load messages from store based on projectId, fallback to empty array if project not found
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const ws = useRef<WebSocket | null>(null);

  const scrollToBottom = (behavior: 'smooth' | 'auto' = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    const backendUrl = 'http://127.0.0.1:8000'; // Replace with your actual backend URL
    const sessionId = getSessionId(); // Get the active session ID

    // 1. Fetch Message History (REST API)
    const fetchHistory = async () => {
        try {
            const response = await fetch(`${backendUrl}/api/message/${projectId}`);
            if (!response.ok) {
                throw new Error('Failed to fetch chat history');
            }
            const history: Message[] = await response.json();

            // Format and update state
            const formattedHistory = history.map(msg => formatMessageForUI(msg, members));
            setMessages(formattedHistory);

            // Scroll to bottom after loading history
            setTimeout(() => scrollToBottom('auto'), 50);

        } catch (error) {
            console.error("Error fetching message history:", error);
        }
    };

    fetchHistory();

    const wsUrl = `${backendUrl.replace('http', 'ws')}/api/message/ws/chat/${projectId}?session_id=${sessionId}`;

    const websocket = new WebSocket(wsUrl);
    ws.current = websocket;

    websocket.onopen = () => {
      console.log('WebSocket Connected');
    };

    websocket.onmessage = (event) => {
      try {
        // The message is a JSON string of the MessageSent model
        const receivedData: Message = JSON.parse(event.data);

        // Format and add to messages state
        setMessages(prev => [...prev, formatMessageForUI(receivedData, members)]);

      } catch (e) {
        console.error("Error processing received message:", e, event.data);
      }
    };

    websocket.onclose = (event) => {
      console.log('WebSocket Disconnected:', event.code, event.reason);
      // Optional: Add logic for reconnecting
    };

    websocket.onerror = (error) => {
      console.error('WebSocket Error:', error);
    };

    // Cleanup function: Close the connection when the component unmounts
    return () => {
      websocket.close();
    };
  }, [projectId, members]);

  const handleSend = () => {
    if (!input.trim() || !ws.current || ws.current.readyState !== WebSocket.OPEN) {
        console.error("WebSocket is not open or input is empty.");
        return;
    }

    // Send only the message content as a string, as your backend expects:
    // data = await websocket.receive_text()
    ws.current.send(input);

    // Optimistic UI Update: We can update the UI immediately, but rely on the
    // WebSocket broadcast for the final, official message (which includes the DB timestamp).
    // For simplicity, we remove the mock local update and rely only on onmessage.

    setInput('');

    // NOTE: Remove the old mock data update and typing simulation here.
  };

  const handleScroll = () => {
    if (messagesContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isNearBottom);
    }
  };

  useEffect(() => {
    // Auto scroll to bottom on mount
    scrollToBottom('auto');
  }, []);

  useEffect(() => {
    // Auto scroll to bottom on new messages if user is near bottom
    if (messagesContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      if (isNearBottom) {
        scrollToBottom('smooth');
      }
    }
  }, [messages]);

  const groupMessagesByDate = (messages: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    
    messages.forEach(message => {
      const date = new Date(message.sentAt);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let dateKey: string;
      if (date.toDateString() === today.toDateString()) {
        dateKey = 'Today';
      } else if (date.toDateString() === yesterday.toDateString()) {
        dateKey = 'Yesterday';
      } else {
        dateKey = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(message);
    });
    
    return groups;
  };

  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="flex h-[600px] bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-gray-900">Project Chat</h3>
                <p className="text-xs text-gray-600">{members.length} members</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-hidden relative">
          <div
            ref={messagesContainerRef}
            onScroll={handleScroll}
            className="absolute inset-0 overflow-y-auto p-4 chat-scrollbar"
          >
            <div className="space-y-6">
            {Object.entries(messageGroups).map(([date, msgs]) => (
              <div key={date}>
                {/* Date Separator */}
                <div className="flex items-center gap-3 mb-4">
                  <Separator className="flex-1" />
                  <span className="text-xs text-gray-500 font-medium">{date}</span>
                  <Separator className="flex-1" />
                </div>

                {/* Messages for this date */}
                <div className="space-y-4">
                  {msgs.map((message, index) => {
                    const isCurrentUser = message.senderId === Number(currentUserId);
                    console.log({ currentUserId });
                    const showAvatar = index === 0 || msgs[index - 1].senderId !== message.senderId;

                    return (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
                      >
                        {/* Avatar */}
                        <div className="flex-shrink-0">
                          {showAvatar ? (
                            <Avatar className="w-8 h-8">
                              <AvatarFallback className={`text-white text-xs ${message.senderColor}`}>
                                {message.senderInitials}
                              </AvatarFallback>
                            </Avatar>
                          ) : (
                            <div className="w-8 h-8" />
                          )}
                        </div>

                        {/* Message Content */}
                        <div className={`flex flex-col gap-1 max-w-[70%] ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                          {showAvatar && (
                            <div className={`flex items-center gap-2 px-1 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                              <span className="text-xs text-gray-900">{message.senderName}</span>
                              <span className="text-xs text-gray-500">{message.time}</span>
                            </div>
                          )}
                          <div
                            className={`rounded-2xl px-4 py-2 ${
                              isCurrentUser
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Scroll to Bottom Button */}
          {showScrollButton && (
            <button
              onClick={() => scrollToBottom('smooth')}
              className="absolute bottom-4 right-4 bg-white hover:bg-gray-50 text-gray-700 rounded-full p-3 shadow-lg border border-gray-200 transition-all hover:scale-110 z-10"
              title="Scroll to bottom"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-200 bg-white">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <div className="flex gap-2 mb-2">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Paperclip className="w-4 h-4 text-gray-500" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Image className="w-4 h-4 text-gray-500" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Smile className="w-4 h-4 text-gray-500" />
                </Button>
              </div>
              <Input
                placeholder="Type a message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                className="resize-none"
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={!input.trim()}
              className="bg-blue-600 hover:bg-blue-700 h-10"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Press Enter to send, Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
