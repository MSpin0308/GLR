import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

export default function Footer() {
  return (
    <footer className="bg-muted/30 py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Company Info */}
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <img 
                src={logo} 
                alt="Great Lakes Recovery Solutions" 
                className="h-10 w-auto"
              />
            </Link>
            <h3 className="font-bold text-foreground mb-2">Great Lakes Recovery Solutions</h3>
            <p className="text-sm text-muted-foreground">
              Professional judgment enforcement across the Midwest.
            </p>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about-us" className="text-muted-foreground hover:text-foreground">About Us</Link></li>
              <li><Link to="/how-it-works" className="text-muted-foreground hover:text-foreground">How It Works</Link></li>
              <li><Link to="/success-stories" className="text-muted-foreground hover:text-foreground">Success Stories</Link></li>
              <li><Link to="/services-overview" className="text-muted-foreground hover:text-foreground">Our Services</Link></li>
              <li><Link to="/contact-us" className="text-muted-foreground hover:text-foreground">Contact Us</Link></li>
              <li><Link to="/become-a-partner" className="text-muted-foreground hover:text-foreground">Become a Partner</Link></li>
            </ul>
          </div>

          {/* Industries & States */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Industries & States</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/industries-we-serve" className="text-muted-foreground hover:text-foreground">Industries We Serve</Link></li>
              <li><Link to="/michigan-judgment-recovery" className="text-muted-foreground hover:text-foreground">Michigan</Link></li>
              <li><Link to="/indiana-judgment-recovery" className="text-muted-foreground hover:text-foreground">Indiana</Link></li>
              <li><Link to="/illinois-judgment-recovery" className="text-muted-foreground hover:text-foreground">Illinois</Link></li>
              <li><Link to="/wisconsin-judgment-recovery" className="text-muted-foreground hover:text-foreground">Wisconsin</Link></li>
              <li><Link to="/minnesota-judgment-recovery" className="text-muted-foreground hover:text-foreground">Minnesota</Link></li>
            </ul>
          </div>

          {/* Resources & Legal */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Resources</h4>
            <ul className="space-y-2 text-sm mb-4">
              <li><Link to="/recovery-tools" className="text-muted-foreground hover:text-foreground">Recovery Tools</Link></li>
              <li><Link to="/resource-library" className="text-muted-foreground hover:text-foreground">Free Guides & Resources</Link></li>
              <li><Link to="/landlord-judgment-recovery" className="text-muted-foreground hover:text-foreground">Landlord Services</Link></li>
              <li><Link to="/small-business-judgment-recovery" className="text-muted-foreground hover:text-foreground">Business Services</Link></li>
              <li><Link to="/contractor-judgment-recovery" className="text-muted-foreground hover:text-foreground">Contractor Services</Link></li>
            </ul>
            <h4 className="font-semibold text-foreground mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/legal/privacy-policy" className="text-muted-foreground hover:text-foreground">Privacy Policy</Link></li>
              <li><Link to="/legal/terms-of-service" className="text-muted-foreground hover:text-foreground">Terms of Service</Link></li>
              <li><Link to="/legal/cookie-policy" className="text-muted-foreground hover:text-foreground">Cookie Policy</Link></li>
              <li><Link to="/legal/compliance" className="text-muted-foreground hover:text-foreground">Compliance</Link></li>
              <li><Link to="/legal/disclaimers" className="text-muted-foreground hover:text-foreground">Disclaimers</Link></li>
              <li><Link to="/legal/dpa" className="text-muted-foreground hover:text-foreground">Data Processing</Link></li>
            </ul>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="border-t border-border/40 pt-8 pb-6">
          <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="text-center opacity-60">
              <div className="text-xs text-muted-foreground mb-1">BBB Accredited</div>
              <div className="text-sm font-semibold">Coming Soon</div>
            </div>
            <div className="h-8 w-px bg-border/40" />
            <div className="text-center opacity-60">
              <div className="text-xs text-muted-foreground mb-1">Trustpilot Verified</div>
              <div className="text-sm font-semibold">Coming Soon</div>
            </div>
            <div className="h-8 w-px bg-border/40" />
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-1">Licensed & Bonded</div>
              <div className="text-sm font-semibold text-primary">5 Midwest States</div>
            </div>
          </div>
        </div>

        <div className="border-t border-border/40 pt-8 text-center text-sm text-muted-foreground">
          <p>© 2025 Great Lakes Recovery Solutions. Not a law firm. Does not provide legal advice.</p>
        </div>
      </div>
    </footer>
  );
}