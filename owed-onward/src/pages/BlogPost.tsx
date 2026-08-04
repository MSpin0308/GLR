import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { SEO, organizationSchema, createBreadcrumbSchema } from "@/components/SEO";
import { sanitizeHtml } from "@/lib/utils";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";

const BlogPost = () => {
  const { slug } = useParams();

  const { data: post, isLoading } = useQuery({
    queryKey: ["blog-post", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const incrementViewMutation = useMutation({
    mutationFn: async (postId: string) => {
      // Use the database function to increment view count
      const { error } = await supabase.rpc('increment_view_count', {
        post_id: postId
      });
      if (error) console.error('Error incrementing view count:', error);
    },
  });

  useEffect(() => {
    if (post?.id) {
      incrementViewMutation.mutate(post.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.id]);

  if (isLoading) {
    return <div className="container mx-auto p-12 text-center">Loading...</div>;
  }

  if (!post) {
    return <div className="container mx-auto p-12 text-center">Post not found</div>;
  }

  const schemas = [
    organizationSchema,
    createBreadcrumbSchema([
      { name: "Home", item: "/", position: 1 },
      { name: "Blog", item: "/blog", position: 2 },
      { name: post.title, item: `/blog/${post.slug}`, position: 3 },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.excerpt || post.seo_description,
      image: post.featured_image_url,
      datePublished: post.published_at,
      dateModified: post.updated_at,
      author: {
        "@type": "Organization",
        name: "Great Lakes Recovery Solutions",
      },
      publisher: {
        "@type": "Organization",
        name: "Great Lakes Recovery Solutions",
        logo: {
          "@type": "ImageObject",
          url: "https://www.judgmentrecoveryservices.com/assets/logo.png",
        },
      },
    },
  ];

  return (
    <>
      <SEO
        title={post.seo_title || post.title}
        description={post.seo_description || post.excerpt || ""}
        canonical={`/blog/${post.slug}`}
        ogImage={post.featured_image_url}
        schemas={schemas}
      />
      <Navigation />
      <div className="min-h-screen bg-background">
        <article className="container mx-auto px-4 py-12 max-w-4xl">
          {post.featured_image_url && (
            <img
              src={post.featured_image_url}
              alt={post.title}
              className="w-full h-96 object-cover rounded-lg mb-8"
            />
          )}

          <header className="mb-8">
            {post.category && (
              <Badge variant="secondary" className="mb-4">
                {post.category}
              </Badge>
            )}
            <h1 className="text-4xl font-bold mb-4">{post.title}</h1>
            <div className="flex items-center gap-4 text-muted-foreground">
              {post.published_at && (
                <time dateTime={post.published_at}>
                  {format(new Date(post.published_at), "MMMM d, yyyy")}
                </time>
              )}
              <span>•</span>
              <span>{post.view_count} views</span>
            </div>
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {post.tags.map((tag: string) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </header>

          <div 
            className="prose prose-lg max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content.replace(/\n/g, '<br />')) }}
          />
        </article>
        <Footer />
      </div>
    </>
  );
};

export default BlogPost;
