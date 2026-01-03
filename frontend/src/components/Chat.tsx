import { Button } from './ui/button';
import { Input } from './ui/input';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Separator } from './ui/separator';
import { MessageSquare, Send, X, ArrowDown, Users, Trash2, MoreVertical, Reply, Paperclip } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

interface Message {
  id: string;
  messageId?: number; // Real database ID for deletion
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  senderAvatar?: string | null;
  content: string;
  timestamp: string;
  time: string;
  attachments?: Array<{
    id: number;
    name: string;
    file_type: string;
    file_url: string;
    file_size: number;
  }>;
  replyTo?: {
    messageId: string;
    senderName: string;
    content: string;
  };
}

interface Member {
  id: string;
  name: string;
  initials: string;
  color: string;
  avatar_url?: string | null;
  role: string;
  online: boolean;
}

interface ChatProps {
  projectId: string;
  projectName: string;
  members: Member[];
  currentUserId: string;
  onClose: () => void;
}

export default function Chat({ projectId, projectName, members, currentUserId, onClose }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clickedMessageId, setClickedMessageId] = useState<string | null>(null);
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const [mentionStartPos, setMentionStartPos] = useState(0);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debug members and currentUserId
  useEffect(() => {
    console.log('Chat Component Props:');
    console.log('- Members:', members);
    console.log('- Current User ID:', currentUserId);
    console.log('- Members count:', members?.length);
  }, [members, currentUserId]);

  // Helper function to get initials from name
  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return parts[0][0] + parts[1][0];
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Helper function to get a color for a user
  const getColorForUser = (userId: string) => {
    const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 'bg-indigo-500', 'bg-pink-500', 'bg-teal-500'];
    const index = parseInt(userId) % colors.length;
    return colors[index];
  };

  // Calculate relative time
  const getRelativeTime = (timestamp: string) => {
    // Handle MySQL datetime format: "2025-12-24 13:33:40"
    // Replace space with 'T' to make it ISO-compatible
    const isoTimestamp = timestamp.replace(' ', 'T');
    const messageDate = new Date(isoTimestamp);
    const now = new Date();
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return messageDate.toLocaleDateString();
  };

  // Fetch messages on component mount and poll for updates
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`/api/message/${projectId}`);
        
        // Transform backend messages to frontend format
        const transformedMessages: Message[] = response.data.map((msg: any) => {
          const member = members.find(m => m.id === msg.sender_id);
          
          return {
            id: msg.sent_at + msg.sender_id,
            messageId: msg.message_id, // Store real DB ID
            senderId: String(msg.sender_id), // Convert to string to match currentUserId
            senderName: msg.sender_name || member?.name || 'Unknown User',
            senderInitials: member?.initials || getInitials(msg.sender_name || 'Unknown'),
            senderColor: member?.color || getColorForUser(msg.sender_id),
            senderAvatar: member?.avatar_url || null,
            content: msg.content,
            timestamp: msg.sent_at,
            time: getRelativeTime(msg.sent_at),
            attachments: msg.attachments || []
          };
        });

        // Replace optimistic messages with actual backend data
        setMessages((prev) => {
          // Remove all optimistic (temp-) messages first
          const nonOptimistic = prev.filter(m => !m.id.startsWith('temp-'));
          
          // Create a key based on sender and content to detect duplicates
          const keyOf = (m: Message) => `${m.senderId}|${m.content}`;
          const existingKeys = new Set(nonOptimistic.map(keyOf));
          
          // Add only new messages from backend that don't exist
          const newMessages = transformedMessages.filter(m => !existingKeys.has(keyOf(m)));
          
          // Combine and sort by timestamp
          const merged = [...nonOptimistic, ...newMessages];
          merged.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
          
          return merged;
        });
      } catch (error) {
        console.error('Failed to fetch messages:', error);
        setError('Cannot connect to server. Please ensure the backend is running.');
        setMessages([]);
      } finally {
        setIsLoading(false);
      }
    };

    // Initial fetch
    fetchMessages();

    // Poll for new messages every 5 seconds
    const pollInterval = setInterval(fetchMessages, 5000);

    return () => clearInterval(pollInterval);
  }, [projectId, members]);

  // Delete message handler
  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Delete this message?')) return;
    
    try {
      // Find message to get backend ID
      const message = messages.find(m => m.id === messageId);
      if (!message || !message.messageId) {
        alert('Cannot delete this message');
        return;
      }
      
      // Call backend with real message_id
      await axios.delete(`/api/message/${message.messageId}`);
      
      // Remove from local state
      setMessages(prev => prev.filter(m => m.id !== messageId));
      setContextMenu(null);
    } catch (error) {
      console.error('Failed to delete message:', error);
      alert('Failed to delete message');
    }
  };

  // Menu handlers
  const handleToggleMenu = (messageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === messageId ? null : messageId);
  };

  const handleCloseMenu = () => {
    setOpenMenuId(null);
  };

  // Reply handler
  const handleReply = (message: Message) => {
    setReplyingTo(message);
    setOpenMenuId(null);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  // Close menu when clicking anywhere
  useEffect(() => {
    const handleClick = () => {
      setOpenMenuId(null);
      setShowMentionSuggestions(false);
    };
    document.addEventListener('click', handleClick);
    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, []);

  // Format full timestamp for clicked message
  const formatFullTimestamp = (timestamp: string) => {
    const isoTimestamp = timestamp.replace(' ', 'T');
    const date = new Date(isoTimestamp);
    return date.toLocaleString('vi-VN', { 
      year: 'numeric',
      month: '2-digit', 
      day: '2-digit',
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Handle input change with mention detection
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const cursorPos = e.target.selectionStart || 0;
    
    setInput(value);
    
    // Check for @ mention
    const lastAtIndex = value.lastIndexOf('@', cursorPos - 1);
    
    if (lastAtIndex !== -1) {
      const textAfterAt = value.substring(lastAtIndex + 1, cursorPos);
      const hasSpace = textAfterAt.includes(' ');
      
      if (!hasSpace && textAfterAt.length <= 20) {
        setMentionSearch(textAfterAt.toLowerCase());
        setMentionStartPos(lastAtIndex);
        setShowMentionSuggestions(true);
      } else {
        setShowMentionSuggestions(false);
      }
    } else {
      setShowMentionSuggestions(false);
    }
  };

  // Handle mention selection
  const handleMentionSelect = (member: Member) => {
    const beforeMention = input.substring(0, mentionStartPos);
    const afterMention = input.substring(inputRef.current?.selectionStart || input.length);
    const newInput = beforeMention + `@${member.name} ` + afterMention;
    
    setInput(newInput);
    setShowMentionSuggestions(false);
    inputRef.current?.focus();
  };

  // Handle @all mention
  const handleMentionAll = () => {
    const beforeMention = input.substring(0, mentionStartPos);
    const afterMention = input.substring(inputRef.current?.selectionStart || input.length);
    const newInput = beforeMention + '@all ' + afterMention;
    
    setInput(newInput);
    setShowMentionSuggestions(false);
    inputRef.current?.focus();
  };

  // Filter members for mention suggestions (exclude current user)
  const getMentionSuggestions = () => {
    console.log('getMentionSuggestions called:');
    console.log('- All members:', members);
    console.log('- Current user ID:', currentUserId);
    console.log('- Mention search:', mentionSearch);
    
    const filtered = members
      .filter(m => {
        console.log(`  Checking member ${m.name} (id: ${m.id}) vs currentUserId ${currentUserId}: ${m.id !== currentUserId}`);
        return m.id !== currentUserId;
      })
      .filter(m => 
        m.name.toLowerCase().includes(mentionSearch.toLowerCase()) ||
        mentionSearch === ''
      )
      .slice(0, 5);
    
    console.log('- Filtered result:', filtered);
    return filtered;
  };

  // Handle sending messages
  const handleSend = async () => {
    console.log('handleSend called', { input, isLoading, currentUserId });
    if (!input.trim()) return;

    setShowMentionSuggestions(false); // Close mention suggestions when sending

    // Validate numeric user id
    const numericUserId = parseInt(currentUserId);
    if (Number.isNaN(numericUserId)) {
      console.error('Invalid currentUserId, expected a number-like string', { currentUserId });
      alert('Cannot send: invalid current user. Please re-login.');
      return;
    }

    const currentUser = members.find(m => m.id === currentUserId) || members[0];
    // Try to get avatar from members or fallback to localStorage (set by App on update)
    const fallbackAvatar = typeof window !== 'undefined' ? localStorage.getItem('userAvatar') : null;
    console.log('Sending message:', { currentUser, projectId });
    const messageContent = input;
    setInput(''); // Clear input immediately for better UX

    // Optimistically add message to UI
    const optimisticMessage: Message = {
      id: 'temp-' + Date.now().toString(),
      senderId: currentUserId,
      senderName: currentUser.name,
      senderInitials: currentUser.initials,
      senderColor: currentUser.color,
      senderAvatar: (currentUser as any).avatar_url || fallbackAvatar || null,
      content: messageContent,
      timestamp: new Date().toISOString(),
      time: 'Just now',
      replyTo: replyingTo ? {
        messageId: replyingTo.id,
        senderName: replyingTo.senderName,
        content: replyingTo.content
      } : undefined
    };

    setMessages(prev => [...prev, optimisticMessage]);
    setReplyingTo(null); // Clear reply state after sending

    try {
      // Send message to backend
      console.log('Posting to API:', {
        project_id: parseInt(projectId),
        user_id: numericUserId,
        content: messageContent,
        attachment_ids: []
      });
      const response = await axios.post('/api/message/', {
        project_id: parseInt(projectId),
        user_id: numericUserId,
        content: messageContent,
        attachment_ids: []
      });

      // Message sent successfully - will be fetched in next poll
      console.log('Message sent successfully', response.data);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
      // Show error
      alert('Failed to send message. Please try again.');
      // Restore input
      setInput(messageContent);
    }
  };

  // Scroll handling
  const scrollToBottom = (behavior: 'auto' | 'smooth' = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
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
      // Handle MySQL datetime format
      const isoTimestamp = message.timestamp.replace(' ', 'T');
      const date = new Date(isoTimestamp);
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
    <div className="flex h-[600px] bg-white rounded-lg shadow-lg overflow-hidden relative">
      {/* Mention Suggestions - positioned above entire chat */}
      {showMentionSuggestions && (
        <div className="absolute top-[200px] left-8 bg-white border border-gray-200 rounded-lg shadow-xl w-80 max-h-48 overflow-y-auto z-50">
          <div className="p-2">
            <button
              onClick={handleMentionAll}
              className="w-full text-left px-3 py-2 hover:bg-blue-50 rounded-md flex items-center gap-2"
            >
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-medium">all</div>
                <div className="text-xs text-gray-500">Mention everyone</div>
              </div>
            </button>
            <Separator className="my-2" />
            {getMentionSuggestions().map((member) => (
              <button
                key={member.id}
                onClick={() => handleMentionSelect(member)}
                className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-md flex items-center gap-2"
              >
                <Avatar className="w-8 h-8">
                  {member.avatar_url ? (
                    <AvatarImage src={member.avatar_url} alt={member.name} />
                  ) : (
                    <AvatarFallback className={`text-white text-xs ${member.color}`}>
                      {member.initials}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <div className="text-sm font-medium">{member.name}</div>
                  <div className="text-xs text-gray-500">{member.role}</div>
                </div>
              </button>
            ))}
            {getMentionSuggestions().length === 0 && mentionSearch && (
              <div className="px-3 py-2 text-sm text-gray-500">No members found</div>
            )}
          </div>
        </div>
      )}
      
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
          {error && (
            <div className="absolute top-0 left-0 right-0 bg-red-50 border-b border-red-200 px-4 py-3 z-10">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          <div
            ref={messagesContainerRef}
            onScroll={handleScroll}
            className="absolute inset-0 overflow-y-auto p-4 chat-scrollbar"
            style={{ paddingTop: error ? '60px' : '16px' }}
            onContextMenu={(e) => {
              // Reset context menu khi right-click vào vùng trống
              const target = e.target as HTMLElement;
              if (target === messagesContainerRef.current || target.classList.contains('space-y-6') || target.classList.contains('space-y-4')) {
                e.preventDefault();
                setContextMenu(null);
              }
            }}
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
                    const isCurrentUser = message.senderId === currentUserId;
                    const showAvatar = index === 0 || msgs[index - 1].senderId !== message.senderId;

                    return (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
                        data-message-id={message.id}
                      >
                        {/* Avatar */}
                        <div className="flex-shrink-0">
                          {showAvatar ? (
                            <Avatar className="w-8 h-8">
                              {message.senderAvatar ? (
                                <AvatarImage src={message.senderAvatar} alt={message.senderName} />
                              ) : (
                                <AvatarFallback className={`text-white text-xs ${message.senderColor}`}>
                                  {message.senderInitials}
                                </AvatarFallback>
                              )}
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
                              <span 
                                className="text-xs text-gray-500 cursor-pointer hover:underline"
                                onClick={() => setClickedMessageId(clickedMessageId === message.id ? null : message.id)}
                                title="Click to see full timestamp"
                              >
                                {clickedMessageId === message.id ? formatFullTimestamp(message.timestamp) : message.time}
                              </span>
                            </div>
                          )}
                          <div className="relative group flex items-center gap-2">
                            <div
                              className={`rounded-2xl px-4 py-2 ${
                                isCurrentUser
                                  ? 'bg-blue-600 text-white rounded-br-sm'
                                  : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                              }`}
                            >
                              {/* Display replied message */}
                              {message.replyTo && (
                                <div className={`mb-2 pb-2 border-l-2 pl-2 ${
                                  isCurrentUser ? 'border-blue-300' : 'border-gray-400'
                                }`}>
                                  <div className={`text-xs font-medium ${
                                    isCurrentUser ? 'text-blue-100' : 'text-gray-600'
                                  }`}>
                                    {message.replyTo.senderName}
                                  </div>
                                  <div className={`text-xs ${
                                    isCurrentUser ? 'text-blue-200' : 'text-gray-500'
                                  } line-clamp-2`}>
                                    {message.replyTo.content}
                                  </div>
                                </div>
                              )}
                              <p className="text-sm whitespace-pre-wrap">
                                {message.content.split(/(@\w+(?:\s+\w+)*|@all)/g).map((part, i) => 
                                  part.match(/^@/) ? (
                                    <span key={i} className="font-bold">{part}</span>
                                  ) : (
                                    <span key={i}>{part}</span>
                                  )
                                )}
                              </p>
                            
                            {/* Display attachments */}
                            {message.attachments && message.attachments.length > 0 && (
                              <div className="mt-2 space-y-2">
                                {message.attachments.map((att) => {
                                  const isImage = att.file_type.startsWith('image/');
                                  return (
                                    <div key={att.id} className="flex flex-col gap-2">
                                      {isImage ? (
                                        <a 
                                          href={att.file_url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="block"
                                        >
                                          <img 
                                            src={att.file_url} 
                                            alt={att.name}
                                            className="max-w-xs max-h-48 rounded-lg cursor-pointer hover:opacity-90"
                                          />
                                        </a>
                                      ) : (
                                        <a 
                                          href={att.file_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            isCurrentUser 
                                              ? 'bg-blue-700 hover:bg-blue-800' 
                                              : 'bg-gray-200 hover:bg-gray-300'
                                          }`}
                                        >
                                          <Paperclip className="w-4 h-4" />
                                          <span className="text-xs">{att.name}</span>
                                        </a>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            </div> {/* Close rounded-2xl message content div */}
                            
                            {/* Action buttons - shows on hover */}
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                              {/* Reply button */}
                              <button
                                onClick={() => handleReply(message)}
                                className="p-1.5 hover:bg-gray-200 rounded-full"
                                title="Reply"
                              >
                                <Reply className="w-4 h-4 text-gray-600" />
                              </button>
                              
                              {/* More options button - only for current user's messages */}
                              {isCurrentUser && message.messageId && (
                                <>
                                  <button
                                    onClick={(e) => handleToggleMenu(message.id, e)}
                                    className="p-1.5 hover:bg-gray-200 rounded-full"
                                    title="More options"
                                  >
                                    <MoreVertical className="w-4 h-4 text-gray-600" />
                                  </button>
                                  
                                  {/* Dropdown menu for delete */}
                                  {openMenuId === message.id && (
                                    <div className={`absolute top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 py-1 min-w-[140px] animate-fadeIn ${
                                      isCurrentUser ? 'right-0' : 'left-0'
                                    }`}>
                                      <button
                                        onClick={() => handleDeleteMessage(message.id)}
                                        className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 flex items-center gap-2 text-red-600"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                        Delete
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div> {/* Close relative group div */}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {/* Typing Indicator */}
            {isTyping && typingUser && (
              <div className="flex gap-3 items-center">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-gray-300">
                    <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
                <span className="text-xs text-gray-500">{typingUser} is typing...</span>
              </div>
            )}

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
        <div className="p-4 border-t border-gray-200 bg-white relative">
          {/* Reply Preview */}
          {replyingTo && (
            <div className="flex items-center justify-between bg-gray-100 border-l-4 border-blue-600 px-4 py-2 rounded-md mb-2">
              <div className="flex items-center gap-2">
                <Reply className="w-4 h-4 text-blue-600" />
                <div>
                  <div className="text-xs text-gray-600">Replying to {replyingTo.senderName}</div>
                  <div className="text-sm text-gray-900 truncate max-w-md">{replyingTo.content}</div>
                </div>
              </div>
              <button
                onClick={handleCancelReply}
                className="p-1 hover:bg-gray-200 rounded-full"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          )}
          
          <div className="flex gap-2 items-end">
            <Input
              ref={inputRef}
              placeholder={isLoading ? "Loading messages..." : "Type @ to mention members..."}
              value={input}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!showMentionSuggestions) {
                    handleSend();
                  }
                } else if (e.key === 'Escape') {
                  setShowMentionSuggestions(false);
                } else if (e.key === 'ArrowDown' && showMentionSuggestions) {
                  e.preventDefault();
                  // Focus first suggestion (could be enhanced)
                } else if (e.key === 'ArrowUp' && showMentionSuggestions) {
                  e.preventDefault();
                }
              }}
              className="resize-none"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim()}
              className="bg-blue-600 hover:bg-blue-700 h-10"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Press Enter to send
          </p>
        </div>
      </div>
    </div>
  );
}
