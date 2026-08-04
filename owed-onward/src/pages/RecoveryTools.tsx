import { Navigation } from "@/components/Navigation";
import Footer from "@/components/Footer";
import { SEO } from "@/components/SEO";
import RecoveryToolsTabs from "@/components/RecoveryToolsTabs";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useTracking } from "@/hooks/useTracking";

export default function RecoveryTools() {
  useTracking("recovery-tools", "general");

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="Recovery Tools | Interest Calculator & Case Assessment"
        description="Calculate your judgment interest and assess your case recovery potential. Free tools to help you understand what you're owed and your chances of successful recovery."
        canonical="/recovery-tools"
      />
      <Navigation />

      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h1 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">
                Evaluate Your Case
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Use our free tools to calculate judgment interest and assess your recovery potential — no obligations.
              </p>
            </div>

            <RecoveryToolsTabs defaultTab="calculator" showFullResults={false} />

            {/* Benefits */}
            <div className="mt-12 grid md:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-foreground">100% Free</h3>
                  <p className="text-sm text-muted-foreground">No cost, no obligations</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-foreground">Instant Results</h3>
                  <p className="text-sm text-muted-foreground">Get answers in seconds</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-foreground">Data Pre-fills</h3>
                  <p className="text-sm text-muted-foreground">Your info carries over to case submission</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="mt-12 text-center p-8 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl border border-primary/20">
              <h2 className="text-2xl font-bold mb-4 text-foreground">Ready to Get Started?</h2>
              <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
                Submit your judgment for a free professional evaluation. No upfront fees — we only get paid when you do.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" asChild>
                  <Link to="/submit-your-case" data-cta-id="cta_tools_submit">
                    Submit Your Case <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/auth" data-cta-id="cta_tools_signup">
                    Create Free Account
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
