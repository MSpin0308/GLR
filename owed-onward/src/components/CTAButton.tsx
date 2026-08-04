import { Button } from "@/components/ui/button";
import { useCTATracking } from "@/hooks/useCTATracking";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface CTAButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ctaId: string;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  abTestVariant?: string;
  trackingMetadata?: Record<string, any>;
}

const CTAButton = forwardRef<HTMLButtonElement, CTAButtonProps>(
  ({ ctaId, variant, size, abTestVariant, trackingMetadata, onClick, children, ...props }, ref) => {
    const { trackCTAClick } = useCTATracking();

    const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
      // Track the CTA click
      await trackCTAClick(ctaId, abTestVariant, trackingMetadata);

      // Call the original onClick handler if provided
      if (onClick) {
        onClick(e);
      }
    };

    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        onClick={handleClick}
        data-cta-id={ctaId}
        data-cta-variant={abTestVariant}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

CTAButton.displayName = "CTAButton";

export default CTAButton;
