import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { Cookie, ArrowLeft } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function CookiePolicy() {
  return (
    <>
      <SEO
        title="Cookie Policy | Great Lakes Recovery Solutions"
        description="Information about how Great Lakes Recovery Solutions uses cookies and similar technologies."
        canonical="/legal/cookie-policy"
      />
      
      <div className="min-h-screen bg-gradient-to-b from-background to-accent/5">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <div className="bg-card rounded-lg shadow-lg p-8 border border-border">
            <div className="flex items-center gap-3 mb-6">
              <Cookie className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Cookie Policy</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Introduction</h2>
                <p className="text-muted-foreground leading-relaxed">
                  This Cookie Policy explains how Great Lakes Recovery Solutions ("we", "our", "us") uses cookies and similar technologies to operate our website, authenticate users, secure access to the judgment creditor portal, and improve functionality.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. What Are Cookies?</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Cookies are small text files stored on your device. We use:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><strong>Strictly Necessary Cookies</strong> – login, account session, security.</li>
                  <li><strong>Functional Cookies</strong> – preferences, portal settings.</li>
                  <li><strong>Analytics Cookies</strong> – traffic patterns, system performance.</li>
                  <li><strong>No advertising/marketing cookies are used.</strong></li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. Cookies We Use</h2>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Purpose</TableHead>
                        <TableHead>Required</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">Session Cookie</TableCell>
                        <TableCell>Login/session authentication</TableCell>
                        <TableCell>Yes</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">CSRF Token Cookie</TableCell>
                        <TableCell>Security + form protection</TableCell>
                        <TableCell>Yes</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Portal Preference Cookie</TableCell>
                        <TableCell>Remembers dashboard settings</TableCell>
                        <TableCell>No</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Analytics Cookie</TableCell>
                        <TableCell>Tracks page performance</TableCell>
                        <TableCell>No</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Third-Party Cookies</h2>
                <p className="text-muted-foreground leading-relaxed">We may use:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><strong>Cloudflare</strong> (security)</li>
                  <li><strong>Google Analytics</strong> (performance metrics only, no remarketing)</li>
                  <li><strong>Payment processors</strong> strictly for debtor payments (no cookies for marketing or tracking outside of payment workflow)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Disabling Cookies</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Most browsers allow you to disable cookies. Doing so may break the portal and prevent creditors or debtors from accessing secure features.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  To learn how to manage cookies, visit:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Chrome</a></li>
                  <li><a href="https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Firefox</a></li>
                  <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Safari</a></li>
                  <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Edge</a></li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. Changes</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update this policy periodically. Changes will be reflected on this page with an updated date.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Contact</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For questions about cookies, please contact:
                </p>
                <div className="bg-muted p-4 rounded-lg mt-4">
                  <p className="text-muted-foreground"><strong>Great Lakes Recovery Solutions</strong></p>
                  <p className="text-muted-foreground text-sm mt-2">[Business Address - To Be Added]</p>
                  <p className="text-muted-foreground text-sm">Phone: [To Be Added]</p>
                  <p className="text-muted-foreground text-sm">Email: [To Be Added]</p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
