import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { MessageSquare, Send, Lock, User, Paperclip, FileText, Download, Eye, X } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Attachment {
  id: string;
  document_id: string;
  file_name: string;
  file_size: number;
  document_type: string;
  created_at: string;
}

interface Comment {
  id: string;
  comment_text: string;
  is_internal: boolean;
  created_at: string;
  updated_at: string;
  user: {
    id: string;
    full_name: string;
    email: string;
  };
  attachments?: Attachment[];
}

interface CaseCommentsProps {
  caseId: string;
  isStaff?: boolean;
}

export default function CaseComments({ caseId, isStaff = false }: CaseCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchComments();
    setupRealtimeSubscription();
    getCurrentUser();
  }, [caseId]);

  useEffect(() => {
    scrollToBottom();
  }, [comments]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id || null);
  };

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from("case_comments")
        .select(`
          id,
          comment_text,
          is_internal,
          created_at,
          updated_at,
          user_id
        `)
        .eq("case_id", caseId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Fetch user profiles for all commenters
      const userIds = [...new Set(data?.map(c => c.user_id) || [])];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);

      const profilesMap = new Map(
        profilesData?.map(p => [p.id, p]) || []
      );

      // Fetch attachments for all comments
      const commentIds = data?.map(c => c.id) || [];
      const { data: attachmentsData } = await supabase
        .from("comment_attachments")
        .select(`
          id,
          comment_id,
          document_id,
          created_at,
          documents (
            file_name,
            file_size,
            document_type
          )
        `)
        .in("comment_id", commentIds);

      const attachmentsMap = new Map<string, Attachment[]>();
      attachmentsData?.forEach((att: any) => {
        if (!attachmentsMap.has(att.comment_id)) {
          attachmentsMap.set(att.comment_id, []);
        }
        attachmentsMap.get(att.comment_id)!.push({
          id: att.id,
          document_id: att.document_id,
          file_name: att.documents?.file_name,
          file_size: att.documents?.file_size,
          document_type: att.documents?.document_type,
          created_at: att.created_at
        });
      });

      const formattedComments = data?.map(comment => ({
        ...comment,
        user: {
          id: comment.user_id,
          full_name: profilesMap.get(comment.user_id)?.full_name || "Unknown User",
          email: profilesMap.get(comment.user_id)?.email || ""
        },
        attachments: attachmentsMap.get(comment.id) || []
      })) || [];

      setComments(formattedComments);
    } catch (error: any) {
      console.error("Error fetching comments:", error);
      toast.error("Failed to load comments");
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel(`case-comments-${caseId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'case_comments',
          filter: `case_id=eq.${caseId}`
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Validate files
    const validFiles = files.filter(file => {
      const maxSize = 20 * 1024 * 1024; // 20MB
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (file.size > maxSize) {
        toast.error(`${file.name} is too large. Max size is 20MB.`);
        return false;
      }
      
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name} is not a supported file type.`);
        return false;
      }
      
      return true;
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() && selectedFiles.length === 0) return;

    setSubmitting(true);
    setUploading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get case organization_id
      const { data: caseData } = await supabase
        .from("cases")
        .select("organization_id")
        .eq("id", caseId)
        .single();

      if (!caseData) throw new Error("Case not found");

      // Create comment
      const { data: commentData, error: commentError } = await supabase
        .from("case_comments")
        .insert({
          case_id: caseId,
          user_id: user.id,
          comment_text: newComment.trim() || "(File attachment)",
          is_internal: isStaff ? isInternal : false
        })
        .select()
        .single();

      if (commentError) throw commentError;

      // Upload files if any
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          // Upload to storage
          const fileExt = file.name.split('.').pop();
          const fileName = `${caseId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(fileName, file);

          if (uploadError) throw uploadError;

          // Create document record
          const { data: documentData, error: docError } = await supabase
            .from('documents')
            .insert({
              case_id: caseId,
              organization_id: caseData.organization_id,
              document_type: 'correspondence',
              file_name: file.name,
              file_path: fileName,
              file_size: file.size,
              mime_type: file.type,
              uploaded_by: user.id,
              generation_method: 'manual'
            })
            .select()
            .single();

          if (docError) throw docError;

          // Link document to comment
          const { error: attachError } = await supabase
            .from('comment_attachments')
            .insert({
              comment_id: commentData.id,
              document_id: documentData.id
            });

          if (attachError) throw attachError;
        }
      }

      // Get user profile for notification
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();

      // Send email notification
      try {
        await supabase.functions.invoke("send-case-notification", {
          body: {
            case_id: caseId,
            comment_text: newComment.trim() || "(File attachment)",
            commenter_name: userProfile?.full_name || "User",
            is_internal: isStaff ? isInternal : false,
            commenter_is_staff: isStaff,
          },
        });
      } catch (notifyError) {
        console.warn("Failed to send notification email:", notifyError);
        // Don't fail the comment submission if notification fails
      }

      setNewComment("");
      setIsInternal(false);
      setSelectedFiles([]);
      toast.success("Comment added");
    } catch (error: any) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  const handleDownloadAttachment = async (documentId: string, fileName: string) => {
    try {
      const { data: docData } = await supabase
        .from('documents')
        .select('file_path')
        .eq('id', documentId)
        .single();

      if (!docData) throw new Error('Document not found');

      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(docData.file_path, 3600);

      if (error) throw error;

      window.open(data.signedUrl, '_blank');
    } catch (error: any) {
      console.error('Error downloading attachment:', error);
      toast.error('Failed to download attachment');
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <CardTitle>Case Discussion</CardTitle>
          <Badge variant="secondary">{comments.length}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {isStaff 
            ? "Communicate with the creditor about this case" 
            : "Ask questions or provide additional information to staff"}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comments List */}
        <ScrollArea className="h-[400px] pr-4" ref={scrollRef}>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No comments yet</p>
              <p className="text-sm mt-2">Start the conversation</p>
            </div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => {
                const isOwnComment = comment.user.id === currentUserId;
                return (
                  <div
                    key={comment.id}
                    className={`flex gap-3 ${isOwnComment ? 'flex-row-reverse' : ''}`}
                  >
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                    </div>
                    <div className={`flex-1 space-y-1 ${isOwnComment ? 'items-end' : ''}`}>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-medium ${isOwnComment ? 'text-right' : ''}`}>
                          {isOwnComment ? 'You' : comment.user.full_name}
                        </p>
                        {comment.is_internal && (
                          <Badge variant="secondary" className="text-xs">
                            <Lock className="h-3 w-3 mr-1" />
                            Internal
                          </Badge>
                        )}
                      </div>
                      <div className="flex-1 max-w-[80%]">
                        <div
                          className={`p-3 rounded-lg ${
                            isOwnComment
                              ? 'bg-primary text-primary-foreground ml-auto'
                              : comment.is_internal
                              ? 'bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700'
                              : 'bg-muted'
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {comment.comment_text}
                          </p>
                        </div>
                        
                        {/* Attachments */}
                        {comment.attachments && comment.attachments.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {comment.attachments.map((attachment) => (
                              <div
                                key={attachment.id}
                                className={`flex items-center gap-2 p-2 rounded border ${
                                  isOwnComment
                                    ? 'bg-primary/10 border-primary/20'
                                    : 'bg-muted/50 border-border'
                                }`}
                              >
                                <FileText className="h-4 w-4 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium truncate">
                                    {attachment.file_name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {(attachment.file_size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 w-7 p-0"
                                  onClick={() => handleDownloadAttachment(attachment.document_id, attachment.file_name)}
                                >
                                  <Download className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatTimestamp(comment.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* New Comment Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Type your message..."
            rows={3}
            maxLength={2000}
            disabled={submitting}
          />
          
          {/* Selected Files */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              {selectedFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-muted rounded border">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0"
                    onClick={() => removeFile(index)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {isStaff && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="internal"
                    checked={isInternal}
                    onCheckedChange={(checked) => setIsInternal(checked as boolean)}
                  />
                  <Label htmlFor="internal" className="text-sm cursor-pointer">
                    <div className="flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Internal note (staff only)
                    </div>
                  </Label>
                </div>
              )}
              <Input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
                id="comment-file-upload"
              />
              <Label htmlFor="comment-file-upload" className="cursor-pointer">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  asChild
                  disabled={submitting}
                >
                  <span>
                    <Paperclip className="h-4 w-4 mr-2" />
                    Attach Files
                  </span>
                </Button>
              </Label>
              <span className="text-xs text-muted-foreground">
                {newComment.length}/2000
              </span>
            </div>
            <Button type="submit" disabled={(!newComment.trim() && selectedFiles.length === 0) || submitting}>
              <Send className="h-4 w-4 mr-2" />
              {uploading ? "Uploading..." : submitting ? "Sending..." : "Send"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
