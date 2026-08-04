import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

interface NavigationProps {
  showActions?: boolean;
}

export function Navigation({ showActions = true }: NavigationProps) {
  return (
    <nav className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/" className="flex items-center gap-4">
            <img 
              src={logo} 
              alt="Great Lakes Recovery Solutions" 
              className="h-14 w-auto md:h-16 lg:h-20"
            />
            <span className="hidden lg:inline-block text-2xl font-bold text-primary">
              Great Lakes Recovery Solutions
            </span>
          </Link>
          {showActions && (
            <div className="flex gap-4">
              <Button variant="ghost" asChild className="hidden md:flex">
                <Link to="/about-us">About</Link>
              </Button>
              <Button variant="ghost" asChild className="hidden md:flex">
                <Link to="/services-overview">Services</Link>
              </Button>
              <Button variant="ghost" asChild className="hidden md:flex">
                <Link to="/industries-we-serve">Industries</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/auth">Sign Up</Link>
              </Button>
              <Button asChild>
                <Link to="/contact-us">Get Started</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
