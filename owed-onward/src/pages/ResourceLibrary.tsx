import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Download, 
  FileText, 
  CheckCircle2,
  X
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { SEO } from "@/components/SEO";
import { useTracking } from "@/hooks/useTracking";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  pages: number;
  downloadUrl: string;
  thumbnail: string;
  topics: string[];
}

const resources: Resource[] = [
  {
    id: "landlord-guide-mi",
    title: "The Landlord's Guide to Judgment Enforcement in Michigan",
    description: "Complete 8-page guide covering Michigan-specific enforcement processes, timelines, garnishment limits, and debtor tactics.",
    category: "State Guides",
    pages: 8,
    downloadUrl: "/resources/landlord-guide-michigan.pdf",
    thumbnail: "📄",
    topics: ["Eviction judgments", "Wage garnishment", "Asset discovery", "Timelines"]
  },
  {
    id: "landlord-guide-in",
    title: "The Landlord's Guide to Judgment Enforcement in Indiana",
    description: "Indiana-specific enforcement guide with court procedures, interest rates, and collection best practices.",
    category: "State Guides",
    pages: 8,
    downloadUrl: "/resources/landlord-guide-indiana.pdf",
    thumbnail: "📄",
    topics: ["Indiana law", "Property liens", "Garnishment caps", "Court filings"]
  },
  {
    id: "landlord-guide-il",
    title: "The Landlord's Guide to Judgment Enforcement in Illinois",
    description: "Illinois judgment enforcement tactics, Cook County procedures, and debtor location strategies.",
    category: "State Guides",
    pages: 8,
    downloadUrl: "/resources/landlord-guide-illinois.pdf",
    thumbnail: "📄",
    topics: ["Illinois procedures", "Cook County", "Skip tracing", "Interest calculations"]
  },
  {
    id: "landlord-guide-wi",
    title: "The Landlord's Guide to Judgment Enforcement in Wisconsin",
    description: "Wisconsin enforcement playbook with state-specific garnishment rules and collection timelines.",
    category: "State Guides",
    pages: 8,
    downloadUrl: "/resources/landlord-guide-wisconsin.pdf",
    thumbnail: "📄",
    topics: ["Wisconsin law", "Bank levies", "Wage garnishment", "Exemptions"]
  },
  {
    id: "landlord-guide-mn",
    title: "The Landlord's Guide to Judgment Enforcement in Minnesota",
    description: "Minnesota judgment recovery guide with Hennepin County specifics and enforcement strategies.",
    category: "State Guides",
    pages: 8,
    downloadUrl: "/resources/landlord-guide-minnesota.pdf",
    thumbnail: "📄",
    topics: ["Minnesota procedures", "Exemptions", "Levy processes", "Court requirements"]
  },
  {
    id: "small-business-playbook",
    title: "Small Business Judgment Recovery Playbook",
    description: "10-page comprehensive guide for business owners: when to pursue a judgment, asset discovery techniques, ROI calculations, and protection strategies.",
    category: "Industry Guides",
    pages: 10,
    downloadUrl: "/resources/small-business-playbook.pdf",
    thumbnail: "💼",
    topics: ["ROI analysis", "Asset discovery", "Cost-benefit", "Sample demand letter"]
  },
  {
    id: "contractor-toolkit",
    title: "Contractor's Collection Toolkit",
    description: "Specialized guide for contractors covering mechanic's liens vs. judgments, cross-state projects, and enforcement ROI calculations.",
    category: "Industry Guides",
    pages: 9,
    downloadUrl: "/resources/contractor-toolkit.pdf",
    thumbnail: "🔨",
    topics: ["Mechanic's liens", "Multi-state projects", "Priority claims", "Payment strategies"]
  },
  {
    id: "interest-comparison",
    title: "Understanding Judgment Interest: State-by-State Comparison",
    description: "Complete breakdown of interest rates across MI, IN, IL, WI, MN with calculation examples and compounding rules.",
    category: "Reference",
    pages: 6,
    downloadUrl: "/resources/judgment-interest-guide.pdf",
    thumbnail: "📊",
    topics: ["Interest rates", "Compounding", "Calculation methods", "State comparison"]
  },
  {
    id: "skip-tracing-primer",
    title: "The Debtor Disappeared: Now What? A Skip-Tracing Primer",
    description: "Free skip-tracing methods, public records access, information requirements, and when to hire a professional.",
    category: "Tactics",
    pages: 7,
    downloadUrl: "/resources/skip-tracing-primer.pdf",
    thumbnail: "🔍",
    topics: ["Locate debtors", "Public records", "Free tools", "Professional services"]
  }
];

export default function ResourceLibrary() {
  const { trackCTA } = useTracking("resource_library", "general");
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filter, setFilter] = useState<string>("All");

  const categories = ["All", "State Guides", "Industry Guides", "Reference", "Tactics"];
  
  const filteredResources = filter === "All" 
    ? resources 
    : resources.filter(r => r.category === filter);

  const handleDownload = async () => {
    if (!selectedResource || !email) {
      toast.error("Please enter your email address");
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Track the download
      const { data: attributionData } = await supabase.functions.invoke('submit-lead', {
        body: {
          full_name: "Resource Download",
          email,
          phone: "",
          judgment_amount: null,
          state: null,
          case_details: `Downloaded: ${selectedResource.title}`,
          page_path: window.location.pathname,
        }
      });

      // Store download record
      await supabase.from('resource_downloads').insert({
        resource_name: selectedResource.title,
        email,
        session_id: localStorage.getItem('session_id'),
        page_path: window.location.pathname
      });

      toast.success("Resource ready! Check your email.", {
        description: `We've sent ${selectedResource.title} to ${email}`
      });

      // Simulate download (in production, this would trigger actual PDF download)
      console.log(`Downloading: ${selectedResource.downloadUrl}`);
      
      setSelectedResource(null);
      setEmail("");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="Free Judgment Recovery Resources | Guides & Toolkits"
        description="Download free guides on judgment enforcement, skip tracing, interest calculations, and state-specific recovery strategies. No strings attached."
        canonical="/resource-library"
      />
      <Navigation />

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              <FileText className="w-4 h-4 mr-2" />
              Free Resources
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
              Free Judgment Recovery Resources
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Download comprehensive guides, toolkits, and reference materials to help you understand judgment enforcement and maximize your recovery success.
            </p>
            <div className="flex flex-wrap gap-4 justify-center items-center text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span>No cost, ever</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span>Instantly downloadable</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span>State-specific content</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Categories */}
      <section className="py-8 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-3 justify-center">
            {categories.map((category) => (
              <Button
                key={category}
                variant={filter === category ? "default" : "outline"}
                onClick={() => setFilter(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Resource Grid */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResources.map((resource) => (
                <Card key={resource.id} className="group hover:shadow-lg transition-shadow">
                  <CardContent className="pt-6">
                    <div className="text-5xl mb-4">{resource.thumbnail}</div>
                    <Badge variant="secondary" className="mb-3">{resource.category}</Badge>
                    <h3 className="font-bold text-lg mb-2 text-foreground group-hover:text-primary transition-colors">
                      {resource.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {resource.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {resource.topics.slice(0, 3).map((topic, idx) => (
                        <span key={idx} className="text-xs bg-muted px-2 py-1 rounded">
                          {topic}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-border/40">
                      <span className="text-sm text-muted-foreground">{resource.pages} pages</span>
                      <Button 
                        size="sm"
                        onClick={() => {
                          setSelectedResource(resource);
                          trackCTA(`resource_download_${resource.id}`);
                        }}
                        data-cta-id={`cta_resource_${resource.id}`}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Download Modal */}
      <Dialog open={!!selectedResource} onOpenChange={() => setSelectedResource(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Download {selectedResource?.title}</DialogTitle>
            <DialogDescription>
              Enter your email to receive this free resource. We'll send it to you instantly.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input 
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleDownload();
                }}
              />
            </div>
            <div className="text-sm text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 inline mr-2 text-accent" />
              No spam. Unsubscribe anytime.
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={handleDownload} 
                disabled={isSubmitting}
                className="flex-1"
              >
                {isSubmitting ? "Sending..." : "Send Me This Resource"}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setSelectedResource(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">
              Need Help With Your Specific Case?
            </h2>
            <p className="text-xl mb-8 text-primary-foreground/90">
              Our team can provide personalized guidance and handle enforcement for you — no upfront costs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" asChild>
                <Link to="/submit-your-case">Get Free Case Evaluation</Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" asChild>
                <Link to="/contact-us">Talk to Our Team</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
