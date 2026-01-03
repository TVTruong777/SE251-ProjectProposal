import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Bot, User, Send, Loader2, FileText, Sparkles, X } from 'lucide-react';
import React, { useState, useEffect, useCallback, useRef } from 'react';

const WS_URL = 'ws://localhost:8000/api/chatbot/ws/chat';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
}

interface ChatbotProps {
  projectName: string;
  projectDescription: string;
  tasks: Array<{
    title: string;
    description: string;
    status: string;
  }>;
  members: Array<{
    name: string;
    role: string;
  }>;
  attachments: Array<{
    id: string;
    name: string;
    type: string;
  }>;
  projectId?: number | string;
  onClose: () => void;
}

export default function Chatbot({ projectName, projectDescription, tasks, members, attachments, projectId, onClose }: ChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Use a ref to hold the WebSocket instance so it persists across renders
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    // First: fetch persisted history for this project (if any)
    (async () => {
      try {
        if (projectId) {
          const res = await fetch(`/api/chatbot/history/${projectId}`);
          if (res.ok) {
            const body = await res.json();
            const msgs = (body.messages || []).map((m: any, i: number) => ({
              id: `hist-${i}-${Date.now()}`,
              role: m.role,
              content: m.content,
              timestamp: m.timestamp || new Date().toLocaleTimeString()
            }));
            if (msgs.length) setMessages(prev => [...prev, ...msgs]);
          }
        }
      } catch (e) {
        console.warn('Failed to load chatbot history', e);
      }
    })();

    // 2. Initialize Connection
    ws.current = new WebSocket(WS_URL);

    ws.current.onopen = () => {
      console.log('WebSocket Connected!');
      
      // Send project context (including projectId) as first message
      const projectContext: any = {
        projectName,
        projectDescription,
        tasks: tasks || [],
        members: members || [],
        attachments: attachments.map(att => ({ name: att.name, type: att.type }))
      };
      if (projectId) projectContext.projectId = projectId;

      ws.current?.send(JSON.stringify(projectContext));
      console.log('Sent project context:', projectContext);
    };

    ws.current.onclose = () => {
        console.log('WebSocket Disconnected. Attempting to reconnect...');
        // In a real app, you might add reconnection logic here
    };

    ws.current.onerror = (error) => {
      console.error('WebSocket Error:', error);
      setIsLoading(false);
      // Optional: Display an error message to the user
    };

    // 2. Handle Incoming Messages from the Backend
    ws.current.onmessage = (event) => {
      const replyContent = event.data as string;

      setMessages(prev => {
        // Stop loading state
        setIsLoading(false);

        // This is a simple implementation assuming the backend sends the full message at once.
        // If you implement streaming, this logic will need to change (see note below).
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: replyContent, // Directly use the received text
          timestamp: new Date().toLocaleTimeString(),
          // Note: Sources are not handled here, as your backend doesn't send them yet.
          // You'd need to modify the backend to send a JSON object if you want structured data.
        };
        return [...prev, assistantMessage];
      });
    };

    // 3. Cleanup function when the component unmounts
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [projectId]);

  useEffect(() => {
    const messagesContainer = document.getElementById('chatbot-messages');
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    // Check for connection status
    if (!input.trim() || isLoading || ws.current?.readyState !== WebSocket.OPEN) {
        if (ws.current?.readyState !== WebSocket.OPEN) {
            console.error("WebSocket is not open.");
        }
        return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages(prev => [...prev, userMessage]);

    // --- New Live Logic ---
    try {
        setIsLoading(true);
        // Send the user input as a plain text string to the backend
        ws.current.send(input);
    } catch (error) {
        console.error("Failed to send message:", error);
        setIsLoading(false);
        // Optional: Revert adding the user message if sending failed immediately
    }
    // Clear input after sending
    setInput('');
  };

  const generateResponse = (userInput: string): { content: string; sources?: string[] } => {
    const lowerInput = userInput.toLowerCase();
    
    // Summary request
    if (lowerInput.includes('summary') || lowerInput.includes('summarize') || lowerInput.includes('overview')) {
      return {
        content: `Here's a summary of the "${projectName}" project:\n\n${projectDescription}\n\nThe project has ${attachments.length} document(s) attached, including ${attachments.slice(0, 3).map(a => a.name).join(', ')}${attachments.length > 3 ? `, and ${attachments.length - 3} more` : ''}. These documents contain detailed specifications, design assets, and implementation guidelines.\n\nKey aspects include:\n• Clear project goals and deliverables\n• Well-defined timeline and milestones\n• Comprehensive documentation\n• Active collaboration among team members`,
        sources: attachments.slice(0, 3).map(a => a.name)
      };
    }
    
    // Documents/Files request
    if (lowerInput.includes('document') || lowerInput.includes('file') || lowerInput.includes('attachment')) {
      return {
        content: `The project has ${attachments.length} document(s) attached:\n\n${attachments.map((a, i) => `${i + 1}. ${a.name} (${a.type.toUpperCase()})`).join('\n')}\n\nThese documents contain important project information including specifications, designs, and guidelines. Would you like me to provide more details about any specific document?`,
        sources: attachments.map(a => a.name)
      };
    }
    
    // Goals/Objectives request
    if (lowerInput.includes('goal') || lowerInput.includes('objective') || lowerInput.includes('purpose')) {
      return {
        content: `Based on the project description, the main goals of "${projectName}" are:\n\n${projectDescription}\n\nThe project aims to deliver a comprehensive solution that meets all stakeholder requirements while maintaining high quality standards. The attached documentation provides detailed specifications and success criteria.`,
        sources: [attachments[0]?.name].filter(Boolean)
      };
    }
    
    // Timeline/Schedule request
    if (lowerInput.includes('timeline') || lowerInput.includes('schedule') || lowerInput.includes('deadline') || lowerInput.includes('when')) {
      return {
        content: `The project timeline is structured with clear milestones and deadlines. According to the project documents:\n\n• Planning and design phases are underway\n• Development is progressing according to schedule\n• Regular reviews ensure we stay on track\n• Final deliverables will be completed as per the agreed timeline\n\nFor specific dates and detailed schedules, please refer to the project timeline document in the attachments.`,
        sources: attachments.filter(a => a.name.toLowerCase().includes('timeline') || a.name.toLowerCase().includes('schedule')).map(a => a.name)
      };
    }
    
    // Team/Members request
    if (lowerInput.includes('team') || lowerInput.includes('member') || lowerInput.includes('who')) {
      return {
        content: `The project team consists of skilled professionals with diverse expertise:\n\n• Project owners who provide strategic direction\n• Designers who create the visual and user experience\n• Developers who implement the solutions\n• Content specialists who ensure quality deliverables\n\nEach team member has access to all project documentation and contributes their expertise to achieve project goals.`,
        sources: []
      };
    }
    
    // Requirements request
    if (lowerInput.includes('requirement') || lowerInput.includes('specification') || lowerInput.includes('feature')) {
      return {
        content: `The project requirements are comprehensively documented in the attached files. Key requirements include:\n\n${projectDescription}\n\nDetailed functional and non-functional requirements can be found in the specification documents. These cover:\n• Core features and functionality\n• User experience requirements\n• Technical specifications\n• Quality and performance criteria\n\nWould you like me to elaborate on any specific requirement area?`,
        sources: attachments.filter(a => 
          a.name.toLowerCase().includes('spec') || 
          a.name.toLowerCase().includes('requirement') ||
          a.name.toLowerCase().includes('doc')
        ).map(a => a.name)
      };
    }
    
    // Status/Progress request
    if (lowerInput.includes('status') || lowerInput.includes('progress') || lowerInput.includes('update')) {
      return {
        content: `The project is progressing well with active development and regular updates. Current status:\n\n• Documentation is comprehensive and up-to-date\n• Team members are actively contributing\n• Milestones are being met according to schedule\n• Regular reviews ensure quality and alignment\n\nFor detailed progress metrics, please check the project dashboard and recent updates in the attached progress reports.`,
        sources: []
      };
    }
    
    // Default response
    return {
      content: `I understand you're asking about "${userInput}". Based on the project information:\n\n${projectDescription}\n\nI can help you with:\n• Project summaries and overviews\n• Document analysis and insights\n• Timeline and milestone information\n• Requirements and specifications\n• Team structure and roles\n• Progress updates\n\nWhat specific aspect would you like to know more about?`,
      sources: []
    };
  };


  const quickPrompts = [
    'Summarize this project',
    'What are the project goals?',
    'Show me the documents',
    'What is the timeline?'
  ];

  const handleQuickPrompt = (prompt: string) => {
    setInput(prompt);
  };

  return (
    <Card className="flex flex-col h-[600px] max-w-4xl mx-auto shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-gray-900">Project AI Assistant</h3>
            <p className="text-xs text-gray-600">{projectName}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Quick Prompts */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-purple-600" />
          <span className="text-xs text-gray-600">Quick questions:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((prompt, index) => (
            <Button
              key={index}
              size="sm"
              variant="outline"
              onClick={() => handleQuickPrompt(prompt)}
              className="text-xs bg-white hover:bg-blue-50"
            >
              {prompt}
            </Button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div id="chatbot-messages" className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                    <Bot className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
              )}
              <div className={`flex flex-col gap-2 max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
                {message.sources && message.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {message.sources.map((source, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        <FileText className="w-3 h-3 mr-1" />
                        {source}
                      </Badge>
                    ))}
                  </div>
                )}
                <span className="text-xs text-gray-500">{message.timestamp}</span>
              </div>
              {message.role === 'user' && (
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback className="bg-gray-300 text-gray-700">
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  <Bot className="w-5 h-5" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-gray-100 text-gray-900 rounded-2xl px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2">
          <Input
            placeholder="Ask me anything about this project..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          AI-powered summaries based on project documents and descriptions
        </p>
      </div>
    </Card>
  );
}
