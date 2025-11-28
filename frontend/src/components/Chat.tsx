import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Separator } from './ui/separator';
import { MessageSquare, Send, Users, X, Circle, Paperclip, Image, Smile, ArrowDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  content: string;
  timestamp: string;
  time: string;
}

interface Member {
  id: string;
  name: string;
  initials: string;
  color: string;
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

// Mock data store for messages per project
const projectMessagesStore: { [key: string]: Message[] } = {
  '1': [ // Website Redesign
    {
      id: '1',
      senderId: '1',
      senderName: 'John Doe',
      senderInitials: 'JD',
      senderColor: 'bg-blue-500',
      content: 'Good morning team! Ready to review the new mockups for the homepage?',
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
      time: '2 days ago'
    },
    {
      id: '2',
      senderId: '2',
      senderName: 'Sarah Smith',
      senderInitials: 'SS',
      senderColor: 'bg-purple-500',
      content: 'Morning! Yes, I\'ve already implemented the responsive grid system we discussed.',
      timestamp: new Date(Date.now() - 86400000 * 2 + 300000).toISOString(),
      time: '2 days ago'
    },
    {
      id: '3',
      senderId: '3',
      senderName: 'Mike Johnson',
      senderInitials: 'MJ',
      senderColor: 'bg-green-500',
      content: 'The content is looking great! Just need to finalize the About section.',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      time: '2 hours ago'
    },
    {
      id: '4',
      senderId: '1',
      senderName: 'John Doe',
      senderInitials: 'JD',
      senderColor: 'bg-blue-500',
      content: 'Let me know if you need any design assets for the About section.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      time: '1 hour ago'
    },
    {
      id: '5',
      senderId: '2',
      senderName: 'Sarah Smith',
      senderInitials: 'SS',
      senderColor: 'bg-purple-500',
      content: 'The animations are working perfectly now. Should we do a quick review call?',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      time: '30 mins ago'
    }
  ],
  '2': [ // Mobile App Redesign
    {
      id: '1',
      senderId: '2',
      senderName: 'Sarah Smith',
      senderInitials: 'SS',
      senderColor: 'bg-purple-500',
      content: 'Hey team! The authentication module is complete and tested.',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      time: 'Yesterday'
    },
    {
      id: '2',
      senderId: '3',
      senderName: 'Mike Johnson',
      senderInitials: 'MJ',
      senderColor: 'bg-green-500',
      content: 'Awesome! I\'ll integrate it with the backend API today.',
      timestamp: new Date(Date.now() - 86400000 + 300000).toISOString(),
      time: 'Yesterday'
    },
    {
      id: '3',
      senderId: '2',
      senderName: 'Sarah Smith',
      senderInitials: 'SS',
      senderColor: 'bg-purple-500',
      content: 'Quick question - should we use biometric authentication for iOS?',
      timestamp: new Date(Date.now() - 5400000).toISOString(),
      time: '1 hour ago'
    },
    {
      id: '4',
      senderId: '3',
      senderName: 'Mike Johnson',
      senderInitials: 'MJ',
      senderColor: 'bg-green-500',
      content: 'Yes! Face ID would be a great addition. Let\'s add it to the sprint.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      time: '1 hour ago'
    }
  ],
  '3': [ // Backend API v2
    {
      id: '1',
      senderId: '4',
      senderName: 'Emily Chen',
      senderInitials: 'EC',
      senderColor: 'bg-orange-500',
      content: 'Good news team! All the endpoints for user management are complete.',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      time: 'Yesterday'
    },
    {
      id: '2',
      senderId: '5',
      senderName: 'David Lee',
      senderInitials: 'DL',
      senderColor: 'bg-indigo-500',
      content: 'Great work! I\'ve set up the staging environment for testing.',
      timestamp: new Date(Date.now() - 86400000 + 600000).toISOString(),
      time: 'Yesterday'
    },
    {
      id: '3',
      senderId: '4',
      senderName: 'Emily Chen',
      senderInitials: 'EC',
      senderColor: 'bg-orange-500',
      content: 'Perfect! Let me update the API documentation with the latest changes.',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      time: '2 hours ago'
    },
    {
      id: '4',
      senderId: '5',
      senderName: 'David Lee',
      senderInitials: 'DL',
      senderColor: 'bg-indigo-500',
      content: 'Should we run load testing before deployment?',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      time: '1 hour ago'
    },
    {
      id: '5',
      senderId: '4',
      senderName: 'Emily Chen',
      senderInitials: 'EC',
      senderColor: 'bg-orange-500',
      content: 'Absolutely! Let\'s schedule it for tomorrow morning.',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      time: '30 mins ago'
    }
  ],
  '4': [ // Marketing Campaign Q4
    {
      id: '1',
      senderId: '1',
      senderName: 'Mike Chen',
      senderInitials: 'MC',
      senderColor: 'bg-teal-500',
      content: 'Hey everyone! The Q4 campaign strategy is ready for review.',
      timestamp: new Date(Date.now() - 172800000).toISOString(),
      time: '2 days ago'
    },
    {
      id: '2',
      senderId: '2',
      senderName: 'Marketing Team',
      senderInitials: 'MT',
      senderColor: 'bg-pink-500',
      content: 'Looks great! Love the multi-channel approach.',
      timestamp: new Date(Date.now() - 172800000 + 900000).toISOString(),
      time: '2 days ago'
    },
    {
      id: '3',
      senderId: '1',
      senderName: 'Mike Chen',
      senderInitials: 'MC',
      senderColor: 'bg-teal-500',
      content: 'We need to finalize the budget allocation by end of week.',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      time: '2 hours ago'
    },
    {
      id: '4',
      senderId: '2',
      senderName: 'Marketing Team',
      senderInitials: 'MT',
      senderColor: 'bg-pink-500',
      content: 'I\'ll prepare the breakdown and share it tomorrow.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      time: '1 hour ago'
    }
  ],
  '5': [ // Customer Portal
    {
      id: '1',
      senderId: '6',
      senderName: 'Alex Brown',
      senderInitials: 'AB',
      senderColor: 'bg-pink-500',
      content: '🎉 Project complete! The customer portal is live!',
      timestamp: new Date(Date.now() - 1209600000).toISOString(),
      time: '2 weeks ago'
    },
    {
      id: '2',
      senderId: '1',
      senderName: 'Project Manager',
      senderInitials: 'PM',
      senderColor: 'bg-blue-500',
      content: 'Congratulations Alex! Excellent work on this project.',
      timestamp: new Date(Date.now() - 1209600000 + 900000).toISOString(),
      time: '2 weeks ago'
    },
    {
      id: '3',
      senderId: '6',
      senderName: 'Alex Brown',
      senderInitials: 'AB',
      senderColor: 'bg-pink-500',
      content: 'Thanks! All documentation and deliverables have been uploaded.',
      timestamp: new Date(Date.now() - 1209600000 + 1800000).toISOString(),
      time: '2 weeks ago'
    },
    {
      id: '4',
      senderId: '1',
      senderName: 'Project Manager',
      senderInitials: 'PM',
      senderColor: 'bg-blue-500',
      content: 'Perfect! We\'ll schedule a retrospective meeting next week.',
      timestamp: new Date(Date.now() - 604800000).toISOString(),
      time: '1 week ago'
    }
  ],
  '6': [ // Data Migration
    {
      id: '1',
      senderId: '6',
      senderName: 'Alex Brown',
      senderInitials: 'AB',
      senderColor: 'bg-pink-500',
      content: 'Starting the data migration process today. Fingers crossed!',
      timestamp: new Date(Date.now() - 345600000).toISOString(),
      time: '4 days ago'
    },
    {
      id: '2',
      senderId: '1',
      senderName: 'Data Team Lead',
      senderInitials: 'DT',
      senderColor: 'bg-indigo-500',
      content: 'Good luck! Make sure to follow the migration plan step by step.',
      timestamp: new Date(Date.now() - 345600000 + 600000).toISOString(),
      time: '4 days ago'
    },
    {
      id: '3',
      senderId: '6',
      senderName: 'Alex Brown',
      senderInitials: 'AB',
      senderColor: 'bg-pink-500',
      content: 'Update: 55% complete! Running into some encoding issues with legacy data.',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      time: '2 hours ago'
    },
    {
      id: '4',
      senderId: '1',
      senderName: 'Data Team Lead',
      senderInitials: 'DT',
      senderColor: 'bg-indigo-500',
      content: 'Let me check the transformation scripts. I might have a solution.',
      timestamp: new Date(Date.now() - 5400000).toISOString(),
      time: '1.5 hours ago'
    },
    {
      id: '5',
      senderId: '6',
      senderName: 'Alex Brown',
      senderInitials: 'AB',
      senderColor: 'bg-pink-500',
      content: 'Thanks! That would be really helpful.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      time: '1 hour ago'
    }
  ]
};

export default function Chat({ projectId, projectName, members, currentUserId, onClose }: ChatProps) {
  // Load messages from store based on projectId, fallback to empty array if project not found
  const [messages, setMessages] = useState<Message[]>(projectMessagesStore[projectId] || []);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: 'smooth' | 'auto' = 'smooth') => {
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

  const handleSend = () => {
    if (!input.trim()) return;

    const currentUser = members.find(m => m.id === currentUserId) || members[0];
    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: currentUserId,
      senderName: currentUser.name,
      senderInitials: currentUser.initials,
      senderColor: currentUser.color,
      content: input,
      timestamp: new Date().toISOString(),
      time: 'Just now'
    };

    // Update both local state and global store
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    projectMessagesStore[projectId] = updatedMessages;
    setInput('');

    // Simulate another user typing after sending
    setTimeout(() => {
      const randomMember = members.filter(m => m.id !== currentUserId)[Math.floor(Math.random() * (members.length - 1))];
      if (randomMember && Math.random() > 0.5) {
        setIsTyping(true);
        setTypingUser(randomMember.name);
        
        setTimeout(() => {
          setIsTyping(false);
          setTypingUser(null);
        }, 2000);
      }
    }, 1000);
  };

  const groupMessagesByDate = (messages: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    
    messages.forEach(message => {
      const date = new Date(message.timestamp);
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
  const onlineMembers = members.filter(m => m.online);
  const offlineMembers = members.filter(m => !m.online);

  return (
    <div className="flex h-[600px] bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Sidebar - Members List */}
      <div className="w-64 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-5 h-5 text-gray-600" />
            <h3 className="text-gray-900">Team Members</h3>
          </div>
          <p className="text-xs text-gray-600">{projectName}</p>
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto chat-scrollbar">
            <div className="p-3">
            {/* Online Members */}
            {onlineMembers.length > 0 && (
              <div className="mb-4">
                <p className="text-xs text-gray-500 mb-2 px-2">ONLINE — {onlineMembers.length}</p>
                <div className="space-y-1">
                  {onlineMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="relative">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className={`text-white text-xs ${member.color}`}>
                            {member.initials}
                          </AvatarFallback>
                        </Avatar>
                        <Circle className="w-3 h-3 absolute bottom-0 right-0 fill-green-500 text-green-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 truncate">{member.name}</p>
                        <p className="text-xs text-gray-500 truncate">{member.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Offline Members */}
            {offlineMembers.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 mb-2 px-2">OFFLINE — {offlineMembers.length}</p>
                <div className="space-y-1">
                  {offlineMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer opacity-60"
                    >
                      <div className="relative">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className={`text-white text-xs ${member.color}`}>
                            {member.initials}
                          </AvatarFallback>
                        </Avatar>
                        <Circle className="w-3 h-3 absolute bottom-0 right-0 fill-gray-400 text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 truncate">{member.name}</p>
                        <p className="text-xs text-gray-500 truncate">{member.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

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
                    const isCurrentUser = message.senderId === currentUserId;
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
