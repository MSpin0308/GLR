import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { X, Send, Minimize2, Bot, User, ChevronDown } from "lucide-react";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  agent?: string;
}

interface AgentOption {
  id: string;
  name: string;
  role: string;
}

interface WednesdayChatProps {
  agentId?: string;
  agentName?: string;
  pageContext?: {
    case_id?: string;
    page_name?: string;
    user_role?: string;
    case_summary?: string;
  };
  position?: "bottom-right" | "bottom-left";
  showOnPaths?: string[];
  hideOnPaths?: string[];
}

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

const QUICK_AGENTS: AgentOption[] = [
  { id: "main", name: "Wednesday", role: "Managing Partner" },
  { id: "success", name: "Support", role: "Customer Success" },
  { id: "research", name: "Research", role: "Investigation" },
  { id: "enforcementplanner", name: "Enforcement", role: "Strategy" },
  { id: "courtops", name: "CourtOps", role: "Court Forms" },
  { id: "collectionsops", name: "Collections", role: "Ledger Intel" },
  { id: "friday", name: "Friday", role: "Finance" },
];

export default function WednesdayChat({
  agentId = "main",
  agentName = "Wednesday",
  pageContext,
  position = "bottom-right",
  hideOnPaths = ["/auth", "/reset-password"]
}: WednesdayChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentAgent, setCurrentAgent] = useState(agentId);
  const [currentAgentName, setCurrentAgentName] = useState(agentName);
  const [showAgentPicker, setShowAgentPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const switchAgent = (agent: AgentOption) => {
    setCurrentAgent(agent.id);
    setCurrentAgentName(agent.name);
    setSessionId(null); // New session for new agent
    setShowAgentPicker(false);
    setMessages(prev => [...prev, {
      role: "assistant",
      content: `Switched to **${agent.name}** (${agent.role}). How can I help?`,
      timestamp: new Date(),
      agent: agent.id
    }]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Hide on certain paths
  const currentPath = window.location.pathname;
  if (hideOnPaths.some(p => currentPath.startsWith(p))) return null;

  const handleSend = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: inputMessage, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    const text = inputMessage;
    setInputMessage("");
    setIsLoading(true);

    try {
      const res = await fetch(`${BRIDGE_URL}/api/bridge/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          message: text,
          agent: currentAgent,
          session_id: sessionId,
          context: pageContext
        })
      });

      const data = await res.json();

      if (data.success) {
        if (data.session_id && !sessionId) setSessionId(data.session_id);
        setMessages(prev => [...prev, {
          role: "assistant",
          content: data.response,
          timestamp: new Date()
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: "assistant",
          content: "I'm having trouble connecting right now. Please try again.",
          timestamp: new Date()
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Connection error. Please try again in a moment.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className={`fixed ${position === "bottom-right" ? "bottom-6 right-6" : "bottom-6 left-6"} z-50 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30`}
        data-testid="wednesday-chat-toggle"
      >
        <Bot className="h-6 w-6" />
      </Button>
    );
  }

  if (isMinimized) {
    return (
      <div
        className={`fixed ${position === "bottom-right" ? "bottom-6 right-6" : "bottom-6 left-6"} z-50 cursor-pointer`}
        onClick={() => setIsMinimized(false)}
      >
        <div className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg">
          <Bot className="h-4 w-4" />
          <span className="text-sm font-medium">{agentName}</span>
          {messages.length > 0 && (
            <span className="bg-white/20 text-xs px-1.5 py-0.5 rounded-full">{messages.length}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <Card className={`fixed ${position === "bottom-right" ? "bottom-6 right-6" : "bottom-6 left-6"} z-50 w-96 h-[500px] flex flex-col shadow-2xl border-gray-700 bg-gray-900`} data-testid="wednesday-chat-panel">
      <CardHeader className="p-3 border-b border-gray-700 flex flex-row items-center justify-between shrink-0">
        <div className="flex items-center gap-2 relative">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <button onClick={() => setShowAgentPicker(!showAgentPicker)} className="text-left hover:bg-gray-800 rounded px-1 -mx-1">
            <CardTitle className="text-sm text-white flex items-center gap-1">
              {currentAgentName}
              <ChevronDown className="h-3 w-3 text-gray-400" />
            </CardTitle>
            <p className="text-[10px] text-gray-400">
              {QUICK_AGENTS.find(a => a.id === currentAgent)?.role || "GLRS Agent"}
            </p>
          </button>
          {showAgentPicker && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 py-1">
              {QUICK_AGENTS.map(a => (
                <button
                  key={a.id}
                  onClick={() => switchAgent(a)}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-700 flex justify-between items-center ${
                    currentAgent === a.id ? "text-blue-400" : "text-gray-300"
                  }`}
                >
                  <span>{a.name}</span>
                  <span className="text-[10px] text-gray-500">{a.role}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setIsMinimized(true)} className="h-7 w-7 p-0 text-gray-400 hover:text-white">
            <Minimize2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)} className="h-7 w-7 p-0 text-gray-400 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Bot className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Ask {currentAgentName} anything about your cases, enforcement, or operations.</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-6 h-6 rounded bg-blue-600/20 flex items-center justify-center shrink-0 mt-1">
                <Bot className="h-3 w-3 text-blue-400" />
              </div>
            )}
            <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
              msg.role === "user"
                ? "bg-blue-600 text-white"
                : "bg-gray-800 text-gray-200 border border-gray-700"
            }`}>
              {msg.content.split('\n').map((line, i) => {
                if (line.startsWith('**') && line.endsWith('**'))
                  return <p key={i} className="font-semibold">{line.slice(2, -2)}</p>;
                if (line.startsWith('- '))
                  return <p key={i} className="pl-2">· {line.slice(2)}</p>;
                if (line.trim() === '') return <br key={i} />;
                return <p key={i}>{line}</p>;
              })}
            </div>
            {msg.role === "user" && (
              <div className="w-6 h-6 rounded bg-emerald-600/20 flex items-center justify-center shrink-0 mt-1">
                <User className="h-3 w-3 text-emerald-400" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded bg-blue-600/20 flex items-center justify-center shrink-0">
              <Bot className="h-3 w-3 text-blue-400 animate-pulse" />
            </div>
            <div className="bg-gray-800 border border-gray-700 px-3 py-2 rounded-lg">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </CardContent>

      <div className="p-3 border-t border-gray-700 shrink-0">
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={`Ask ${currentAgentName}...`}
            className="bg-gray-800 border-gray-700 text-white text-sm"
            disabled={isLoading}
            data-testid="wednesday-chat-input"
          />
          <Button type="submit" disabled={isLoading || !inputMessage.trim()} className="bg-blue-600 hover:bg-blue-500 shrink-0" size="sm">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
}
