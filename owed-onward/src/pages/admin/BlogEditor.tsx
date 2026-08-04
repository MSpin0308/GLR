import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BlogEditor = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    featured_image_url: "",
    status: "draft",
    seo_title: "",
    seo_description: "",
    seo_keywords: "",
    category: "",
    tags: "",
  });

  const [aiPrompt, setAiPrompt] = useState({
    topic: "",
    keywords: "",
    tone: "professional",
    length: "medium",
  });

  const { data: post } = useQuery({
    queryKey: ["blog-post", postId],
    queryFn: async () => {
      if (!postId || postId === "new") return null;
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("id", postId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!postId && postId !== "new",
  });

  useEffect(() => {
    if (post) {
      setFormData({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || "",
        content: post.content,
        featured_image_url: post.featured_image_url || "",
        status: post.status,
        seo_title: post.seo_title || "",
        seo_description: post.seo_description || "",
        seo_keywords: post.seo_keywords?.join(", ") || "",
        category: post.category || "",
        tags: post.tags?.join(", ") || "",
      });
    }
  }, [post]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  const handleTitleChange = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      title,
      slug: generateSlug(title),
    }));
  };

  const generateContent = async () => {
    if (!aiPrompt.topic) {
      toast({
        title: "Topic required",
        description: "Please enter a topic for AI generation",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "generate-blog-content",
        {
          body: {
            topic: aiPrompt.topic,
            keywords: aiPrompt.keywords.split(",").map((k) => k.trim()).filter(Boolean),
            tone: aiPrompt.tone,
            length: aiPrompt.length,
          },
        }
      );

      if (error) throw error;

      setFormData((prev) => ({
        ...prev,
        title: data.suggestedTitle || aiPrompt.topic,
        slug: generateSlug(data.suggestedTitle || aiPrompt.topic),
        content: data.content,
        seo_title: data.suggestedTitle || aiPrompt.topic,
        seo_description: data.suggestedDescription || "",
        seo_keywords: data.suggestedKeywords?.join(", ") || "",
      }));

      toast({ title: "Content generated successfully!" });
    } catch (error: any) {
      toast({
        title: "Error generating content",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const postData = {
        title: formData.title,
        slug: formData.slug,
        excerpt: formData.excerpt,
        content: formData.content,
        featured_image_url: formData.featured_image_url || null,
        status: formData.status,
        seo_title: formData.seo_title,
        seo_description: formData.seo_description,
        seo_keywords: formData.seo_keywords.split(",").map((k) => k.trim()).filter(Boolean),
        category: formData.category || null,
        tags: formData.tags.split(",").map((t) => t.trim()).filter(Boolean),
        author_id: user?.id,
        published_at: formData.status === "published" && !post?.published_at 
          ? new Date().toISOString() 
          : post?.published_at,
      };

      if (postId && postId !== "new") {
        const { error } = await supabase
          .from("blog_posts")
          .update(postData)
          .eq("id", postId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blog_posts").insert([postData]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blog-posts"] });
      toast({ title: "Blog post saved successfully" });
      navigate("/admin/blog");
    },
    onError: (error: any) => {
      toast({
        title: "Error saving blog post",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">
          {postId === "new" ? "New Blog Post" : "Edit Blog Post"}
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/admin/blog")}>
            Cancel
          </Button>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            AI Content Generator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Topic</Label>
              <Input
                placeholder="e.g., How to Collect on a Judgment in Michigan"
                value={aiPrompt.topic}
                onChange={(e) =>
                  setAiPrompt((prev) => ({ ...prev, topic: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Keywords (comma-separated)</Label>
              <Input
                placeholder="judgment recovery, wage garnishment"
                value={aiPrompt.keywords}
                onChange={(e) =>
                  setAiPrompt((prev) => ({ ...prev, keywords: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Tone</Label>
              <Select
                value={aiPrompt.tone}
                onValueChange={(value) =>
                  setAiPrompt((prev) => ({ ...prev, tone: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="conversational">Conversational</SelectItem>
                  <SelectItem value="authoritative">Authoritative</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Length</Label>
              <Select
                value={aiPrompt.length}
                onValueChange={(value) =>
                  setAiPrompt((prev) => ({ ...prev, length: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Short (500-800 words)</SelectItem>
                  <SelectItem value="medium">Medium (1000-1500 words)</SelectItem>
                  <SelectItem value="long">Long (2000-3000 words)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={generateContent} disabled={isGenerating}>
            {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Sparkles className="mr-2 h-4 w-4" />
            Generate Content
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        <div>
          <Label>Title</Label>
          <Input
            value={formData.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Blog post title"
          />
        </div>

        <div>
          <Label>Slug</Label>
          <Input
            value={formData.slug}
            onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
            placeholder="url-friendly-slug"
          />
        </div>

        <div>
          <Label>Excerpt</Label>
          <Textarea
            value={formData.excerpt}
            onChange={(e) => setFormData((prev) => ({ ...prev, excerpt: e.target.value }))}
            placeholder="Brief summary of the post"
            rows={3}
          />
        </div>

        <div>
          <Label>Content (Markdown supported)</Label>
          <Textarea
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
            placeholder="Write your blog content here..."
            rows={20}
            className="font-mono"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Category</Label>
            <Input
              value={formData.category}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, category: e.target.value }))
              }
              placeholder="e.g., Legal Tips"
            />
          </div>
          <div>
            <Label>Tags (comma-separated)</Label>
            <Input
              value={formData.tags}
              onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
              placeholder="judgment, recovery, michigan"
            />
          </div>
        </div>

        <div>
          <Label>Featured Image URL</Label>
          <Input
            value={formData.featured_image_url}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, featured_image_url: e.target.value }))
            }
            placeholder="https://example.com/image.jpg"
          />
        </div>

        <div>
          <Label>Status</Label>
          <Select
            value={formData.status}
            onValueChange={(value) =>
              setFormData((prev) => ({ ...prev, status: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <h3 className="text-xl font-semibold mt-6">SEO Settings</h3>

        <div>
          <Label>SEO Title</Label>
          <Input
            value={formData.seo_title}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, seo_title: e.target.value }))
            }
            placeholder="Optimized title for search engines (60 chars)"
            maxLength={60}
          />
        </div>

        <div>
          <Label>SEO Description</Label>
          <Textarea
            value={formData.seo_description}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, seo_description: e.target.value }))
            }
            placeholder="Meta description for search engines (160 chars)"
            rows={3}
            maxLength={160}
          />
        </div>

        <div>
          <Label>SEO Keywords</Label>
          <Input
            value={formData.seo_keywords}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, seo_keywords: e.target.value }))
            }
            placeholder="keyword1, keyword2, keyword3"
          />
        </div>
      </div>
    </div>
  );
};

export default BlogEditor;
