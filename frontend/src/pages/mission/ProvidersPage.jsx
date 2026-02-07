import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Key,
  RefreshCw,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Check,
  AlertTriangle,
  ExternalLink,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Provider templates with setup info
const PROVIDER_TEMPLATES = {
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    api: 'openai-completions',
    docsUrl: 'https://openrouter.ai/keys',
    description: 'Access 100+ models with one API key',
    models: [
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', cost: { input: 0.003, output: 0.015 } },
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat', cost: { input: 0.00014, output: 0.00028 } },
      { id: 'google/gemini-flash-1.5', name: 'Gemini Flash 1.5', cost: { input: 0, output: 0 } },
      { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', cost: { input: 0.00015, output: 0.0006 } },
      { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', cost: { input: 0.00035, output: 0.0004 } },
      { id: 'mistralai/mistral-large', name: 'Mistral Large', cost: { input: 0.002, output: 0.006 } }
    ]
  },
  anthropic: {
    name: 'Anthropic (Direct)',
    baseUrl: 'https://api.anthropic.com',
    api: 'anthropic',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    description: 'Direct API access to Claude models',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', cost: { input: 0.003, output: 0.015 } },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', cost: { input: 0.015, output: 0.075 } },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', cost: { input: 0.00025, output: 0.00125 } }
    ]
  },
  openai: {
    name: 'OpenAI (Direct)',
    baseUrl: 'https://api.openai.com/v1',
    api: 'openai-completions',
    docsUrl: 'https://platform.openai.com/api-keys',
    description: 'Direct API access to GPT models',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o', cost: { input: 0.005, output: 0.015 } },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', cost: { input: 0.00015, output: 0.0006 } },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', cost: { input: 0.01, output: 0.03 } }
    ]
  },
  google: {
    name: 'Google AI (Direct)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    api: 'google-ai',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    description: 'Direct API access to Gemini models',
    models: [
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', cost: { input: 0.00125, output: 0.005 } },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', cost: { input: 0.000075, output: 0.0003 } }
    ]
  }
};

export default function ProvidersPage() {
  const [providers, setProviders] = useState({});
  const [loading, setLoading] = useState(true);
  const [showKey, setShowKey] = useState({});
  const [editingProvider, setEditingProvider] = useState(null);
  const [newApiKey, setNewApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchProviders = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/providers`, { withCredentials: true });
      setProviders(res.data.providers || {});
    } catch (error) {
      toast.error('Failed to fetch providers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleSaveApiKey = async (providerId) => {
    if (!newApiKey.trim()) {
      toast.error('Please enter an API key');
      return;
    }

    setSaving(true);
    try {
      await axios.post(
        `${API_URL}/api/mission/providers/${providerId}/key`,
        { api_key: newApiKey },
        { withCredentials: true }
      );
      toast.success(`API key saved for ${providerId}`);
      setEditingProvider(null);
      setNewApiKey('');
      fetchProviders();
    } catch (error) {
      toast.error('Failed to save API key');
    } finally {
      setSaving(false);
    }
  };

  const handleAddProvider = async (templateId) => {
    const template = PROVIDER_TEMPLATES[templateId];
    if (!template) return;

    setSaving(true);
    try {
      await axios.post(
        `${API_URL}/api/mission/providers/add`,
        {
          provider_id: templateId,
          base_url: template.baseUrl,
          api: template.api,
          models: template.models
        },
        { withCredentials: true }
      );
      toast.success(`Added ${template.name} provider`);
      setEditingProvider(templateId);
      fetchProviders();
    } catch (error) {
      toast.error('Failed to add provider');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveProvider = async (providerId) => {
    if (!window.confirm(`Remove ${providerId} provider? This will delete the API key.`)) return;

    try {
      await axios.delete(
        `${API_URL}/api/mission/providers/${providerId}`,
        { withCredentials: true }
      );
      toast.success(`Removed ${providerId}`);
      fetchProviders();
    } catch (error) {
      toast.error('Failed to remove provider');
    }
  };

  const availableTemplates = Object.entries(PROVIDER_TEMPLATES).filter(
    ([id]) => !providers[id]
  );

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">API Providers</h1>
            <p className="text-white/50 mt-1">Manage your LLM API keys and providers</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchProviders}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-providers-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <Key className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-blue-200">
              Add API providers to access different LLM models. Your keys are stored locally in clawdbot.json.
            </p>
            <p className="text-xs text-blue-200/60 mt-1">
              Emergent models (emergent-claude, emergent-gpt) use your Universal Key - no separate API key needed.
            </p>
          </div>
        </div>

        {/* Configured Providers */}
        <GlassCard title="Configured Providers" icon={Key}>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : Object.keys(providers).length === 0 ? (
            <div className="text-center py-8 text-white/40">
              <Key className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No custom providers configured</p>
              <p className="text-sm mt-1">Add a provider below to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(providers).map(([id, provider]) => {
                const template = PROVIDER_TEMPLATES[id];
                const hasKey = provider.hasApiKey;
                const isEditing = editingProvider === id;
                
                return (
                  <div
                    key={id}
                    className={`p-5 rounded-xl border transition-all ${
                      hasKey
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-amber-500/10 border-amber-500/30'
                    }`}
                    data-testid={`provider-${id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          hasKey ? 'bg-emerald-500/20' : 'bg-amber-500/20'
                        }`}>
                          <Key className={`w-6 h-6 ${hasKey ? 'text-emerald-400' : 'text-amber-400'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-white text-lg">
                              {template?.name || id}
                            </h3>
                            <Badge className={hasKey 
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                            }>
                              {hasKey ? 'Active' : 'No Key'}
                            </Badge>
                          </div>
                          <p className="text-sm text-white/40 font-mono mt-1">{provider.baseUrl}</p>
                          <p className="text-sm text-white/50 mt-2">
                            {provider.models?.length || 0} models configured
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {template?.docsUrl && (
                          <a
                            href={template.docsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveProvider(id)}
                          className="bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* API Key Input */}
                    {isEditing ? (
                      <div className="mt-4 pt-4 border-t border-white/10">
                        <div className="flex gap-3">
                          <Input
                            type={showKey[id] ? 'text' : 'password'}
                            placeholder="Enter API key..."
                            value={newApiKey}
                            onChange={(e) => setNewApiKey(e.target.value)}
                            className="flex-1 bg-black/20 border-white/10 text-white"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setShowKey({ ...showKey, [id]: !showKey[id] })}
                            className="bg-white/5 border-white/10"
                          >
                            {showKey[id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </Button>
                          <Button
                            onClick={() => handleSaveApiKey(id)}
                            disabled={saving}
                            className="bg-emerald-600 hover:bg-emerald-500"
                          >
                            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Save
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => { setEditingProvider(null); setNewApiKey(''); }}
                            className="bg-white/5 border-white/10"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 pt-4 border-t border-white/10">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingProvider(id)}
                          className="bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                        >
                          <Key className="w-4 h-4 mr-2" />
                          {hasKey ? 'Update API Key' : 'Add API Key'}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Add New Provider */}
        {availableTemplates.length > 0 && (
          <GlassCard title="Add Provider" subtitle="Click to add a new API provider" icon={Plus}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableTemplates.map(([id, template]) => (
                <button
                  key={id}
                  onClick={() => handleAddProvider(id)}
                  disabled={saving}
                  className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/30 hover:bg-blue-500/10 transition-all text-left group"
                  data-testid={`add-provider-${id}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">
                        {template.name}
                      </h3>
                      <p className="text-sm text-white/40 mt-1">{template.description}</p>
                      <p className="text-xs text-white/30 mt-2">
                        {template.models.length} models available
                      </p>
                    </div>
                    <Plus className="w-5 h-5 text-white/30 group-hover:text-blue-400 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </GlassCard>
        )}

        {/* Help Text */}
        <div className="text-sm text-white/40 p-4 rounded-xl bg-white/5 border border-white/10">
          <p className="font-medium text-white/60 mb-2">How API Keys Work</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>API keys are stored securely in your local clawdbot.json config</li>
            <li>After adding a key, restart the gateway to apply changes</li>
            <li>Use the Models page to switch between providers</li>
            <li>OpenRouter gives you access to 100+ models with one key</li>
          </ul>
        </div>
      </div>
    </MissionLayout>
  );
}
