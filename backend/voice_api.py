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
    valid_types = ["audio/wav", "audio/mpeg", "audio/mp3", "audio/mp4", "audio/ogg", 
                   "audio/webm", "audio/m4a", "audio/x-m4a"]
    if audio.content_type and audio.content_type not in valid_types:
        logger.warning(f"Invalid audio type: {audio.content_type}")
    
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


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    agent: str = "main"
    thinking: str = "medium"


class ChatResponse(BaseModel):
    response: str
    session_id: Optional[str] = None
    agent: str
    timestamp: str
    success: bool


async def run_clawdbot_agent(message: str, session_id: Optional[str] = None, agent: str = "main", thinking: str = "medium") -> dict:
    """Run clawdbot agent command and return the response"""
    cmd = [CLAWDBOT_WRAPPER, "agent", "--message", message, "--agent", agent, "--thinking", thinking, "--json"]
    
    if session_id:
        cmd.extend(["--session-id", session_id])
    
    logger.info(f"Running clawdbot agent: {' '.join(cmd[:5])}...")
    
    try:
        # Run the command asynchronously with timeout
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "NO_COLOR": "1"}
        )
        
        stdout, stderr = await asyncio.wait_for(
            process.communicate(),
            timeout=45  # 45 second timeout (fits within proxy limits)
        )
        
        stdout_text = stdout.decode('utf-8', errors='ignore').strip()
        stderr_text = stderr.decode('utf-8', errors='ignore').strip()
        
        if process.returncode != 0:
            logger.error(f"Clawdbot agent error: {stderr_text}")
            return {
                "success": False,
                "error": stderr_text or "Agent command failed",
                "response": None
            }
        
        # Parse JSON output
        try:
            # Find JSON in output (may have other text before/after)
            json_start = stdout_text.find('{')
            json_end = stdout_text.rfind('}') + 1
            if json_start >= 0 and json_end > json_start:
                result = json.loads(stdout_text[json_start:json_end])
                
                response_text = None
                
                # Check for top-level payloads[].text (clawdbot --json format)
                payloads = result.get("payloads", [])
                if payloads and isinstance(payloads, list):
                    texts = [p.get("text", "") for p in payloads if p.get("text")]
                    if texts:
                        response_text = "\n".join(texts)
                
                # Check for result.payloads[].text (nested format)
                if not response_text and result.get("result") and isinstance(result["result"], dict):
                    payloads = result["result"].get("payloads", [])
                    if payloads and isinstance(payloads, list):
                        texts = [p.get("text", "") for p in payloads if p.get("text")]
                        if texts:
                            response_text = "\n".join(texts)
                
                # Fallback to other common keys
                if not response_text:
                    response_text = (
                        result.get("response") or 
                        result.get("message") or 
                        result.get("content") or 
                        result.get("text") or
                        result.get("output") or
                        result.get("answer")
                    )
                
                if not response_text:
                    response_text = "Agent responded but no text content was found."
                
                # Extract session ID from meta
                session_id = None
                meta = result.get("meta", {})
                agent_meta = meta.get("agentMeta", {})
                session_id = agent_meta.get("sessionId") or result.get("sessionId") or result.get("runId")
                
                return {
                    "success": True,
                    "response": response_text,
                    "session_id": session_id,
                    "raw": result
                }
        except json.JSONDecodeError:
            pass
        
        # Fallback: clean up raw output - strip JSON wrapper if present
        clean_text = stdout_text
        # If it looks like JSON, don't return it raw
        if clean_text.startswith('{') and clean_text.endswith('}'):
            try:
                parsed = json.loads(clean_text)
                # Try to find text in common locations
                if isinstance(parsed, dict):
                    for key in ["text", "response", "message", "content", "output"]:
                        if key in parsed and isinstance(parsed[key], str):
                            clean_text = parsed[key]
                            break
                    else:
                        clean_text = "Response received but couldn't extract text content."
            except:
                pass
        
        return {
            "success": True,
            "response": clean_text,
            "session_id": None
        }
        
    except asyncio.TimeoutError:
        logger.error("Clawdbot agent timed out")
        return {
            "success": False,
            "error": "Agent timed out after 2 minutes",
            "response": None
        }
    except Exception as e:
        logger.error(f"Clawdbot agent exception: {e}")
        return {
            "success": False,
            "error": str(e),
            "response": None
        }


@voice_router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(request: ChatRequest):
    """Send a message to the Clawdbot agent and get a response"""
    if not request.message or len(request.message) > 10000:
        raise HTTPException(status_code=400, detail="Message must be 1-10000 characters")
    
    # Check if clawdbot is available
    if not os.path.exists(CLAWDBOT_WRAPPER):
        raise HTTPException(status_code=503, detail="Clawdbot not installed")
    
    result = await run_clawdbot_agent(
        message=request.message,
        session_id=request.session_id,
        agent=request.agent,
        thinking=request.thinking
    )
    
    if not result["success"]:
        raise HTTPException(
            status_code=500, 
            detail=f"Agent error: {result.get('error', 'Unknown error')}"
        )
    
    return ChatResponse(
        response=result["response"],
        session_id=result.get("session_id"),
        agent=request.agent,
        timestamp=datetime.now(timezone.utc).isoformat(),
        success=True
    )


@voice_router.get("/agents")
async def get_chat_agents():
    """Get list of available agents for voice chat"""
    config_file = os.path.expanduser("~/.clawdbot/clawdbot.json")
    metadata_file = os.path.expanduser("~/.clawdbot/weekly_ai_metadata.json")
    agents = []
    
    # Load metadata for names
    metadata = {}
    try:
        if os.path.exists(metadata_file):
            with open(metadata_file, 'r') as f:
                metadata = json.load(f)
    except:
        pass
    
    try:
        if os.path.exists(config_file):
            with open(config_file, 'r') as f:
                config = json.load(f)
            
            agents_list = config.get("agents", {}).get("list", [])
            for agent in agents_list:
                agent_id = agent.get("id", "")
                meta = metadata.get(agent_id, {})
                name = meta.get("name") or agent_id.replace("-", " ").title()
                if agent_id == "main":
                    name = "Wednesday"
                model_short = (agent.get("model", "unknown") or "").split("/")[-1]
                agents.append({
                    "id": agent_id,
                    "name": name,
                    "model": model_short,
                    "role": meta.get("role", ""),
                    "is_default": agent.get("default", False)
                })
    except Exception as e:
        logger.error(f"Failed to read agents config: {e}")
    
    if not agents:
        agents = [
            {"id": "main", "name": "Wednesday", "model": "claude-sonnet-4-5", "role": "CEO", "is_default": True}
        ]
    
    return {"agents": agents}

