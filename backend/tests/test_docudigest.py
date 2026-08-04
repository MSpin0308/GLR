"""
DocuDigest API Tests - Document upload, management, and search functionality
Tests for: GET /api/mission/docs, POST /api/mission/docs/upload, GET /api/mission/docs/{id},
           GET /api/mission/docs/{id}/content, DELETE /api/mission/docs/{id},
           GET /api/mission/docs/stats/summary, POST /api/mission/docs/search
"""

import pytest
import requests
import os
import tempfile
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestDocuDigestAPI:
    """DocuDigest document management API tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.created_doc_ids = []
        yield
        # Cleanup: Delete any test documents created
        for doc_id in self.created_doc_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/mission/docs/{doc_id}")
            except Exception:
                pass
    
    def test_list_documents(self):
        """GET /api/mission/docs - List all documents"""
        response = self.session.get(f"{BASE_URL}/api/mission/docs")
        assert response.status_code == 200
        
        data = response.json()
        assert "documents" in data
        assert "total" in data
        assert "limit" in data
        assert "offset" in data
        assert "categories" in data
        assert isinstance(data["documents"], list)
    
    def test_get_stats_summary(self):
        """GET /api/mission/docs/stats/summary - Get document statistics"""
        response = self.session.get(f"{BASE_URL}/api/mission/docs/stats/summary")
        assert response.status_code == 200
        
        data = response.json()
        assert "total_documents" in data
        assert "total_size_bytes" in data
        assert "total_size_mb" in data
        assert "total_words" in data
        assert "by_category" in data
        assert "by_type" in data
        assert "allowed_extensions" in data
        
        # Verify allowed extensions include expected types
        allowed = data["allowed_extensions"]
        assert ".txt" in allowed
        assert ".md" in allowed
        assert ".py" in allowed
        assert ".json" in allowed
    
    def test_upload_document_txt(self):
        """POST /api/mission/docs/upload - Upload a text file"""
        # Create a temporary test file
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Test document content for pytest testing.\nLine 2 of test content.")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': ('pytest_test.txt', f, 'text/plain')}
                data = {'category': 'pytest', 'tags': 'test,automated,pytest'}
                response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response.status_code == 200
            result = response.json()
            assert result.get("ok") is True
            assert "document" in result
            
            doc = result["document"]
            assert doc["original_name"] == "pytest_test.txt"
            assert doc["category"] == "pytest"
            assert "test" in doc["tags"]
            assert doc["status"] == "indexed"
            assert doc["word_count"] > 0
            
            # Track for cleanup
            self.created_doc_ids.append(doc["id"])
            
            # Verify document appears in list
            list_response = self.session.get(f"{BASE_URL}/api/mission/docs")
            docs = list_response.json()["documents"]
            doc_ids = [d["id"] for d in docs]
            assert doc["id"] in doc_ids
            
        finally:
            os.unlink(temp_path)
    
    def test_upload_document_md(self):
        """POST /api/mission/docs/upload - Upload a markdown file"""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.md', delete=False) as f:
            f.write("# Test Markdown\n\n## Section 1\nThis is test content.\n\n## Section 2\n- Item 1\n- Item 2")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'pytest_md_{int(time.time())}.md', f, 'text/markdown')}
                data = {'category': 'docs', 'tags': 'markdown,pytest'}
                response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response.status_code == 200
            result = response.json()
            assert result.get("ok") is True
            
            doc = result["document"]
            self.created_doc_ids.append(doc["id"])
            
            assert doc["category"] == "docs"
            assert "markdown" in doc["tags"]
            
        finally:
            os.unlink(temp_path)
    
    def test_upload_document_python(self):
        """POST /api/mission/docs/upload - Upload a Python file"""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
            f.write("# Test Python file\n\ndef hello():\n    print('Hello from pytest!')\n\nif __name__ == '__main__':\n    hello()")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'pytest_code_{int(time.time())}.py', f, 'text/x-python')}
                data = {'category': 'code', 'tags': 'python,pytest'}
                response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response.status_code == 200
            result = response.json()
            assert result.get("ok") is True
            
            doc = result["document"]
            self.created_doc_ids.append(doc["id"])
            
            assert doc["category"] == "code"
            
        finally:
            os.unlink(temp_path)
    
    def test_upload_invalid_extension(self):
        """POST /api/mission/docs/upload - Reject invalid file types"""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.exe', delete=False) as f:
            f.write("fake executable content")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': ('test.exe', f, 'application/octet-stream')}
                data = {'category': 'test'}
                response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response.status_code == 400
            assert "not allowed" in response.json().get("detail", "").lower()
            
        finally:
            os.unlink(temp_path)
    
    def test_get_document_details(self):
        """GET /api/mission/docs/{id} - Get document details"""
        # First upload a document
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Document for details test")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'details_test_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'details-test', 'tags': 'details,pytest'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Get document details
            response = self.session.get(f"{BASE_URL}/api/mission/docs/{doc_id}")
            assert response.status_code == 200
            
            doc = response.json()
            assert doc["id"] == doc_id
            assert doc["category"] == "details-test"
            assert "details" in doc["tags"]
            assert "size" in doc
            assert "word_count" in doc
            assert "upload_date" in doc
            
        finally:
            os.unlink(temp_path)
    
    def test_get_document_not_found(self):
        """GET /api/mission/docs/{id} - Return 404 for non-existent document"""
        response = self.session.get(f"{BASE_URL}/api/mission/docs/nonexistent_doc_id_12345")
        assert response.status_code == 404
        assert "not found" in response.json().get("detail", "").lower()
    
    def test_get_document_content(self):
        """GET /api/mission/docs/{id}/content - Get document content"""
        # Upload a document with known content
        test_content = "This is the test content.\nLine 2.\nLine 3 with more text."
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write(test_content)
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'content_test_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'content-test'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Get full content
            response = self.session.get(f"{BASE_URL}/api/mission/docs/{doc_id}/content")
            assert response.status_code == 200
            
            data = response.json()
            assert data["id"] == doc_id
            assert "content" in data
            assert test_content in data["content"]
            assert "word_count" in data
            assert "size" in data
            
        finally:
            os.unlink(temp_path)
    
    def test_get_document_content_preview(self):
        """GET /api/mission/docs/{id}/content?preview=true - Get content preview"""
        # Upload a document
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Preview test content " * 100)  # Long content
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'preview_test_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'preview-test'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Get preview (should be truncated)
            response = self.session.get(f"{BASE_URL}/api/mission/docs/{doc_id}/content?preview=true")
            assert response.status_code == 200
            
            data = response.json()
            # Preview should be limited to 2000 chars + "..."
            assert len(data["content"]) <= 2003
            
        finally:
            os.unlink(temp_path)
    
    def test_delete_document(self):
        """DELETE /api/mission/docs/{id} - Delete a document"""
        # Upload a document to delete
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Document to be deleted")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'delete_test_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'delete-test'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            
            # Delete the document
            delete_response = self.session.delete(f"{BASE_URL}/api/mission/docs/{doc_id}")
            assert delete_response.status_code == 200
            assert delete_response.json().get("ok") is True
            
            # Verify document is gone
            get_response = self.session.get(f"{BASE_URL}/api/mission/docs/{doc_id}")
            assert get_response.status_code == 404
            
        finally:
            os.unlink(temp_path)
    
    def test_delete_document_not_found(self):
        """DELETE /api/mission/docs/{id} - Return 404 for non-existent document"""
        response = self.session.delete(f"{BASE_URL}/api/mission/docs/nonexistent_doc_id_12345")
        assert response.status_code == 404
    
    def test_search_documents_by_filename(self):
        """POST /api/mission/docs/search - Search by filename"""
        # Upload a document with unique name
        unique_name = f"searchable_pytest_{int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Content for search test")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'{unique_name}.txt', f, 'text/plain')}
                data = {'category': 'search-test'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Search for the document
            search_response = self.session.post(
                f"{BASE_URL}/api/mission/docs/search",
                data={'query': unique_name, 'limit': 10}
            )
            assert search_response.status_code == 200
            
            results = search_response.json()
            assert "results" in results
            assert "total_matches" in results
            assert results["total_matches"] >= 1
            
            # Verify our document is in results
            result_ids = [r["id"] for r in results["results"]]
            assert doc_id in result_ids
            
        finally:
            os.unlink(temp_path)
    
    def test_search_documents_by_content(self):
        """POST /api/mission/docs/search - Search by content"""
        unique_content = f"uniquecontent{int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write(f"This document contains {unique_content} for testing")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'content_search_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'content-search'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Search by content
            search_response = self.session.post(
                f"{BASE_URL}/api/mission/docs/search",
                data={'query': unique_content, 'limit': 10}
            )
            assert search_response.status_code == 200
            
            results = search_response.json()
            assert results["total_matches"] >= 1
            
            # Check search score and matches
            found_doc = next((r for r in results["results"] if r["id"] == doc_id), None)
            assert found_doc is not None
            assert "search_score" in found_doc
            assert "matches" in found_doc
            
        finally:
            os.unlink(temp_path)
    
    def test_search_documents_by_tag(self):
        """POST /api/mission/docs/search - Search by tag"""
        unique_tag = f"uniquetag{int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Document with unique tag")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'tag_search_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': 'tag-search', 'tags': f'{unique_tag},pytest'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Search by tag
            search_response = self.session.post(
                f"{BASE_URL}/api/mission/docs/search",
                data={'query': unique_tag, 'limit': 10}
            )
            assert search_response.status_code == 200
            
            results = search_response.json()
            assert results["total_matches"] >= 1
            
            # Verify tag match
            found_doc = next((r for r in results["results"] if r["id"] == doc_id), None)
            assert found_doc is not None
            assert any("tag:" in m for m in found_doc.get("matches", []))
            
        finally:
            os.unlink(temp_path)
    
    def test_list_documents_filter_by_category(self):
        """GET /api/mission/docs?category=X - Filter by category"""
        unique_category = f"cat{int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Document for category filter test")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'cat_filter_{int(time.time())}.txt', f, 'text/plain')}
                data = {'category': unique_category}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Filter by category
            response = self.session.get(f"{BASE_URL}/api/mission/docs?category={unique_category}")
            assert response.status_code == 200
            
            data = response.json()
            assert data["total"] >= 1
            
            # All results should have the category
            for doc in data["documents"]:
                assert doc["category"] == unique_category
            
        finally:
            os.unlink(temp_path)
    
    def test_list_documents_search_filter(self):
        """GET /api/mission/docs?search=X - Search filter in list"""
        unique_name = f"listsearch{int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write("Document for list search test")
            temp_path = f.name
        
        try:
            with open(temp_path, 'rb') as f:
                files = {'file': (f'{unique_name}.txt', f, 'text/plain')}
                data = {'category': 'list-search'}
                upload_response = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert upload_response.status_code == 200
            doc_id = upload_response.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Search in list
            response = self.session.get(f"{BASE_URL}/api/mission/docs?search={unique_name}")
            assert response.status_code == 200
            
            data = response.json()
            assert data["total"] >= 1
            
            # Our document should be in results
            doc_ids = [d["id"] for d in data["documents"]]
            assert doc_id in doc_ids
            
        finally:
            os.unlink(temp_path)
    
    def test_duplicate_upload_rejected(self):
        """POST /api/mission/docs/upload - Reject duplicate files"""
        content = f"Unique content for duplicate test {int(time.time())}"
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False) as f:
            f.write(content)
            temp_path = f.name
        
        try:
            # First upload
            with open(temp_path, 'rb') as f:
                files = {'file': ('duplicate_test.txt', f, 'text/plain')}
                data = {'category': 'duplicate-test'}
                response1 = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response1.status_code == 200
            doc_id = response1.json()["document"]["id"]
            self.created_doc_ids.append(doc_id)
            
            # Second upload with same content
            with open(temp_path, 'rb') as f:
                files = {'file': ('duplicate_test2.txt', f, 'text/plain')}
                data = {'category': 'duplicate-test'}
                response2 = self.session.post(f"{BASE_URL}/api/mission/docs/upload", files=files, data=data)
            
            assert response2.status_code == 400
            assert "already been uploaded" in response2.json().get("detail", "").lower()
            
        finally:
            os.unlink(temp_path)


class TestDocuDigestExistingDocument:
    """Tests using the pre-existing test document"""
    
    def test_existing_document_accessible(self):
        """Verify the pre-existing test document is accessible"""
        doc_id = "1770439131_5214bb5c388df60e"
        
        response = requests.get(f"{BASE_URL}/api/mission/docs/{doc_id}")
        assert response.status_code == 200
        
        doc = response.json()
        assert doc["id"] == doc_id
        assert doc["original_name"] == "test_doc.md"
        assert doc["category"] == "test"
        assert "test" in doc["tags"]
    
    def test_existing_document_content(self):
        """Verify the pre-existing test document content"""
        doc_id = "1770439131_5214bb5c388df60e"
        
        response = requests.get(f"{BASE_URL}/api/mission/docs/{doc_id}/content")
        assert response.status_code == 200
        
        data = response.json()
        assert "Test Document" in data["content"]
        assert "DocuDigest" in data["content"]
        assert "Hello from Wednesday" in data["content"]
