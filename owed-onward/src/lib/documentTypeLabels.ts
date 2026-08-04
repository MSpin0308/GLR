import {
  FileText,
  Camera,
  Car,
  Home,
  Briefcase,
  MessageSquare,
  FileSignature,
  Scale,
  Receipt,
  FileCheck,
  Upload,
  Image as ImageIcon,
  Gavel,
  File,
  type LucideIcon
} from "lucide-react";

export interface DocumentTypeInfo {
  label: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
}

// Document types (stored in document_type column)
export const DOCUMENT_TYPE_LABELS: Record<string, DocumentTypeInfo> = {
  // Legal documents
  judgment_copy: { label: "Judgment Copy", icon: Gavel, color: "text-blue-600", bgColor: "bg-blue-100" },
  assignment_of_judgment: { label: "Assignment of Judgment", icon: FileSignature, color: "text-purple-600", bgColor: "bg-purple-100" },
  acknowledgment_of_assignment: { label: "Acknowledgment", icon: FileCheck, color: "text-green-600", bgColor: "bg-green-100" },
  court_order: { label: "Court Order", icon: Scale, color: "text-amber-600", bgColor: "bg-amber-100" },
  
  // Enforcement documents
  garnishment_packet: { label: "Garnishment Packet", icon: FileText, color: "text-orange-600", bgColor: "bg-orange-100" },
  levy_packet: { label: "Levy Packet", icon: FileText, color: "text-red-600", bgColor: "bg-red-100" },
  satisfaction_of_judgment: { label: "Satisfaction of Judgment", icon: FileCheck, color: "text-emerald-600", bgColor: "bg-emerald-100" },
  
  // Financial documents
  w9_form: { label: "W9 Form", icon: FileText, color: "text-slate-600", bgColor: "bg-slate-100" },
  settlement_agreement: { label: "Settlement Agreement", icon: FileSignature, color: "text-teal-600", bgColor: "bg-teal-100" },
  payment_receipt: { label: "Payment Receipt", icon: Receipt, color: "text-green-600", bgColor: "bg-green-100" },
  
  // Client uploads (photos/evidence)
  client_upload: { label: "Client Upload", icon: Upload, color: "text-gray-600", bgColor: "bg-gray-100" },
  debtor_photo: { label: "Debtor Photo", icon: Camera, color: "text-indigo-600", bgColor: "bg-indigo-100" },
  
  // Generic
  judgment: { label: "Judgment Document", icon: Gavel, color: "text-blue-600", bgColor: "bg-blue-100" },
  other: { label: "Other Document", icon: File, color: "text-gray-600", bgColor: "bg-gray-100" },
};

// Document categories (stored in document_category column for client_upload type)
export const DOCUMENT_CATEGORY_LABELS: Record<string, DocumentTypeInfo> = {
  debtor_photo: { label: "Debtor Photo", icon: Camera, color: "text-indigo-600", bgColor: "bg-indigo-100" },
  vehicle_photo: { label: "Vehicle Photo", icon: Car, color: "text-blue-600", bgColor: "bg-blue-100" },
  property_photo: { label: "Property Photo", icon: Home, color: "text-green-600", bgColor: "bg-green-100" },
  business_materials: { label: "Business Materials", icon: Briefcase, color: "text-amber-600", bgColor: "bg-amber-100" },
  communications: { label: "Communications", icon: MessageSquare, color: "text-purple-600", bgColor: "bg-purple-100" },
  contracts: { label: "Contracts/Documents", icon: FileSignature, color: "text-orange-600", bgColor: "bg-orange-100" },
  other_evidence: { label: "Other Evidence", icon: ImageIcon, color: "text-gray-600", bgColor: "bg-gray-100" },
};

export function getDocumentTypeInfo(documentType: string, documentCategory?: string | null): DocumentTypeInfo {
  // If it's a client_upload with a category, use the category label
  if (documentType === 'client_upload' && documentCategory) {
    return DOCUMENT_CATEGORY_LABELS[documentCategory] || DOCUMENT_TYPE_LABELS.client_upload;
  }
  
  // Otherwise use the document type
  return DOCUMENT_TYPE_LABELS[documentType] || DOCUMENT_TYPE_LABELS.other;
}

export function formatDocumentType(documentType: string, documentCategory?: string | null): string {
  return getDocumentTypeInfo(documentType, documentCategory).label;
}

// Group documents by their effective type for display
export interface GroupedDocuments {
  type: string;
  label: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  documents: any[];
}

export function groupDocumentsByType(documents: any[]): GroupedDocuments[] {
  const groups: Record<string, GroupedDocuments> = {};
  
  for (const doc of documents) {
    const info = getDocumentTypeInfo(doc.document_type, doc.document_category);
    const key = doc.document_category || doc.document_type || 'other';
    
    if (!groups[key]) {
      groups[key] = {
        type: key,
        label: info.label,
        icon: info.icon,
        color: info.color,
        bgColor: info.bgColor,
        documents: [],
      };
    }
    
    groups[key].documents.push(doc);
  }
  
  // Sort groups: legal documents first, then photos, then other
  const sortOrder = [
    'judgment_copy', 'judgment', 'court_order', 'assignment_of_judgment', 
    'debtor_photo', 'vehicle_photo', 'property_photo',
    'business_materials', 'communications', 'contracts', 'other_evidence',
    'client_upload', 'other'
  ];
  
  return Object.values(groups).sort((a, b) => {
    const aIndex = sortOrder.indexOf(a.type);
    const bIndex = sortOrder.indexOf(b.type);
    return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  });
}
