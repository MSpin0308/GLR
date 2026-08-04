import { useRef, useEffect, useState, useCallback } from "react";
import { Canvas as FabricCanvas, PencilBrush } from "fabric";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

interface SignatureCanvasProps {
  onSignatureChange: (hasSignature: boolean, canvas: FabricCanvas | null) => void;
}

export function SignatureCanvas({ onSignatureChange }: SignatureCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<FabricCanvas | null>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize canvas
  useEffect(() => {
    console.log("SignatureCanvas: Starting initialization...");
    
    if (!containerRef.current || !canvasRef.current) {
      console.log("SignatureCanvas: Refs not ready");
      return;
    }

    if (canvas) {
      console.log("SignatureCanvas: Canvas already exists");
      return;
    }

    // Wait for container to have dimensions
    const initCanvas = () => {
      if (!containerRef.current || !canvasRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      console.log("SignatureCanvas: Container dimensions:", rect.width, rect.height);

      if (rect.width < 50) {
        console.log("SignatureCanvas: Container too small, retrying...");
        setTimeout(initCanvas, 200);
        return;
      }

      try {
        const width = Math.floor(rect.width - 4); // Account for border
        const height = 150;

        console.log("SignatureCanvas: Creating canvas with dimensions:", width, height);

        // Set canvas element dimensions BEFORE creating FabricCanvas
        canvasRef.current.width = width;
        canvasRef.current.height = height;

        const fabricCanvas = new FabricCanvas(canvasRef.current, {
          width: width,
          height: height,
          backgroundColor: "#ffffff",
          isDrawingMode: true,
          selection: false,
        });

        console.log("SignatureCanvas: Canvas created, setting up brush...");

        // Set up drawing brush
        const brush = new PencilBrush(fabricCanvas);
        brush.color = "#000000";
        brush.width = 2;
        fabricCanvas.freeDrawingBrush = brush;

        // Listen for drawing
        fabricCanvas.on("path:created", () => {
          console.log("SignatureCanvas: Path created!");
          setHasSignature(true);
        });

        setCanvas(fabricCanvas);
        setIsReady(true);
        console.log("SignatureCanvas: Initialization complete!");
      } catch (err: any) {
        console.error("SignatureCanvas: Error creating canvas:", err);
        setError(err.message || "Failed to initialize signature pad");
      }
    };

    // Small delay to ensure DOM is fully rendered
    const timer = setTimeout(initCanvas, 150);

    return () => {
      clearTimeout(timer);
    };
  }, [canvas]);

  // Notify parent of signature changes
  useEffect(() => {
    onSignatureChange(hasSignature, canvas);
  }, [hasSignature, canvas, onSignatureChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (canvas) {
        console.log("SignatureCanvas: Disposing canvas...");
        canvas.dispose();
      }
    };
  }, [canvas]);

  const clearSignature = useCallback(() => {
    if (canvas) {
      canvas.clear();
      canvas.backgroundColor = "#ffffff";
      canvas.renderAll();
      setHasSignature(false);
      console.log("SignatureCanvas: Cleared");
    }
  }, [canvas]);

  if (error) {
    return (
      <div className="border-2 border-destructive rounded-lg p-4 bg-destructive/10">
        <p className="text-destructive text-sm">Error loading signature pad: {error}</p>
        <p className="text-xs text-muted-foreground mt-2">
          Please try refreshing the page. If the issue persists, try using Chrome or Firefox.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div 
        ref={containerRef}
        className="border-2 border-dashed border-primary/50 rounded-lg bg-white relative"
        style={{ minHeight: "160px" }}
      >
        <canvas 
          ref={canvasRef}
          className="block touch-none"
          style={{ 
            cursor: isReady ? "crosshair" : "wait",
            width: "100%",
            height: "150px",
          }}
        />
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80">
            <p className="text-sm text-muted-foreground">Loading signature pad...</p>
          </div>
        )}
      </div>
      <div className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">
          {hasSignature ? (
            <span className="text-green-600 font-medium">✓ Signature captured - ready to submit</span>
          ) : (
            "Use your mouse or finger to draw your signature above"
          )}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearSignature}
          disabled={!hasSignature}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear
        </Button>
      </div>
    </div>
  );
}
