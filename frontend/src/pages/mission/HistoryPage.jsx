import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  History,
  Search,
  MessageSquare,
  Calendar,
  ChevronRight,
  RefreshCw,
  X,
  ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function HistoryPage() {
  const [conversations, setConversations] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedConvo, setSelectedConvo] = useState(null);
  const [convoDetail, setConvoDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchHistory = async (searchTerm = '') => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ limit: '100' });
      if (searchTerm) params.set('search', searchTerm);
      
      const res = await axios.get(
        `${API_URL}/api/mission/history?${params}`,
        { withCredentials: true }
      );
      setConversations(res.data.conversations || []);
      setTotal(res.data.total || 0);
    } catch (error) {
      toast.error('Failed to fetch history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHistory(search);
  };

  const loadConversation = async (id) => {
    setLoadingDetail(true);
    setSelectedConvo(id);
    try {
      const res = await axios.get(
        `${API_URL}/api/mission/history/${id}`,
        { withCredentials: true }
      );
      setConvoDetail(res.data);
    } catch (error) {
      toast.error('Failed to load conversation');
    } finally {
      setLoadingDetail(false);
    }
  };

  // Extract messages from ChatGPT conversation format
  const extractMessages = (convo) => {
    if (!convo?.mapping) return [];
    
    const messages = [];
    Object.values(convo.mapping).forEach(node => {
      const msg = node.message;
      if (msg && msg.content?.parts && msg.author?.role !== 'system') {
        const text = msg.content.parts.join('');
        if (text.trim()) {
          messages.push({
            role: msg.author.role,
            content: text
          });
        }
      }
    });
    return messages.slice(0, 50); // Limit to first 50 messages
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">ChatGPT History</h1>
            <p className="text-white/50 mt-1">Browse and search your imported conversations</p>
          </div>
        </div>

        {selectedConvo !== null ? (
          // Conversation Detail View
          <div className="space-y-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setSelectedConvo(null); setConvoDetail(null); }}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
              data-testid="back-to-list-btn"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to list
            </Button>

            <GlassCard
              title={convoDetail?.title || 'Loading...'}
              icon={MessageSquare}
            >
              {loadingDetail ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {extractMessages(convoDetail).map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl ${
                        msg.role === 'user'
                          ? 'bg-blue-500/10 border border-blue-500/20 ml-8'
                          : 'bg-white/5 border border-white/10 mr-8'
                      }`}
                    >
                      <p className="text-xs text-white/40 mb-2 uppercase">
                        {msg.role === 'user' ? 'You' : 'ChatGPT'}
                      </p>
                      <p className="text-white/80 whitespace-pre-wrap">
                        {msg.content.substring(0, 2000)}
                        {msg.content.length > 2000 && '...'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        ) : (
          // List View
          <>
            {/* Search */}
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                <Input
                  type="text"
                  placeholder="Search conversations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-12 bg-black/20 border-white/10 text-white placeholder:text-white/30 focus:border-blue-500/50"
                  data-testid="search-input"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => { setSearch(''); fetchHistory(); }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white"
                data-testid="search-btn"
              >
                Search
              </Button>
            </form>

            {/* Stats */}
            <div className="flex items-center gap-4 text-sm text-white/40">
              <span>{total} conversations</span>
              {search && <span>• Filtered by "{search}"</span>}
            </div>

            {/* Conversations List */}
            <GlassCard noPadding>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-white/40">
                  <History className="w-12 h-12 mb-4" />
                  <p>No conversations found</p>
                  <p className="text-sm mt-2">Import your ChatGPT export to see history here</p>
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {conversations.map((convo) => (
                    <button
                      key={convo.id}
                      onClick={() => loadConversation(convo.id)}
                      className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors text-left"
                      data-testid={`convo-${convo.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">{convo.title}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-white/40">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {convo.date?.split(' ')[0]}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {convo.message_count} messages
                          </span>
                        </div>
                        {convo.preview && (
                          <p className="text-sm text-white/30 mt-2 truncate">
                            {convo.preview.substring(0, 150)}...
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-white/20 shrink-0 ml-4" />
                    </button>
                  ))}
                </div>
              )}
            </GlassCard>
          </>
        )}
      </div>
    </MissionLayout>
  );
}
