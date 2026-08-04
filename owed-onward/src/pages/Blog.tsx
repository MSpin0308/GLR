import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { SEO, organizationSchema, createBreadcrumbSchema } from "@/components/SEO";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";

const Blog = () => {
  const { data: posts, isLoading } = useQuery({
    queryKey: ["published-blog-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const schemas = [
    organizationSchema,
    createBreadcrumbSchema([
      { name: "Home", item: "/", position: 1 },
      { name: "Blog", item: "/blog", position: 2 },
    ]),
  ];

  return (
    <>
      <SEO
        title="Judgment Recovery Blog - Expert Legal Collection Insights"
        description="Expert insights on judgment recovery, debt collection, and legal enforcement strategies. Learn from industry professionals about maximizing judgment collection success."
        canonical="/blog"
        schemas={schemas}
      />
      <Navigation />
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-12">
          <header className="mb-12 text-center">
            <h1 className="text-4xl font-bold mb-4">Judgment Recovery Blog</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Expert insights, strategies, and updates on judgment recovery and debt collection
            </p>
          </header>

          {isLoading ? (
            <div className="text-center py-12">Loading...</div>
          ) : posts?.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No blog posts available yet.</p>
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {posts?.map((post) => (
                <Link key={post.id} to={`/blog/${post.slug}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow">
                    {post.featured_image_url && (
                      <img
                        src={post.featured_image_url}
                        alt={post.title}
                        className="w-full h-48 object-cover rounded-t-lg"
                      />
                    )}
                    <CardHeader>
                      <div className="flex gap-2 mb-2">
                        {post.category && (
                          <Badge variant="secondary">{post.category}</Badge>
                        )}
                      </div>
                      <CardTitle className="line-clamp-2">{post.title}</CardTitle>
                      {post.published_at && (
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(post.published_at), "MMMM d, yyyy")}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground line-clamp-3">
                        {post.excerpt}
                      </p>
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-4">
                          {post.tags.slice(0, 3).map((tag: string) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
        <Footer />
      </div>
    </>
  );
};

export default Blog;
