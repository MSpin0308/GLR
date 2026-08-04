import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, CheckCircle2, Gift } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTracking } from "@/hooks/useTracking";

export default function ExitIntentPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { trackCTA } = useTracking();

  useEffect(() => {
    // Don't show on mobile
    if (window.innerWidth < 768) return;
    
    // Don't show on admin/debtor/auth pages
    if (window.location.pathname.includes('/admin') || 
        window.location.pathname.includes('/debtor') ||
        window.location.pathname.includes('/auth') ||
        window.location.pathname.includes('/creditor')) {
      return;
    }

    // Check if already shown this session
    const hasShownPopup = sessionStorage.getItem('exit_intent_shown');
    if (hasShownPopup) return;

    // Check if user has already submitted a form
    const hasSubmittedForm = sessionStorage.getItem('form_submitted');
    if (hasSubmittedForm) return;

    let exitIntentTriggered = false;

    const handleMouseLeave = (e: MouseEvent) => {
      // Only trigger when mouse leaves from top of page (closing tab/window)
      if (e.clientY <= 10 && !exitIntentTriggered) {
        exitIntentTriggered = true;
        setIsOpen(true);
        sessionStorage.setItem('exit_intent_shown', 'true');
        trackCTA('exit_intent_shown');
      }
    };

    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [trackCTA]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setIsSubmitting(true);

    try {
      // Submit lead with exit_intent identifier
      await supabase.functions.invoke('submit-lead', {
        body: {
          full_name: "Exit Intent Lead",
          email,
          phone: phone || "",
          judgment_amount: null,
          state: null,
          case_details: "Requested free assessment via exit intent popup",
          page_path: window.location.pathname,
          page_type: 'exit_intent',
          cta_id: 'exit_intent_popup',
        }
      });

      toast.success("Got it! We'll be in touch soon.", {
        description: "Check your email for next steps."
      });

      trackCTA('exit_intent_converted');
      sessionStorage.setItem('form_submitted', 'true');
      setIsOpen(false);
    } catch (error) {
      console.error("Exit intent submission error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
              <Gift className="w-6 h-6 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">Wait! Before you go...</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-center text-muted-foreground">
            Get your <span className="font-bold text-foreground">free judgment recovery assessment</span>
          </p>
          
          <div className="bg-muted/30 p-4 rounded-lg space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <span className="text-sm">Free case evaluation ($0 cost)</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <span className="text-sm">Recovery probability estimate</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <span className="text-sm">No obligation consultation</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="exit-email">Email Address *</Label>
              <Input 
                id="exit-email"
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="exit-phone">Phone Number (optional)</Label>
              <Input 
                id="exit-phone"
                type="tel"
                placeholder="(555) 123-4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              size="lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Get My Free Assessment"}
            </Button>
          </form>

          <p className="text-xs text-center text-muted-foreground">
            We respond within 24 hours
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
