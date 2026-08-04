import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Camera, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface DebtorPhotoUploadProps {
  photos: File[];
  onPhotosChange: (photos: File[]) => void;
  maxPhotos?: number;
}

export function DebtorPhotoUpload({ photos, onPhotosChange, maxPhotos = 5 }: DebtorPhotoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (photos.length + files.length > maxPhotos) {
      toast.error(`Maximum ${maxPhotos} photos allowed`);
      return;
    }

    const validFiles = files.filter(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      const maxSize = 10 * 1024 * 1024; // 10MB

      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid file type. Use JPG, PNG, or WEBP.`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name}: File too large. Maximum 10MB.`);
        return false;
      }
      return true;
    });

    onPhotosChange([...photos, ...validFiles]);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Debtor Photos (Optional)
        </CardTitle>
        <CardDescription>
          Upload any photos of the debtor - work photos, social media screenshots, etc.
          Our AI will analyze for employment clues, location data, and identity verification.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handlePhotoSelect}
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
        />

        {/* Photo Grid */}
        {photos.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            {photos.map((photo, index) => (
              <div 
                key={index} 
                className="relative aspect-square rounded-lg overflow-hidden border bg-muted group"
              >
                <img
                  src={URL.createObjectURL(photo)}
                  alt={`Debtor photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removePhoto(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
                <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">
                  {photo.name}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload Button */}
        {photos.length < maxPhotos && (
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {photos.length === 0 ? 'Upload Photos' : `Add More Photos (${photos.length}/${maxPhotos})`}
          </Button>
        )}

        {photos.length === maxPhotos && (
          <p className="text-xs text-muted-foreground text-center">
            Maximum {maxPhotos} photos reached
          </p>
        )}

        <div className="mt-3 p-3 bg-muted/50 rounded-lg">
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
