import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Camera, Car, Home, Briefcase, FileText, MessageSquare, 
  Image as ImageIcon, ZoomIn, Brain, CheckCircle, Clock, AlertCircle,
  Download, ExternalLink
} from "lucide-react";
import { toast } from "sonner";

const CATEGORY_CONFIG = {
  debtor_photo: { label: "Debtor", icon: Camera, color: "bg-blue-100 text-blue-800" },
  vehicle_photo: { label: "Vehicles", icon: Car, color: "bg-green-100 text-green-800" },
  property_photo: { label: "Property", icon: Home, color: "bg-amber-100 text-amber-800" },
  business_materials: { label: "Business", icon: Briefcase, color: "bg-purple-100 text-purple-800" },
  communications: { label: "Communications", icon: MessageSquare, color: "bg-pink-100 text-pink-800" },
  contracts: { label: "Contracts", icon: FileText, color: "bg-indigo-100 text-indigo-800" },
  other_evidence: { label: "Other", icon: ImageIcon, color: "bg-gray-100 text-gray-800" },
} as const;

const ANALYSIS_STATUS_CONFIG = {
  pending: { label: "Pending", icon: Clock, color: "text-yellow-600" },
  analyzing: { label: "Analyzing", icon: Brain, color: "text-blue-600 animate-pulse" },
  completed: { label: "Analyzed", icon: CheckCircle, color: "text-green-600" },
  failed: { label: "Failed", icon: AlertCircle, color: "text-red-600" },
};

interface EvidencePhoto {
  id: string;
  file_name: string;
  file_path: string;
  document_category: string | null;
  document_type: string;
  mime_type: string | null;
  created_at: string;
  analysis_status: string | null;
  photo_metadata: any;
}

interface EvidenceGalleryCardProps {
  caseId: string;
  onAnalyzePhoto?: (photoId: string) => void;
}

export function EvidenceGalleryCard({ caseId, onAnalyzePhoto }: EvidenceGalleryCardProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<EvidencePhoto | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");

  const { data: photos, isLoading, refetch } = useQuery({
    queryKey: ["evidence-photos", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .in("mime_type", ["image/jpeg", "image/png", "image/webp", "image/gif"])
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as EvidencePhoto[];
    },
  });

  const getSignedUrl = async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(filePath, 3600);
    
    if (error) {
      toast.error("Failed to load image");
      return null;
    }
    return data.signedUrl;
  };

  const handleViewPhoto = async (photo: EvidencePhoto) => {
    setSelectedPhoto(photo);
    setLightboxOpen(true);
  };

  const handleDownload = async (photo: EvidencePhoto) => {
    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .download(photo.file_path);
      
      if (error) throw error;
      
      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = photo.file_name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Photo downloaded");
    } catch {
      toast.error("Failed to download photo");
    }
  };

  const handleAnalyze = async (photo: EvidencePhoto) => {
    try {
      toast.info("Starting AI analysis...");
      
      // Get signed URL for the image
      const signedUrl = await getSignedUrl(photo.file_path);
      if (!signedUrl) return;

      // Call the photo analysis edge function
      const { error } = await supabase.functions.invoke("osint-photo-analysis", {
        body: { case_id: caseId, image_url: signedUrl }
      });

      if (error) throw error;

      // Update analysis status
      await supabase
        .from("documents")
        .update({ analysis_status: "completed" })
        .eq("id", photo.id);

      toast.success("Photo analysis complete! Check Intelligence tab for leads.");
      refetch();
      onAnalyzePhoto?.(photo.id);
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze photo");
    }
  };

  // Filter photos by category
  const filteredPhotos = photos?.filter(p => {
    if (activeCategory === "all") return true;
    return (p.document_category || p.document_type) === activeCategory;
  }) || [];

  // Count by category
  const categoryCounts = photos?.reduce((acc, p) => {
    const cat = p.document_category || p.document_type || "other_evidence";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  const totalPhotos = photos?.length || 0;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Camera className="h-4 w-4" />
            Evidence Gallery
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading photos...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Evidence Gallery
              {totalPhotos > 0 && (
                <Badge variant="secondary">{totalPhotos}</Badge>
              )}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {totalPhotos === 0 ? (
            <div className="text-center py-8 border-2 border-dashed rounded-lg">
              <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No photos uploaded yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Photos will appear here when uploaded by creditors
              </p>
            </div>
          ) : (
            <Tabs value={activeCategory} onValueChange={setActiveCategory}>
              <TabsList className="w-full flex flex-wrap h-auto gap-1 mb-4">
                <TabsTrigger value="all" className="text-xs">
                  All ({totalPhotos})
                </TabsTrigger>
                {Object.entries(CATEGORY_CONFIG).map(([key, config]) => {
                  const count = categoryCounts[key] || 0;
                  if (count === 0) return null;
                  const IconComponent = config.icon;
                  return (
                    <TabsTrigger key={key} value={key} className="text-xs">
                      <IconComponent className="h-3 w-3 mr-1" />
                      {config.label} ({count})
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              <TabsContent value={activeCategory} className="mt-0">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {filteredPhotos.map((photo) => {
                    const category = photo.document_category || photo.document_type || "other_evidence";
                    const catConfig = CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG] || CATEGORY_CONFIG.other_evidence;
                    const statusConfig = ANALYSIS_STATUS_CONFIG[photo.analysis_status as keyof typeof ANALYSIS_STATUS_CONFIG] || ANALYSIS_STATUS_CONFIG.pending;
                    const StatusIcon = statusConfig.icon;

                    return (
                      <PhotoThumbnail
                        key={photo.id}
                        photo={photo}
                        catConfig={catConfig}
                        statusConfig={statusConfig}
                        StatusIcon={StatusIcon}
                        onView={() => handleViewPhoto(photo)}
                        onAnalyze={() => handleAnalyze(photo)}
                        onDownload={() => handleDownload(photo)}
                        getSignedUrl={getSignedUrl}
                      />
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedPhoto?.file_name}
              {selectedPhoto?.analysis_status === "completed" && (
                <Badge variant="outline" className="text-green-600">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Analyzed
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          {selectedPhoto && (
            <div className="space-y-4">
              <PhotoLightbox photo={selectedPhoto} getSignedUrl={getSignedUrl} />
              
              {selectedPhoto.photo_metadata && (
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    AI Analysis Results
                  </h4>
                  <ScrollArea className="max-h-[200px]">
                    <pre className="text-xs whitespace-pre-wrap">
                      {JSON.stringify(selectedPhoto.photo_metadata, null, 2)}
                    </pre>
                  </ScrollArea>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => handleDownload(selectedPhoto)}>
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                {selectedPhoto.analysis_status !== "completed" && (
                  <Button onClick={() => handleAnalyze(selectedPhoto)}>
                    <Brain className="h-4 w-4 mr-2" />
                    Analyze with AI
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// Sub-component for photo thumbnail
function PhotoThumbnail({ 
  photo, 
  catConfig, 
  statusConfig, 
  StatusIcon,
  onView, 
  onAnalyze, 
  onDownload,
  getSignedUrl 
}: { 
  photo: EvidencePhoto;
  catConfig: { label: string; icon: any; color: string };
  statusConfig: { label: string; icon: any; color: string };
  StatusIcon: any;
  onView: () => void;
  onAnalyze: () => void;
  onDownload: () => void;
  getSignedUrl: (path: string) => Promise<string | null>;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const CatIcon = catConfig.icon;

  // Load signed URL on mount
  useEffect(() => {
    getSignedUrl(photo.file_path).then(setImageUrl);
  }, [photo.file_path, getSignedUrl]);

  return (
    <div className="relative aspect-square rounded-lg overflow-hidden border bg-muted group">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={photo.file_name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ImageIcon className="h-8 w-8 text-muted-foreground animate-pulse" />
        </div>
      )}
      
      {/* Category badge */}
      <Badge 
        className={`absolute top-1 left-1 text-[10px] ${catConfig.color}`}
      >
        <CatIcon className="h-2.5 w-2.5 mr-1" />
        {catConfig.label}
      </Badge>

      {/* Analysis status */}
      <div className={`absolute top-1 right-1 ${statusConfig.color}`}>
        <StatusIcon className="h-4 w-4" />
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
        <Button size="icon" variant="secondary" className="h-8 w-8" onClick={onView}>
          <ZoomIn className="h-4 w-4" />
        </Button>
        {photo.analysis_status !== "completed" && (
          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={onAnalyze}>
            <Brain className="h-4 w-4" />
          </Button>
        )}
        <Button size="icon" variant="secondary" className="h-8 w-8" onClick={onDownload}>
          <Download className="h-4 w-4" />
        </Button>
      </div>

      {/* File name */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] p-1 truncate">
        {photo.file_name}
      </div>
    </div>
  );
}

// Lightbox image component
function PhotoLightbox({ 
  photo, 
  getSignedUrl 
}: { 
  photo: EvidencePhoto;
  getSignedUrl: (path: string) => Promise<string | null>;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    getSignedUrl(photo.file_path).then(setImageUrl);
  }, [photo.file_path, getSignedUrl]);

  if (!imageUrl) {
    return (
      <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
        <ImageIcon className="h-12 w-12 text-muted-foreground animate-pulse" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={photo.file_name}
      className="w-full max-h-[60vh] object-contain rounded-lg"
    />
  );
}
