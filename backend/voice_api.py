"""Voice chat API for Mission Control - TTS and STT integration"""

import os
import io
import base64
import subprocess
import json
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

voice_router = APIRouter(prefix="/api/mission/voice")
logger = logging.getLogger(__name__)

# Clawdbot paths
CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"

# Lazy imports for emergentintegrations
_tts = None
_stt = None

def get_tts():
    global _tts
    if _tts is None:
        try:
            from emergentintegrations.llm.openai import OpenAITextToSpeech
            api_key = os.getenv("EMERGENT_LLM_KEY") or os.getenv("EMERGENT_API_KEY")
            if not api_key:
                raise ValueError("EMERGENT_LLM_KEY or EMERGENT_API_KEY not configured")
            _tts = OpenAITextToSpeech(api_key=api_key)
        except ImportError:
            raise HTTPException(status_code=500, detail="TTS library not installed")
    return _tts

def get_stt():
    global _stt
    if _stt is None:
        try:
            from emergentintegrations.llm.openai import OpenAISpeechToText
            api_key = os.getenv("EMERGENT_LLM_KEY") or os.getenv("EMERGENT_API_KEY")
            if not api_key:
                raise ValueError("EMERGENT_LLM_KEY or EMERGENT_API_KEY not configured")
            _stt = OpenAISpeechToText(api_key=api_key)
        except ImportError:
            raise HTTPException(status_code=500, detail="STT library not installed")
    return _stt


class TTSRequest(BaseModel):
    text: str
    voice: str = "nova"  # alloy, ash, coral, echo, fable, nova, onyx, sage, shimmer
    model: str = "tts-1"  # tts-1 or tts-1-hd
    speed: float = 1.0


class TTSResponse(BaseModel):
    audio_base64: str
    format: str = "mp3"
    voice: str
    text_length: int


@voice_router.post("/tts", response_model=TTSResponse)
async def text_to_speech(request: TTSRequest):
    """Convert text to speech using OpenAI TTS"""
    if not request.text or len(request.text) > 4096:
        raise HTTPException(status_code=400, detail="Text must be 1-4096 characters")
    
    valid_voices = ["alloy", "ash", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer"]
    if request.voice not in valid_voices:
        raise HTTPException(status_code=400, detail=f"Voice must be one of: {valid_voices}")
    
    try:
        tts = get_tts()
        audio_base64 = await tts.generate_speech_base64(
            text=request.text,
            model=request.model,
            voice=request.voice,
            speed=request.speed
        )
        
        return TTSResponse(
            audio_base64=audio_base64,
            format="mp3",
            voice=request.voice,
            text_length=len(request.text)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {str(e)}")


@voice_router.post("/tts/stream")
async def text_to_speech_stream(request: TTSRequest):
    """Convert text to speech and return audio bytes directly"""
    if not request.text or len(request.text) > 4096:
        raise HTTPException(status_code=400, detail="Text must be 1-4096 characters")
    
    try:
        tts = get_tts()
        audio_bytes = await tts.generate_speech(
            text=request.text,
            model=request.model,
            voice=request.voice,
            speed=request.speed,
            response_format="mp3"
        )
        
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"Content-Disposition": "inline; filename=speech.mp3"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {str(e)}")


@voice_router.post("/stt")
async def speech_to_text(
    audio: UploadFile = File(...),
    language: Optional[str] = Form(None),
    prompt: Optional[str] = Form(None)
):
    """Convert speech to text using OpenAI Whisper"""
    # Validate file type
    valid_types = ["audio/mpeg", "audio/mp3", "audio/mp4", "audio/wav", 
                   "audio/webm", "audio/m4a", "audio/x-m4a"]
    
    # Read file content
    content = await audio.read()
    
    # Check file size (25MB limit)
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Audio file must be under 25MB")
    
    try:
        stt = get_stt()
        
        # Create a file-like object
        audio_file = io.BytesIO(content)
        audio_file.name = audio.filename or "audio.webm"
        
        response = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            response_format="json",
            language=language,
            prompt=prompt,
            temperature=0.0
        )
        
        return {
            "text": response.text,
            "language": language,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"STT transcription failed: {str(e)}")


@voice_router.get("/voices")
async def get_available_voices():
    """Get list of available TTS voices"""
    return {
        "voices": [
            {"id": "alloy", "name": "Alloy", "description": "Neutral, balanced"},
            {"id": "ash", "name": "Ash", "description": "Clear, articulate"},
            {"id": "coral", "name": "Coral", "description": "Warm, friendly"},
            {"id": "echo", "name": "Echo", "description": "Smooth, calm"},
            {"id": "fable", "name": "Fable", "description": "Expressive, storytelling"},
            {"id": "nova", "name": "Nova", "description": "Energetic, upbeat"},
            {"id": "onyx", "name": "Onyx", "description": "Deep, authoritative"},
            {"id": "sage", "name": "Sage", "description": "Wise, measured"},
            {"id": "shimmer", "name": "Shimmer", "description": "Bright, cheerful"}
        ],
        "default": "nova",
        "models": [
            {"id": "tts-1", "name": "TTS Standard", "description": "Fast, cheaper"},
            {"id": "tts-1-hd", "name": "TTS HD", "description": "High quality"}
        ]
    }
