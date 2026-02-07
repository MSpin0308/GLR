"""DocuDigest API - Document upload, processing, and knowledge base management"""

import os
import json
import hashlib
import shutil
import logging
from datetime import datetime, timezone
from typing import Optional, List
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Configuration
DOCS_DIR = os.path.expanduser("~/.clawdbot/documents")
DOCS_INDEX = os.path.join(DOCS_DIR, "index.json")
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
ALLOWED_EXTENSIONS = {'.pdf', '.txt', '.md', '.json', '.csv', '.html', '.xml', '.py', '.js', '.ts'}

docudigest_router = APIRouter(prefix="/api/mission/docs")


class Document(BaseModel):
    id: str
    filename: str
    original_name: str
    size: int
    content_type: str
    upload_date: str
    category: str = "general"
    tags: List[str] = []
    summary: Optional[str] = None
    word_count: int = 0
    status: str = "uploaded"  # uploaded, processing, indexed, error


class DocumentUpdate(BaseModel):
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    summary: Optional[str] = None


def ensure_docs_dir():
    """Ensure documents directory exists"""
    os.makedirs(DOCS_DIR, exist_ok=True)


def load_index() -> List[dict]:
    """Load document index"""
    if not os.path.exists(DOCS_INDEX):
        return []
    try:
        with open(DOCS_INDEX, 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to load index: {e}")
        return []


def save_index(docs: List[dict]):
    """Save document index"""
    ensure_docs_dir()
    with open(DOCS_INDEX, 'w') as f:
        json.dump(docs, f, indent=2)


def get_file_hash(content: bytes) -> str:
    """Generate hash for file content"""
    return hashlib.sha256(content).hexdigest()[:16]


def count_words(content: bytes, filename: str) -> int:
    """Count words in document"""
    try:
        text = content.decode('utf-8', errors='ignore')
        return len(text.split())
    except Exception:
        return 0


def extract_text_preview(content: bytes, filename: str, max_chars: int = 500) -> str:
    """Extract text preview from document"""
    try:
        text = content.decode('utf-8', errors='ignore')
        # Clean up whitespace
        text = ' '.join(text.split())
        return text[:max_chars] + ('...' if len(text) > max_chars else '')
    except Exception:
        return ""


@docudigest_router.get("")
async def list_documents(
    category: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    """List all documents with optional filtering"""
    docs = load_index()
    
    # Filter by category
    if category:
        docs = [d for d in docs if d.get('category') == category]
    
    # Search by name or tags
    if search:
        search_lower = search.lower()
        docs = [d for d in docs if 
                search_lower in d.get('original_name', '').lower() or
                search_lower in d.get('summary', '').lower() or
                any(search_lower in tag.lower() for tag in d.get('tags', []))]
    
    total = len(docs)
    docs = docs[offset:offset + limit]
    
    # Get categories for filter
    all_docs = load_index()
    categories = list(set(d.get('category', 'general') for d in all_docs))
    
    return {
        "documents": docs,
        "total": total,
        "limit": limit,
        "offset": offset,
        "categories": categories
    }


@docudigest_router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form("general"),
    tags: str = Form("")  # Comma-separated tags
):
    """Upload a new document"""
    # Validate file extension
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Read file content
    content = await file.read()
    
    # Check file size
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"File too large. Max size: {MAX_FILE_SIZE // 1024 // 1024}MB")
    
    # Generate document ID
    file_hash = get_file_hash(content)
    doc_id = f"{int(datetime.now().timestamp())}_{file_hash}"
    
    # Check for duplicates
    docs = load_index()
    for doc in docs:
        if doc.get('hash') == file_hash:
            raise HTTPException(status_code=400, detail="This document has already been uploaded")
    
    # Save file
    ensure_docs_dir()
    safe_filename = f"{doc_id}{ext}"
    file_path = os.path.join(DOCS_DIR, safe_filename)
    
    with open(file_path, 'wb') as f:
        f.write(content)
    
    # Parse tags
    tag_list = [t.strip() for t in tags.split(',') if t.strip()]
    
    # Create document entry
    doc = {
        "id": doc_id,
        "filename": safe_filename,
        "original_name": file.filename,
        "size": len(content),
        "content_type": file.content_type or "application/octet-stream",
        "upload_date": datetime.now(timezone.utc).isoformat(),
        "category": category,
        "tags": tag_list,
        "summary": extract_text_preview(content, file.filename),
        "word_count": count_words(content, file.filename),
        "status": "indexed",
        "hash": file_hash
    }
    
    docs.append(doc)
    save_index(docs)
    
    logger.info(f"Document uploaded: {file.filename} -> {safe_filename}")
    
    return {"ok": True, "document": doc}


@docudigest_router.get("/{doc_id}")
async def get_document(doc_id: str):
    """Get document details"""
    docs = load_index()
    
    for doc in docs:
        if doc.get('id') == doc_id:
            return doc
    
    raise HTTPException(status_code=404, detail="Document not found")


@docudigest_router.get("/{doc_id}/content")
async def get_document_content(doc_id: str, preview: bool = False):
    """Get document content"""
    docs = load_index()
    
    doc = None
    for d in docs:
        if d.get('id') == doc_id:
            doc = d
            break
    
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    file_path = os.path.join(DOCS_DIR, doc['filename'])
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Document file not found")
    
    try:
        with open(file_path, 'rb') as f:
            content = f.read()
        
        text = content.decode('utf-8', errors='ignore')
        
        if preview:
            text = text[:2000] + ('...' if len(text) > 2000 else '')
        
        return {
            "id": doc_id,
            "filename": doc['original_name'],
            "content": text,
            "size": len(content),
            "word_count": len(text.split())
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read document: {str(e)}")


@docudigest_router.put("/{doc_id}")
async def update_document(doc_id: str, update: DocumentUpdate):
    """Update document metadata"""
    docs = load_index()
    
    for i, doc in enumerate(docs):
        if doc.get('id') == doc_id:
            if update.category is not None:
                docs[i]['category'] = update.category
            if update.tags is not None:
                docs[i]['tags'] = update.tags
            if update.summary is not None:
                docs[i]['summary'] = update.summary
            
            save_index(docs)
            return {"ok": True, "document": docs[i]}
    
    raise HTTPException(status_code=404, detail="Document not found")


@docudigest_router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    """Delete a document"""
    docs = load_index()
    
    doc_to_delete = None
    for doc in docs:
        if doc.get('id') == doc_id:
            doc_to_delete = doc
            break
    
    if not doc_to_delete:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file
    file_path = os.path.join(DOCS_DIR, doc_to_delete['filename'])
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Update index
    docs = [d for d in docs if d.get('id') != doc_id]
    save_index(docs)
    
    logger.info(f"Document deleted: {doc_to_delete['original_name']}")
    
    return {"ok": True, "message": "Document deleted"}


@docudigest_router.get("/stats/summary")
async def get_docs_stats():
    """Get document statistics"""
    docs = load_index()
    
    total_size = sum(d.get('size', 0) for d in docs)
    total_words = sum(d.get('word_count', 0) for d in docs)
    
    by_category = {}
    for doc in docs:
        cat = doc.get('category', 'general')
        if cat not in by_category:
            by_category[cat] = {'count': 0, 'size': 0}
        by_category[cat]['count'] += 1
        by_category[cat]['size'] += doc.get('size', 0)
    
    by_type = {}
    for doc in docs:
        ext = Path(doc.get('filename', '')).suffix.lower() or 'unknown'
        if ext not in by_type:
            by_type[ext] = 0
        by_type[ext] += 1
    
    return {
        "total_documents": len(docs),
        "total_size_bytes": total_size,
        "total_size_mb": round(total_size / 1024 / 1024, 2),
        "total_words": total_words,
        "by_category": by_category,
        "by_type": by_type,
        "allowed_extensions": list(ALLOWED_EXTENSIONS)
    }


@docudigest_router.post("/search")
async def search_documents(query: str = Form(...), limit: int = Form(10)):
    """Search document contents"""
    docs = load_index()
    results = []
    query_lower = query.lower()
    
    for doc in docs:
        score = 0
        matches = []
        
        # Check filename
        if query_lower in doc.get('original_name', '').lower():
            score += 10
            matches.append('filename')
        
        # Check tags
        for tag in doc.get('tags', []):
            if query_lower in tag.lower():
                score += 5
                matches.append(f'tag:{tag}')
        
        # Check summary
        if query_lower in doc.get('summary', '').lower():
            score += 3
            matches.append('summary')
        
        # Check content
        file_path = os.path.join(DOCS_DIR, doc.get('filename', ''))
        if os.path.exists(file_path):
            try:
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read().lower()
                    count = content.count(query_lower)
                    if count > 0:
                        score += count
                        matches.append(f'content:{count} matches')
            except Exception:
                pass
        
        if score > 0:
            results.append({
                **doc,
                'search_score': score,
                'matches': matches
            })
    
    # Sort by score
    results.sort(key=lambda x: x['search_score'], reverse=True)
    
    return {
        "query": query,
        "results": results[:limit],
        "total_matches": len(results)
    }
