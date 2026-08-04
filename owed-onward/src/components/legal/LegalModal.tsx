import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type LegalDocType = 'terms' | 'privacy' | 'dpa';

interface LegalModalProps {
  type: LegalDocType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const legalContent: Record<LegalDocType, { title: string; content: React.ReactNode }> = {
  terms: {
    title: "Terms of Service",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <p className="text-foreground font-medium">Last Updated: December 2024</p>
        
        <h3 className="text-foreground font-semibold">1. Acceptance of Terms</h3>
        <p>By accessing or using the services of Great Lakes Recovery Solutions ("Company," "we," "our," or "us"), you agree to be bound by these Terms of Service.</p>
        
        <h3 className="text-foreground font-semibold">2. Nature of Business (Judgment Purchaser)</h3>
        <p>Great Lakes Recovery Solutions operates as a professional judgment purchaser, not a collection agency. We purchase civil judgments outright from creditors, becoming the legal owner of the judgment. This means:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>We buy your judgment for a negotiated price or contingency arrangement</li>
          <li>Upon assignment, we become the creditor of record</li>
          <li>We handle all enforcement at our own expense and discretion</li>
          <li>You receive payment based on our agreed terms</li>
        </ul>
        
        <h3 className="text-foreground font-semibold">3. Nationwide Operation and Governing Law</h3>
        <p>Great Lakes Recovery Solutions operates across multiple states. This agreement shall be governed by the laws of the State of Michigan, regardless of where the underlying judgment originated.</p>
        
        <h3 className="text-foreground font-semibold">4. Eligibility to Submit Judgments</h3>
        <p>You represent that you are the lawful holder of any judgment submitted, with full authority to assign it. You warrant that the judgment is valid, enforceable, and not discharged in bankruptcy.</p>
        
        <h3 className="text-foreground font-semibold">5. Assignment of Judgment</h3>
        <p>Upon acceptance of your judgment and execution of required documents, you assign all rights, title, and interest in the judgment to Great Lakes Recovery Solutions.</p>
        
        <h3 className="text-foreground font-semibold">6. No Legal Representation</h3>
        <p>Great Lakes Recovery Solutions is not a law firm and does not provide legal advice. Our services do not create an attorney-client relationship.</p>
        
        <h3 className="text-foreground font-semibold">7. Limitation of Liability</h3>
        <p>Great Lakes Recovery Solutions shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from the use of our services.</p>
        
        <h3 className="text-foreground font-semibold">8. Contact Information</h3>
        <p>For questions about these terms, contact us at legal@greatlakesrecoverysolutions.com.</p>
      </div>
    ),
  },
  privacy: {
    title: "Privacy Policy",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <p className="text-foreground font-medium">Last Updated: December 2024</p>
        
        <h3 className="text-foreground font-semibold">1. Who We Are</h3>
        <p>Great Lakes Recovery Solutions ("Company," "we," "our," or "us") is a professional judgment recovery company. This policy explains how we collect, use, and protect your personal information.</p>
        
        <h3 className="text-foreground font-semibold">2. Information We Collect</h3>
        <p><strong>From Creditors/Clients:</strong></p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Contact information (name, email, phone)</li>
          <li>Business information</li>
          <li>Judgment documents and related case information</li>
        </ul>
        <p className="mt-2"><strong>From Debtors:</strong></p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Information contained in court records</li>
          <li>Contact and employment information</li>
          <li>Payment information when making payments</li>
        </ul>
        
        <h3 className="text-foreground font-semibold">3. How We Use Information</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li>To evaluate and process judgment submissions</li>
          <li>To enforce judgments we own</li>
          <li>To communicate about case status and payments</li>
          <li>To comply with legal obligations</li>
        </ul>
        
        <h3 className="text-foreground font-semibold">4. How We Protect Your Data</h3>
        <p>We implement industry-standard security measures including encryption, secure servers, and access controls to protect your personal information.</p>
        
        <h3 className="text-foreground font-semibold">5. Data Retention</h3>
        <p>We retain information as long as necessary for business purposes and legal compliance, typically 7 years after case closure.</p>
        
        <h3 className="text-foreground font-semibold">6. Your Rights</h3>
        <p>You may request access to, correction of, or deletion of your personal information by contacting us at privacy@greatlakesrecoverysolutions.com.</p>
        
        <h3 className="text-foreground font-semibold">7. Contact Information</h3>
        <p>For privacy-related inquiries: privacy@greatlakesrecoverysolutions.com</p>
      </div>
    ),
  },
  dpa: {
    title: "Data Processing Addendum",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <p className="text-foreground font-medium">Last Updated: December 2024</p>
        
        <h3 className="text-foreground font-semibold">1. Purpose</h3>
        <p>This Data Processing Addendum ("DPA") governs the processing of personal data by Great Lakes Recovery Solutions in connection with judgment assignment and recovery services.</p>
        
        <h3 className="text-foreground font-semibold">2. Definitions</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Controller:</strong> The party determining the purposes and means of processing</li>
          <li><strong>Processor:</strong> The party processing data on behalf of the Controller</li>
          <li><strong>Personal Data:</strong> Information relating to identified or identifiable individuals</li>
        </ul>
        
        <h3 className="text-foreground font-semibold">3. Obligations Before Assignment</h3>
        <p>Prior to judgment assignment, Great Lakes Recovery Solutions acts as a Processor of creditor-provided data, processing only as necessary to evaluate the judgment.</p>
        
        <h3 className="text-foreground font-semibold">4. Transfer to Controller Role</h3>
        <p>Upon execution of assignment documents, Great Lakes Recovery Solutions becomes the Controller of debtor data as the new judgment owner.</p>
        
        <h3 className="text-foreground font-semibold">5. Data Security</h3>
        <p>We implement appropriate technical and organizational measures to protect personal data, including:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Encryption of data in transit and at rest</li>
          <li>Access controls and authentication</li>
          <li>Regular security assessments</li>
          <li>Employee training on data protection</li>
        </ul>
        
        <h3 className="text-foreground font-semibold">6. Subprocessors</h3>
        <p>We may engage subprocessors (such as cloud providers and payment processors) who are bound by equivalent data protection obligations.</p>
        
        <h3 className="text-foreground font-semibold">7. Contact Information</h3>
        <p>For DPA-related inquiries: dpa@greatlakesrecoverysolutions.com</p>
      </div>
    ),
  },
};

export function LegalModal({ type, open, onOpenChange }: LegalModalProps) {
  const { title, content } = legalContent[type];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          {content}
        </ScrollArea>
        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
