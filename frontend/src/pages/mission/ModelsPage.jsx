import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Cpu,
  Check,
  ArrowRight,
  RefreshCw,
  Layers,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ModelsPage() {
  const [models, setModels] = useState([]);
  const [currentModel, setCurrentModel] = useState('');
  const [fallbacks, setFallbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(null);

  const fetchModels = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/models`, { withCredentials: true });
      setModels(res.data.models || []);
      setCurrentModel(res.data.current || '');
      setFallbacks(res.data.fallbacks || []);
    } catch (error) {
      toast.error('Failed to fetch models');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleSwitchModel = async (modelId) => {
    setSwitching(modelId);
    try {
      await axios.post(
        `${API_URL}/api/mission/models/switch`,
        { model_id: modelId },
        { withCredentials: true }
      );
      toast.success(`Switched to ${modelId}`);
      setCurrentModel(modelId);
      // Wait for gateway restart
      setTimeout(fetchModels, 3000);
    } catch (error) {
      toast.error('Failed to switch model');
    } finally {
      setSwitching(null);
    }
  };

  // Group models by provider
  const modelsByProvider = models.reduce((acc, model) => {
    const provider = model.provider;
    if (!acc[provider]) acc[provider] = [];
    acc[provider].push(model);
    return acc;
  }, {});

  if (loading) {
    return (
      <MissionLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
        </div>
      </MissionLayout>
    );
  }

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Models</h1>
          <p className="text-white/50 mt-1">Manage LLM providers and model selection</p>
        </div>

        {/* Current Model */}
        <GlassCard title="Current Model" icon={Cpu}>
          <div className="flex items-center justify-between p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Cpu className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <p className="font-heading font-semibold text-white text-lg">
                  {models.find(m => m.id === currentModel)?.name || currentModel}
                </p>
                <p className="text-sm text-white/50 font-mono">{currentModel}</p>
              </div>
            </div>
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">Active</Badge>
          </div>
        </GlassCard>

        {/* Fallback Chain */}
        {fallbacks.length > 0 && (
          <GlassCard title="Fallback Chain" subtitle="Auto-switches on errors or rate limits" icon={Layers}>
            <div className="flex items-center gap-2 flex-wrap">
              {fallbacks.map((fb, idx) => (
                <React.Fragment key={fb}>
                  <div className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white/70 font-mono">
                    {fb.split('/').pop()}
                  </div>
                  {idx < fallbacks.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-white/30" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </GlassCard>
        )}

        {/* Models by Provider */}
        {Object.entries(modelsByProvider).map(([provider, providerModels]) => (
          <GlassCard 
            key={provider} 
            title={provider.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            subtitle={`${providerModels.length} models`}
            icon={Zap}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {providerModels.map((model) => {
                const isActive = model.id === currentModel;
                const isSwitching = switching === model.id;
                
                return (
                  <div
                    key={model.id}
                    className={`p-5 rounded-xl border transition-all ${
                      isActive
                        ? 'bg-blue-500/10 border-blue-500/30'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                    }`}
                    data-testid={`model-card-${model.id}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-white">{model.name}</h3>
                        <p className="text-xs text-white/40 font-mono mt-1">{model.id}</p>
                      </div>
                      {isActive && (
                        <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-blue-400" />
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-white/40">Input Cost</p>
                        <p className="text-white font-mono">${model.cost_input?.toFixed(2) || '0.00'}/1M</p>
                      </div>
                      <div>
                        <p className="text-white/40">Output Cost</p>
                        <p className="text-white font-mono">${model.cost_output?.toFixed(2) || '0.00'}/1M</p>
                      </div>
                      <div>
                        <p className="text-white/40">Context</p>
                        <p className="text-white font-mono">{(model.context_window / 1000).toFixed(0)}K</p>
                      </div>
                      <div>
                        <p className="text-white/40">Max Output</p>
                        <p className="text-white font-mono">{(model.max_tokens / 1000).toFixed(0)}K</p>
                      </div>
                    </div>
                    
                    {!isActive && (
                      <Button
                        className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10"
                        onClick={() => handleSwitchModel(model.id)}
                        disabled={isSwitching}
                        data-testid={`switch-to-${model.id}`}
                      >
                        {isSwitching ? (
                          <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Switching...</>
                        ) : (
                          'Switch to this model'
                        )}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        ))}
      </div>
    </MissionLayout>
  );
}
