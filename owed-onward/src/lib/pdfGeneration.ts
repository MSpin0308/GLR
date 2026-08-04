import jsPDF from 'jspdf';
import mammoth from 'mammoth';
import DOMPurify from 'dompurify';

/**
 * Convert DOCX file to PDF
 * @param docxBlob - The DOCX file as a Blob
 * @param fileName - Name for the output PDF file
 * @returns Promise with the PDF blob
 */
export async function convertDocxToPdf(docxBlob: Blob, fileName: string): Promise<Blob> {
  try {
    // Convert DOCX to HTML
    const arrayBuffer = await docxBlob.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const html = result.value;

    // Sanitize HTML to prevent XSS from malicious DOCX content
    const sanitizedHtml = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'thead', 'tbody', 'div', 'span', 'blockquote', 'pre', 'code', 'a', 'img', 'sup', 'sub'],
      ALLOWED_ATTR: ['class', 'style', 'href', 'src', 'alt', 'colspan', 'rowspan']
    });

    // Create a temporary div to parse HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = sanitizedHtml;
    tempDiv.style.width = '612px'; // 8.5 inches at 72 DPI
    tempDiv.style.padding = '72px'; // 1 inch margin
    tempDiv.style.fontFamily = 'Times New Roman, serif';
    tempDiv.style.fontSize = '12pt';
    document.body.appendChild(tempDiv);

    // Create PDF
    const pdf = new jsPDF({
      unit: 'pt',
      format: 'letter',
    });

    // Add content to PDF
    await pdf.html(tempDiv, {
      callback: function (doc) {
        document.body.removeChild(tempDiv);
      },
      x: 72,
      y: 72,
      width: 468, // 8.5 - 2 inches margin
      windowWidth: 612
    });

    // Get PDF as blob
    const pdfBlob = pdf.output('blob');
    return pdfBlob;
  } catch (error) {
    console.error('Error converting DOCX to PDF:', error);
    throw new Error('Failed to convert document to PDF');
  }
}

/**
 * Download a file as PDF
 * @param fileUrl - URL of the DOCX file
 * @param fileName - Name for the download
 */
export async function downloadAsPdf(fileUrl: string, fileName: string): Promise<void> {
  try {
    // Fetch the DOCX file
    const response = await fetch(fileUrl);
    if (!response.ok) throw new Error('Failed to fetch document');
    
    const docxBlob = await response.blob();
    
    // Convert to PDF
    const pdfBlob = await convertDocxToPdf(docxBlob, fileName);
    
    // Trigger download
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.replace(/\.(docx|doc)$/i, '.pdf');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
}
