import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Upload, X, Image as ImageIcon, Car, Home, Briefcase, FileText, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const PHOTO_CATEGORIES = [
  { value: "debtor_photo", label: "Debtor Photo", icon: Camera, description: "Photos of the debtor" },
  { value: "vehicle_photo", label: "Vehicle Photo", icon: Car, description: "Vehicle images for asset identification" },
  { value: "property_photo", label: "Property Photo", icon: Home, description: "Real estate or property images" },
  { value: "business_materials", label: "Business Materials", icon: Briefcase, description: "Logos, business cards, screenshots" },
  { value: "communications", label: "Communications", icon: MessageSquare, description: "Letters, emails, messages" },
  { value: "contracts", label: "Contracts/Documents", icon: FileText, description: "Contracts, applications, signatures" },
  { value: "other_evidence", label: "Other Evidence", icon: ImageIcon, description: "Any other relevant evidence" },
] as const;

export type PhotoCategory = typeof PHOTO_CATEGORIES[number]['value'];

export interface CategorizedPhoto {
  file: File;
  category: PhotoCategory;
  preview: string;
}

interface CategorizedPhotoUploadProps {
  photos: CategorizedPhoto[];
  onPhotosChange: (photos: CategorizedPhoto[]) => void;
  maxPhotos?: number;
  compact?: boolean;
}

export function CategorizedPhotoUpload({ 
  photos, 
  onPhotosChange, 
  maxPhotos = 10,
  compact = false 
}: CategorizedPhotoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<PhotoCategory>("debtor_photo");

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (photos.length + files.length > maxPhotos) {
      toast.error(`Maximum ${maxPhotos} photos allowed`);
      return;
    }

    const validFiles: CategorizedPhoto[] = [];
    
    files.forEach(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      const maxSize = 10 * 1024 * 1024; // 10MB

      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid file type. Use JPG, PNG, or WEBP.`);
        return;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name}: File too large. Maximum 10MB.`);
        return;
      }
      
      validFiles.push({
        file,
        category: selectedCategory,
        preview: URL.createObjectURL(file)
      });
    });

    onPhotosChange([...photos, ...validFiles]);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    const photo = photos[index];
    URL.revokeObjectURL(photo.preview);
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  const updatePhotoCategory = (index: number, category: PhotoCategory) => {
    onPhotosChange(photos.map((photo, i) => 
      i === index ? { ...photo, category } : photo
    ));
  };

  const getCategoryIcon = (category: PhotoCategory) => {
    const cat = PHOTO_CATEGORIES.find(c => c.value === category);
    return cat ? cat.icon : ImageIcon;
  };

  const getCategoryLabel = (category: PhotoCategory) => {
    const cat = PHOTO_CATEGORIES.find(c => c.value === category);
    return cat?.label || category;
  };

  // Group photos by category for display
  const photosByCategory = PHOTO_CATEGORIES.reduce((acc, cat) => {
    acc[cat.value] = photos.filter(p => p.category === cat.value);
    return acc;
  }, {} as Record<PhotoCategory, CategorizedPhoto[]>);

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Evidence Photos ({photos.length}/{maxPhotos})</span>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handlePhotoSelect}
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
        />

        {/* Category selector + upload */}
        <div className="flex gap-2">
          <Select value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as PhotoCategory)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {PHOTO_CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>
                  <div className="flex items-center gap-2">
                    <cat.icon className="h-3 w-3" />
                    {cat.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= maxPhotos}
          >
            <Upload className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>

        {/* Compact photo grid */}
        {photos.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {photos.map((photo, index) => {
              const IconComponent = getCategoryIcon(photo.category);
              return (
                <div 
                  key={index} 
                  className="relative aspect-square rounded-md overflow-hidden border bg-muted group"
                >
                  <img
                    src={photo.preview}
                    alt={`Photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <Badge 
                    variant="secondary" 
                    className="absolute bottom-0 left-0 right-0 text-[10px] rounded-none justify-center"
                  >
                    <IconComponent className="h-2.5 w-2.5 mr-1" />
                    {getCategoryLabel(photo.category).split(' ')[0]}
                  </Badge>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-0.5 right-0.5 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => removePhoto(index)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Evidence Photos & Documents
        </CardTitle>
        <CardDescription>
          Upload categorized photos and evidence. Our AI will analyze for employment clues, location data, and asset identification.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handlePhotoSelect}
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
        />

        {/* Category selector + upload button */}
        <div className="flex flex-wrap gap-2">
          <Select value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as PhotoCategory)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {PHOTO_CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>
                  <div className="flex items-center gap-2">
                    <cat.icon className="h-4 w-4" />
                    {cat.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= maxPhotos}
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Photos
          </Button>
        </div>

        {/* Photo grid grouped by category */}
        {photos.length > 0 && (
          <div className="space-y-4">
            {PHOTO_CATEGORIES.map(cat => {
              const catPhotos = photosByCategory[cat.value];
              if (catPhotos.length === 0) return null;
              
              return (
                <div key={cat.value} className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <cat.icon className="h-4 w-4" />
                    {cat.label} ({catPhotos.length})
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {catPhotos.map((photo, idx) => {
                      const globalIndex = photos.findIndex(p => p === photo);
                      return (
                        <div 
                          key={idx} 
                          className="relative aspect-square rounded-lg overflow-hidden border bg-muted group"
                        >
                          <img
                            src={photo.preview}
                            alt={`${cat.label} ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removePhoto(globalIndex)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                          <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">
                            {photo.file.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {photos.length === 0 && (
          <div className="text-center py-6 border-2 border-dashed rounded-lg">
            <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No photos uploaded yet</p>
          </div>
        )}

        {photos.length >= maxPhotos && (
          <p className="text-xs text-muted-foreground text-center">
            Maximum {maxPhotos} photos reached
          </p>
        )}

        <div className="p-3 bg-muted/50 rounded-lg">
          <div className="flex items-start gap-2">
            <ImageIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium mb-1">Photo Analysis Tips:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Work photos may reveal employer information</li>
                <li>Vehicle photos help with asset identification</li>
                <li>Location photos can verify addresses</li>
                <li>Social media screenshots preserve evidence</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
