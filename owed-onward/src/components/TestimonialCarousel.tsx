import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Testimonial {
  id: string;
  client_initial: string;
  industry: string;
  state: string;
  quote: string;
  rating: number;
  case_amount: number;
  recovery_amount: number;
}

export default function TestimonialCarousel() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchTestimonials = async () => {
      const { data } = await supabase
        .from('testimonials')
        .select('*')
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(6);
      
      if (data) {
        setTestimonials(data);
      }
    };

    fetchTestimonials();
  }, []);

  useEffect(() => {
    if (testimonials.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 3) % testimonials.length);
    }, 8000);

    return () => clearInterval(interval);
  }, [testimonials.length]);

  if (testimonials.length === 0) return null;

  const visibleTestimonials = [
    testimonials[currentIndex % testimonials.length],
    testimonials[(currentIndex + 1) % testimonials.length],
    testimonials[(currentIndex + 2) % testimonials.length],
  ];

  return (
    <div className="grid md:grid-cols-3 gap-6">
      {visibleTestimonials.map((testimonial, idx) => (
        <Card key={`${testimonial.id}-${idx}`} className="animate-in fade-in duration-500">
          <CardContent className="pt-6">
            <div className="mb-4">
              <div className="flex gap-1 mb-3">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-foreground italic mb-4">"{testimonial.quote}"</p>
              <div className="text-sm text-muted-foreground">
                — {testimonial.client_initial}, {testimonial.industry}
                {testimonial.state && `, ${testimonial.state}`}
              </div>
              {testimonial.case_amount && testimonial.recovery_amount && (
                <div className="mt-3 pt-3 border-t border-border/40">
                  <div className="text-xs text-muted-foreground">
                    Case: ${testimonial.case_amount.toLocaleString()} → Recovered: ${testimonial.recovery_amount.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
