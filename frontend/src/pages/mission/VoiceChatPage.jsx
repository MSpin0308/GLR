import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RefreshCw,
  Bot,
  User,
  Settings,
  Play,
  Square,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VoiceChatPage() {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState('nova');
  const [voices, setVoices] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState('main');
  const [agents, setAgents] = useState([]);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Fetch available voices and agents
    const fetchData = async () => {
      try {
        const [voicesRes, agentsRes] = await Promise.all([
          axios.get(`${API_URL}/api/mission/voice/voices`, { withCredentials: true }),
          axios.get(`${API_URL}/api/mission/voice/agents`, { withCredentials: true })
        ]);
        setVoices(voicesRes.data.voices || []);
        setAgents(agentsRes.data.agents || []);
      } catch (error) {
        console.error('Failed to fetch voices/agents:', error);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      toast.success('Recording started');
    } catch (error) {
      toast.error('Could not access microphone');
      console.error('Recording error:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob) => {
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('language', 'en');

      const res = await axios.post(`${API_URL}/api/mission/voice/stt`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.text) {
        setInputText(res.data.text);
        toast.success('Transcribed!');
      }
    } catch (error) {
      toast.error('Transcription failed');
      console.error('STT error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage = { role: 'user', content: inputText, timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    const messageToSend = inputText;
    setInputText('');
    setIsProcessing(true);

    try {
      // Call the Clawdbot agent API
      const res = await axios.post(
        `${API_URL}/api/mission/voice/chat`,
        { 
          message: messageToSend,
          session_id: sessionId,
          agent: selectedAgent,
          thinking: 'medium'
        },
        { withCredentials: true, timeout: 130000 } // 130s timeout (agent has 120s)
      );

      const response = res.data.response || 'No response received';
      
      // Update session ID if returned
      if (res.data.session_id && !sessionId) {
        setSessionId(res.data.session_id);
      }

      const assistantMessage = { role: 'assistant', content: response, timestamp: new Date() };
      setMessages(prev => [...prev, assistantMessage]);

      // Text-to-speech if enabled
      if (voiceEnabled) {
        await speakText(response);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to send message';
      toast.error(errorMsg);
      console.error('Send error:', error);
      
      // Add error message to chat
      const errorMessage = { 
        role: 'assistant', 
        content: `Error: ${errorMsg}`, 
        timestamp: new Date(),
        isError: true 
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakText = async (text) => {
    if (!voiceEnabled) return;
    
    setIsSpeaking(true);
    try {
      const res = await axios.post(
        `${API_URL}/api/mission/voice/tts`,
        { text: text.substring(0, 4096), voice: selectedVoice, model: 'tts-1', speed: 1.0 },
        { withCredentials: true }
      );

      if (res.data.audio_base64) {
        const audio = new Audio(`data:audio/mp3;base64,${res.data.audio_base64}`);
        audioRef.current = audio;
        audio.onended = () => setIsSpeaking(false);
        audio.play();
      }
    } catch (error) {
      toast.error('Speech synthesis failed');
      console.error('TTS error:', error);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsSpeaking(false);
    }
  };

  return (
    <MissionLayout>
      <div className="flex flex-col h-[calc(100vh-120px)]">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Voice Chat</h1>
            <p className="text-white/50 mt-1">Talk with Wednesday using voice</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className={`border-white/10 ${voiceEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-white/60'}`}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4 mr-2" /> : <VolumeX className="w-4 h-4 mr-2" />}
              Voice {voiceEnabled ? 'On' : 'Off'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="bg-white/5 border-white/10 text-white"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <GlassCard className="mb-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-white/60">Agent:</label>
                <select
                  value={selectedAgent}
                  onChange={(e) => setSelectedAgent(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                  data-testid="agent-select"
                >
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} ({agent.model})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-white/60">Voice:</label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                >
                  {voices.map(voice => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name} - {voice.description}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => speakText('Hello! This is how I sound.')}
                className="bg-white/5 border-white/10 text-white"
              >
                <Play className="w-4 h-4 mr-2" />
                Test Voice
              </Button>
              {sessionId && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <span className="text-xs text-blue-400">Session: {sessionId.substring(0, 8)}...</span>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Messages Area */}
        <GlassCard className="flex-1 overflow-hidden" noPadding>
          <div className="h-full overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/40">
                <Mic className="w-16 h-16 mb-4 opacity-30" />
                <p className="text-lg">Start a conversation with Wednesday</p>
                <p className="text-sm mt-2">Type a message or click the microphone to speak</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      msg.isError ? 'bg-red-500/20' : 'bg-blue-500/20'
                    }`}>
                      <Bot className={`w-5 h-5 ${msg.isError ? 'text-red-400' : 'text-blue-400'}`} />
                    </div>
                  )}
                  <div
                    className={`max-w-[70%] p-4 rounded-2xl ${
                      msg.role === 'user'
                        ? 'bg-blue-500/20 border border-blue-500/30 text-white'
                        : msg.isError
                          ? 'bg-red-500/10 border border-red-500/30 text-red-200'
                          : 'bg-white/5 border border-white/10 text-white/90'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-white/30">
                        {msg.timestamp.toLocaleTimeString()}
                      </p>
                      {msg.role === 'assistant' && voiceEnabled && !msg.isError && (
                        <button
                          onClick={() => speakText(msg.content)}
                          className="p-1 rounded hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-emerald-400" />
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </GlassCard>

        {/* Input Area */}
        <div className="mt-4 flex gap-3">
          {/* Recording Button */}
          <Button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing}
            className={`shrink-0 ${
              isRecording
                ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                : 'bg-white/10 hover:bg-white/20'
            }`}
            size="lg"
            data-testid="voice-record-btn"
          >
            {isRecording ? (
              <Square className="w-5 h-5" />
            ) : isProcessing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </Button>

          {/* Text Input */}
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Type a message or use the microphone..."
            className="flex-1 bg-black/20 border-white/10 text-white placeholder:text-white/30"
            disabled={isProcessing || isRecording}
          />

          {/* Send Button */}
          <Button
            onClick={sendMessage}
            disabled={!inputText.trim() || isProcessing}
            className="bg-blue-600 hover:bg-blue-500 shrink-0"
            size="lg"
            data-testid="voice-send-btn"
          >
            {isProcessing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>

          {/* Stop Speaking Button */}
          {isSpeaking && (
            <Button
              onClick={stopSpeaking}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 shrink-0"
              size="lg"
            >
              <VolumeX className="w-5 h-5" />
            </Button>
          )}
        </div>

        {/* Status Bar */}
        <div className="mt-3 flex items-center gap-4 text-sm text-white/40">
          {isRecording && (
            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 animate-pulse">
              Recording...
            </Badge>
          )}
          {isSpeaking && (
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              Speaking...
            </Badge>
          )}
          <span>Voice: {voices.find(v => v.id === selectedVoice)?.name || selectedVoice}</span>
        </div>
      </div>
    </MissionLayout>
  );
}
