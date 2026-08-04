import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  FileText,
  Upload,
  Search,
  Trash2,
  RefreshCw,
  FolderOpen,
  Tag,
  Clock,
  FileCode,
  File,
  Eye,
  X,
  Plus,
  Filter,
  Download,
  HardDrive
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const FILE_ICONS = {
  '.pdf': FileText,
  '.txt': FileText,
  '.md': FileText,
  '.json': FileCode,
  '.csv': FileText,
  '.html': FileCode,
  '.xml': FileCode,
  '.py': FileCode,
  '.js': FileCode,
  '.ts': FileCode
};

export default function DocuDigestPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [docContent, setDocContent] = useState(null);
  
  // Upload form
  const [uploadCategory, setUploadCategory] = useState('general');
  const [uploadTags, setUploadTags] = useState('');
  const fileInputRef = useRef(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category', selectedCategory);
      if (searchQuery) params.append('search', searchQuery);
      
      const res = await axios.get(`${API_URL}/api/mission/docs?${params}`, { withCredentials: true });
      setDocuments(res.data.documents || []);
      setCategories(res.data.categories || []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/docs/stats/summary`, { withCredentials: true });
      setStats(res.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchStats();
  }, [fetchDocuments]);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', uploadCategory);
      formData.append('tags', uploadTags);
      
      const res = await axios.post(`${API_URL}/api/mission/docs/upload`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success(`Document uploaded: ${file.name}`);
      setShowUpload(false);
      setUploadCategory('general');
      setUploadTags('');
      fetchDocuments();
      fetchStats();
    } catch (error) {
      const msg = error.response?.data?.detail || 'Upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteDocument = async (docId, docName) => {
    if (!confirm(`Delete "${docName}"?`)) return;
    
    try {
      await axios.delete(`${API_URL}/api/mission/docs/${docId}`, { withCredentials: true });
      toast.success('Document deleted');
      fetchDocuments();
      fetchStats();
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const viewDocument = async (doc) => {
    setViewingDoc(doc);
    setDocContent(null);
    
    try {
      const res = await axios.get(`${API_URL}/api/mission/docs/${doc.id}/content?preview=true`, { withCredentials: true });
      setDocContent(res.data);
    } catch (error) {
      toast.error('Failed to load document content');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return '';
    }
  };

  const getFileIcon = (filename) => {
    const ext = '.' + filename.split('.').pop()?.toLowerCase();
    return FILE_ICONS[ext] || File;
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">DocuDigest</h1>
            <p className="text-white/50 mt-1">Upload and manage documents for Wednesday's knowledge base</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchDocuments(); fetchStats(); }}
              className="bg-white/5 border-white/10 text-white"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowUpload(true)}
              className="bg-blue-600 hover:bg-blue-500"
              data-testid="upload-doc-btn"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        {stats && (
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-white/50">Documents</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{stats.total_documents}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-white/50">Storage Used</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{stats.total_size_mb} MB</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <FolderOpen className="w-4 h-4 text-amber-400" />
                <span className="text-sm text-white/50">Categories</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{Object.keys(stats.by_category || {}).length}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <FileCode className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-white/50">Total Words</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{stats.total_words?.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Upload Modal */}
        {showUpload && (
          <GlassCard title="Upload Document" icon={Upload}>
            <div className="space-y-4">
              <div
                className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center hover:border-blue-500/50 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-12 h-12 mx-auto mb-4 text-white/30" />
                <p className="text-white/70 mb-2">Click to select a file or drag and drop</p>
                <p className="text-sm text-white/40">
                  Supported: PDF, TXT, MD, JSON, CSV, HTML, XML, PY, JS, TS (max 50MB)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.txt,.md,.json,.csv,.html,.xml,.py,.js,.ts"
                  onChange={handleFileSelect}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/50 block mb-1">Category</label>
                  <Input
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    placeholder="e.g., reference, notes, code"
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 block mb-1">Tags (comma-separated)</label>
                  <Input
                    value={uploadTags}
                    onChange={(e) => setUploadTags(e.target.value)}
                    placeholder="e.g., api, python, docs"
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="bg-emerald-600 hover:bg-emerald-500"
                >
                  {uploading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                  {uploading ? 'Uploading...' : 'Select File'}
                </Button>
                <Button variant="outline" onClick={() => setShowUpload(false)} className="bg-white/5 border-white/10">
                  Cancel
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Search and Filter */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              className="pl-10 bg-black/20 border-white/10 text-white"
              onKeyDown={(e) => e.key === 'Enter' && fetchDocuments()}
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <Button
            variant="outline"
            onClick={fetchDocuments}
            className="bg-white/5 border-white/10 text-white"
          >
            <Filter className="w-4 h-4 mr-2" />
            Apply
          </Button>
        </div>

        {/* Document List */}
        <GlassCard title="Documents" icon={FileText} noPadding>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-white/40">
              <FileText className="w-12 h-12 mb-4 opacity-50" />
              <p>No documents yet</p>
              <p className="text-sm mt-1">Upload documents to build Wednesday's knowledge base</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {documents.map(doc => {
                const Icon = getFileIcon(doc.original_name);
                return (
                  <div
                    key={doc.id}
                    className="p-4 hover:bg-white/5 transition-colors flex items-center gap-4"
                    data-testid={`doc-${doc.id}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-blue-400" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-white truncate">{doc.original_name}</h4>
                      <div className="flex items-center gap-3 mt-1 text-sm text-white/50">
                        <span>{formatSize(doc.size)}</span>
                        <span>•</span>
                        <span>{doc.word_count?.toLocaleString()} words</span>
                        <span>•</span>
                        <span>{formatDate(doc.upload_date)}</span>
                      </div>
                      {doc.summary && (
                        <p className="text-sm text-white/40 mt-1 line-clamp-1">{doc.summary}</p>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge className="bg-white/10 text-white/60 border-white/10">
                        {doc.category}
                      </Badge>
                      {doc.tags?.slice(0, 2).map(tag => (
                        <Badge key={tag} className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => viewDocument(doc)}
                        className="text-white/50 hover:text-white"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteDocument(doc.id, doc.original_name)}
                        className="text-white/50 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Document Viewer Modal */}
        {viewingDoc && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="w-full max-w-4xl max-h-[80vh] flex flex-col bg-[#0a0a0f] rounded-2xl border border-white/10 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <h3 className="font-medium text-white">{viewingDoc.original_name}</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setViewingDoc(null); setDocContent(null); }}
                  className="text-white/50 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-auto p-4">
                {docContent ? (
                  <pre className="text-sm text-white/80 whitespace-pre-wrap font-mono">
                    {docContent.content}
                  </pre>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-white/10 flex items-center justify-between">
                <div className="text-sm text-white/50">
                  {docContent && `${docContent.word_count?.toLocaleString()} words • ${formatSize(docContent.size)}`}
                </div>
                <Button
                  variant="outline"
                  onClick={() => { setViewingDoc(null); setDocContent(null); }}
                  className="bg-white/5 border-white/10"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-400">Knowledge Base</h4>
              <p className="text-sm text-blue-200/70 mt-1">
                Documents uploaded here are available for Wednesday to reference during conversations. 
                Use categories and tags to organize your knowledge base effectively.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MissionLayout>
  );
}
