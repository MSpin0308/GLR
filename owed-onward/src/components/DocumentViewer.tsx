import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, ChevronLeft, ChevronRight, ImageIcon, ZoomIn, ZoomOut } from "lucide-react";
import { Document, Page, pdfjs } from 'react-pdf';
import { sanitizeHtml } from "@/lib/utils";
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface DocumentViewerProps {
  fileUrl: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'image' | 'unknown';
}

export default function DocumentViewer({ fileUrl, fileName, fileType }: DocumentViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [docxContent, setDocxContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageZoom, setImageZoom] = useState<number>(100);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (fileType === 'docx') {
      loadDocxContent();
    }
  }, [fileUrl, fileType]);

  const loadDocxContent = async () => {
    try {
      setLoading(true);
      const response = await fetch(fileUrl);
      const arrayBuffer = await response.arrayBuffer();
      
      // Use mammoth to convert DOCX to HTML
      const mammoth = await import('mammoth');
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setDocxContent(result.value);
      setError(null);
    } catch (err: any) {
      console.error('Error loading DOCX:', err);
      setError('Failed to load document. Please try downloading instead.');
    } finally {
      setLoading(false);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setLoading(false);
  };

  const onDocumentLoadError = (error: Error) => {
    console.error('Error loading PDF:', error);
    setError('Failed to load PDF. Please try downloading instead.');
    setLoading(false);
  };

  if (error) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <Button asChild variant="outline">
            <a href={fileUrl} download={fileName}>
              <Download className="h-4 w-4 mr-2" />
              Download Document
            </a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (fileType === 'pdf') {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">{fileName}</h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPageNumber(prev => Math.max(1, prev - 1))}
                  disabled={pageNumber <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Page {pageNumber} of {numPages || '...'}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPageNumber(prev => Math.min(numPages, prev + 1))}
                  disabled={pageNumber >= numPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="border rounded-lg overflow-auto bg-muted/30 flex justify-center min-h-[400px]">
              <Document
                file={fileUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading={
                  <div className="p-12 text-center text-muted-foreground">
                    Loading document...
                  </div>
                }
              >
                <Page
                  pageNumber={pageNumber}
                  renderTextLayer={true}
                  renderAnnotationLayer={true}
                  width={800}
                  loading={
                    <div className="p-12 text-center text-muted-foreground">
                      Loading page...
                    </div>
                  }
                />
              </Document>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (fileType === 'docx') {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">{fileName}</h3>
              <Button asChild variant="outline" size="sm">
                <a href={fileUrl} download={fileName}>
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </a>
              </Button>
            </div>
            <div className="border rounded-lg p-6 bg-white max-h-[600px] overflow-y-auto">
              {loading ? (
                <div className="text-center text-muted-foreground">
                  Loading document...
                </div>
              ) : (
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(docxContent) }}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Image viewer for PNG, JPG, WEBP
  if (fileType === 'image') {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold flex items-center gap-2">
                <ImageIcon className="h-4 w-4" />
                {fileName}
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setImageZoom(prev => Math.max(25, prev - 25))}
                  disabled={imageZoom <= 25}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-sm w-12 text-center">{imageZoom}%</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setImageZoom(prev => Math.min(200, prev + 25))}
                  disabled={imageZoom >= 200}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={fileUrl} download={fileName}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </a>
                </Button>
              </div>
            </div>
            <div className="border rounded-lg overflow-auto bg-muted/30 p-4 max-h-[600px] flex justify-center">
              {imageError ? (
                <div className="text-center py-8">
                  <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-4">Failed to load image</p>
                  <Button asChild variant="outline">
                    <a href={fileUrl} download={fileName}>
                      <Download className="h-4 w-4 mr-2" />
                      Download Image
                    </a>
                  </Button>
                </div>
              ) : (
                <img
                  src={fileUrl}
                  alt={fileName}
                  style={{ width: `${imageZoom}%`, maxWidth: 'none' }}
                  className="object-contain"
                  onError={() => setImageError(true)}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6 text-center">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-sm text-muted-foreground mb-4">
          Document preview not available for this file type
        </p>
        <Button asChild variant="outline">
          <a href={fileUrl} download={fileName}>
            <Download className="h-4 w-4 mr-2" />
            Download Document
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
