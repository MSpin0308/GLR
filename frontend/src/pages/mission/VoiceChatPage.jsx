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
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const messagesEndRef = useRef(null);
  const recordingTimerRef = useRef(null);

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

  const getSupportedMimeType = () => {
    // Check which audio formats the browser supports
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/mp4',
      'audio/mpeg',
      ''  // Empty string = browser default
    ];
    
    for (const type of types) {
      try {
        if (type === '' || MediaRecorder.isTypeSupported(type)) {
          console.log('Selected mimeType:', type || 'browser default');
          return type;
        }
      } catch (e) {
        console.log('mimeType not supported:', type);
      }
    }
    return ''; // Use browser default
  };

  const startRecording = async () => {
    // Check if MediaRecorder is available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Your browser does not support audio recording. Please use Chrome, Firefox, or Edge.');
      return;
    }

    if (!window.MediaRecorder) {
      toast.error('MediaRecorder not supported in this browser.');
      return;
    }

    try {
      console.log('Requesting microphone access...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      console.log('Microphone access granted');
      
      const mimeType = getSupportedMimeType();
      const options = mimeType ? { mimeType } : {};
      
      console.log('Creating MediaRecorder with options:', options);
      
      try {
        mediaRecorderRef.current = new MediaRecorder(stream, options);
      } catch (e) {
        console.log('Failed with options, trying without:', e);
        mediaRecorderRef.current = new MediaRecorder(stream);
      }
      
      audioChunksRef.current = [];
      
      console.log('MediaRecorder created, mimeType:', mediaRecorderRef.current.mimeType);

      mediaRecorderRef.current.ondataavailable = (event) => {
        console.log('ondataavailable fired, data size:', event.data?.size || 0);
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        console.log('onstop fired, total chunks:', audioChunksRef.current.length);
        
        if (audioChunksRef.current.length === 0) {
          toast.error('No audio data captured. Please try again.');
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        
        const actualMimeType = mediaRecorderRef.current.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: actualMimeType });
        console.log('Created audio blob:', audioBlob.size, 'bytes, type:', audioBlob.type);
        
        if (audioBlob.size > 0) {
          await transcribeAudio(audioBlob, actualMimeType);
        } else {
          toast.error('Recording was empty. Please speak louder or check microphone.');
        }
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        toast.error('Recording error occurred');
        stream.getTracks().forEach(track => track.stop());
      };

      // Start recording - request data every 500ms for more responsive chunks
      mediaRecorderRef.current.start(500);
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(t => t + 1);
      }, 1000);
      
      toast.success('🎤 Recording started - speak now!');
      console.log('Recording started successfully');
      
    } catch (error) {
      console.error('startRecording error:', error);
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error('Microphone access denied. Please click the lock icon in your browser address bar and allow microphone access.');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        toast.error('No microphone found. Please connect a microphone and try again.');
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        toast.error('Microphone is in use by another application. Please close other apps using the mic.');
      } else if (error.name === 'OverconstrainedError') {
        toast.error('Microphone constraints not satisfied. Trying with default settings...');
        // Retry with simpler constraints
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaRecorderRef.current = new MediaRecorder(stream);
          audioChunksRef.current = [];
          mediaRecorderRef.current.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
          };
          mediaRecorderRef.current.onstop = async () => {
            const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            if (blob.size > 0) await transcribeAudio(blob, 'audio/webm');
            stream.getTracks().forEach(t => t.stop());
          };
          mediaRecorderRef.current.start(500);
          setIsRecording(true);
          setRecordingTime(0);
          recordingTimerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1000);
          toast.success('🎤 Recording started with default settings');
        } catch (retryError) {
          toast.error('Failed to start recording: ' + retryError.message);
        }
      } else {
        toast.error('Could not start recording: ' + (error.message || 'Unknown error'));
      }
    }
  };

  const stopRecording = () => {
    console.log('stopRecording called, isRecording:', isRecording, 'mediaRecorder:', !!mediaRecorderRef.current);
    
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      console.log('Stopping MediaRecorder, state:', mediaRecorderRef.current.state);
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.error('Error stopping MediaRecorder:', e);
      }
    }
    
    setIsRecording(false);
    setRecordingTime(0);
    toast.info('Processing your speech...');
  };

  const transcribeAudio = async (audioBlob, mimeType) => {
    setIsProcessing(true);
    console.log('transcribeAudio called, blob size:', audioBlob.size, 'mimeType:', mimeType);
    
    try {
      // Determine file extension from mime type
      let ext = 'webm';
      if (mimeType.includes('ogg')) ext = 'ogg';
      else if (mimeType.includes('mp4')) ext = 'mp4';
      else if (mimeType.includes('mpeg') || mimeType.includes('mp3')) ext = 'mp3';
      else if (mimeType.includes('wav')) ext = 'wav';
      
      const formData = new FormData();
      formData.append('audio', audioBlob, `recording.${ext}`);
      formData.append('language', 'en');

      console.log('Sending to STT API, file:', `recording.${ext}`, 'size:', audioBlob.size);
      
      const res = await axios.post(`${API_URL}/api/mission/voice/stt`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000 // 60 second timeout
      });

      console.log('STT response:', res.data);
      
      if (res.data.text && res.data.text.trim()) {
        setInputText(res.data.text);
        toast.success('✓ Transcribed: "' + res.data.text.substring(0, 40) + (res.data.text.length > 40 ? '..."' : '"'));
      } else {
        toast.warning('No speech detected. Please speak clearly and try again.');
      }
    } catch (error) {
      console.error('STT error:', error);
      const errMsg = error.response?.data?.detail || error.message || 'Transcription failed';
      toast.error('Transcription error: ' + errMsg);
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
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    toast.info('Testing microphone access...');
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    toast.success('✓ Microphone access granted! You can use voice recording.');
                    stream.getTracks().forEach(t => t.stop());
                  } catch (e) {
                    console.error('Mic test failed:', e);
                    toast.error('✗ Microphone access failed: ' + e.message);
                  }
                }}
                className="bg-white/5 border-white/10 text-white"
                data-testid="test-mic-btn"
              >
                <Mic className="w-4 h-4 mr-2" />
                Test Mic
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
                  <div className="text-sm leading-relaxed max-w-full overflow-x-auto overflow-y-hidden">
                    {msg.content.split('\n').map((line, i) => {
                      // Handle code blocks
                      if (line.startsWith('```')) return <div key={i} className="text-[10px] text-white/20 font-mono">{line}</div>;
                      if (line.startsWith('# ')) return <div key={i} className="text-base font-semibold text-white mt-2 mb-1">{line.slice(2)}</div>;
                      if (line.startsWith('## ')) return <div key={i} className="text-sm font-semibold text-white mt-2 mb-1">{line.slice(3)}</div>;
                      if (line.startsWith('### ')) return <div key={i} className="text-xs font-semibold text-white/80 mt-1">{line.slice(4)}</div>;
                      if (line.startsWith('- ') || line.startsWith('* ')) return <div key={i} className="pl-3 text-white/80 before:content-['·'] before:mr-2 before:text-white/30">{line.slice(2)}</div>;
                      if (line.startsWith('|')) return <div key={i} className="text-[11px] font-mono text-white/60 overflow-x-auto">{line}</div>;
                      if (line.trim() === '---') return <hr key={i} className="border-white/10 my-2" />;
                      if (line.trim() === '') return <div key={i} className="h-2" />;
                      // Bold text
                      const parts = line.split(/(\*\*[^*]+\*\*)/g);
                      return (
                        <div key={i} className="text-white/80 break-words">
                          {parts.map((part, j) =>
                            part.startsWith('**') && part.endsWith('**')
                              ? <strong key={j} className="text-white font-medium">{part.slice(2, -2)}</strong>
                              : <span key={j}>{part}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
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
        <div className="mt-4 flex gap-3 items-center">
          {/* Recording Button */}
          <div className="relative">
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
            {isRecording && (
              <span className="absolute -top-2 -right-2 px-2 py-0.5 text-xs font-mono bg-red-500 text-white rounded-full">
                {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
              </span>
            )}
          </div>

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
