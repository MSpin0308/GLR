import * as React from "react";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ActionButtonProps extends ButtonProps {
  icon?: React.ReactNode;
  gradient?: boolean;
}

export const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ className, icon, gradient, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        className={cn(
          "gap-2",
          gradient && "bg-gradient-to-r from-primary to-primary-light hover:from-primary-dark hover:to-primary",
          className
        )}
        {...props}
      >
        {icon}
        {children}
      </Button>
    );
  }
);
ActionButton.displayName = "ActionButton";
