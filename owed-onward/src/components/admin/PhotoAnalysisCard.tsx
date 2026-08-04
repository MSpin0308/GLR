import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera, Upload, Loader2, Image as ImageIcon, Link as LinkIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PhotoAnalysisCardProps {
  caseId: string;
  onAnalysisComplete?: () => void;
}

export function PhotoAnalysisCard({ caseId, onAnalysisComplete }: PhotoAnalysisCardProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async (imageData: { image_url?: string; image_base64?: string }) => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('osint-photo-analysis', {
        body: {
          case_id: caseId,
          ...imageData
        }
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Photo analyzed! Generated ${data.leads_generated} leads`, {
          description: `Confidence: ${Math.round((data.analysis.confidence || 0) * 100)}%`
        });
        onAnalysisComplete?.();
      } else {
        toast.error("Analysis failed", {
          description: data.error || "Unknown error"
        });
      }
    } catch (error: any) {
      console.error('Photo analysis error:', error);
      toast.error("Failed to analyze photo", {
        description: error.message
      });
    } finally {
      setIsAnalyzing(false);
      setPreviewUrl(null);
      setSelectedFile(null);
      setImageUrl("");
    }
  };

  const handleAnalyzeFromUrl = async () => {
    if (!imageUrl.trim()) {
      toast.error("Please enter an image URL");
      return;
    }

    if (!imageUrl.match(/^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i)) {
      toast.warning("URL should point to an image file (jpg, png, gif, webp)");
    }

    await analyzeImage({ image_url: imageUrl });
  };

  const handleAnalyzeFromFile = async () => {
    if (!selectedFile) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(',')[1];
      await analyzeImage({ image_base64: base64 });
    };
    reader.readAsDataURL(selectedFile);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-primary" />
          <CardTitle>Photo Analysis (AI Vision)</CardTitle>
        </div>
        <CardDescription>
          Upload or link to photos to extract employment, address, and asset intelligence using AI vision analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <ImageIcon className="h-4 w-4" />
          <AlertDescription>
            <strong>What we can find:</strong> Business names on signs/uniforms, license plates, addresses from street signs, 
            landmarks, vehicle details, workplace indicators, and more. Cost: $5 per photo analyzed.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="url" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url" disabled={isAnalyzing}>
              <LinkIcon className="h-4 w-4 mr-2" />
              From URL
            </TabsTrigger>
            <TabsTrigger value="upload" disabled={isAnalyzing}>
              <Upload className="h-4 w-4 mr-2" />
              Upload File
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="image-url">Image URL</Label>
              <Input
                id="image-url"
                type="url"
                placeholder="https://example.com/photo.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                disabled={isAnalyzing}
              />
              <p className="text-xs text-muted-foreground">
                Enter a direct link to an image (e.g., from social media, public records, Google Images)
              </p>
            </div>
            <Button
              onClick={handleAnalyzeFromUrl}
              disabled={isAnalyzing || !imageUrl.trim()}
              className="w-full"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing Photo...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 mr-2" />
                  Analyze Image
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="image-file">Upload Image</Label>
              <Input
                id="image-file"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={isAnalyzing}
              />
              <p className="text-xs text-muted-foreground">
                Max 5MB. Supported: JPG, PNG, GIF, WebP
              </p>
            </div>

            {previewUrl && (
              <div className="rounded-lg border p-2">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-48 mx-auto rounded"
                />
              </div>
            )}

            <Button
              onClick={handleAnalyzeFromFile}
              disabled={isAnalyzing || !selectedFile}
              className="w-full"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing Photo...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 mr-2" />
                  Analyze Image
                </>
              )}
            </Button>
          </TabsContent>
        </Tabs>

        <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
          <p><strong>Common Sources:</strong></p>
          <ul className="list-disc list-inside pl-2 space-y-1">
            <li>Social media profile pictures (Facebook, LinkedIn, Instagram)</li>
            <li>Business reviews with photos (Google, Yelp)</li>
            <li>Real estate listings</li>
            <li>Court/arrest records with photos</li>
            <li>News articles or press releases</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
