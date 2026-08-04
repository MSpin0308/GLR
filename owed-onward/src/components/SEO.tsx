import { Helmet } from "react-helmet";

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  schemas?: any[];
}

export const SEO = ({ title, description, canonical, ogImage, schemas = [] }: SEOProps) => {
  const siteUrl = "https://www.judgmentrecoveryservices.com";
  const fullCanonical = canonical ? `${siteUrl}${canonical}` : siteUrl;
  const defaultImage = `${siteUrl}/assets/og-image.png`;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content="index,follow" />
      
      {/* Canonical URL */}
      <link rel="canonical" href={fullCanonical} />
      
      {/* Open Graph */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={fullCanonical} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={ogImage || defaultImage} />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage || defaultImage} />
      
      {/* JSON-LD Schemas */}
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

// Reusable schema generators
export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Great Lakes Recovery Solutions",
  "url": "https://www.judgmentrecoveryservices.com",
  "logo": "https://www.judgmentrecoveryservices.com/assets/logo.png",
  "sameAs": [
    "https://www.linkedin.com/company/judgmentrecoveryservices",
    "https://www.facebook.com/judgmentrecoveryservices"
  ],
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+1-555-555-5555",
    "contactType": "customer service",
    "areaServed": ["US-MI", "US-IN", "US-IL", "US-WI", "US-MN"],
    "availableLanguage": "en"
  }
};

export const createLegalServiceSchema = (pagePath: string, serviceType: string, description: string) => ({
  "@context": "https://schema.org",
  "@type": "LegalService",
  "name": "Great Lakes Recovery Solutions",
  "url": `https://www.judgmentrecoveryservices.com${pagePath}`,
  "areaServed": ["US-MI", "US-IN", "US-IL", "US-WI", "US-MN"],
  "serviceType": serviceType,
  "description": description,
  "address": { "@type": "PostalAddress", "addressCountry": "US" },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Enforcement Services",
    "itemListElement": [
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Wage garnishment" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Bank levy" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Property liens" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Debtor examinations" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Turnover orders" } }
    ]
  }
});

export const createFAQSchema = (faqs: Array<{ q: string; a: string }>) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": faqs.map(faq => ({
    "@type": "Question",
    "name": faq.q,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.a
    }
  }))
});

export const createBreadcrumbSchema = (items: Array<{ name: string; item: string; position: number }>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": items.map(item => ({
    "@type": "ListItem",
    "position": item.position,
    "name": item.name,
    "item": `https://www.judgmentrecoveryservices.com${item.item}`
  }))
});
