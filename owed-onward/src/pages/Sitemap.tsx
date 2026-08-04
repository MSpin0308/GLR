import { useEffect } from "react";

// This component generates and downloads sitemap.xml
export default function Sitemap() {
  useEffect(() => {
    const routes = [
      { path: "/", priority: "1.0", changefreq: "weekly" },
      { path: "/about-us", priority: "0.8", changefreq: "monthly" },
      { path: "/services-overview", priority: "0.9", changefreq: "weekly" },
      { path: "/industries-we-serve", priority: "0.9", changefreq: "weekly" },
      { path: "/how-it-works", priority: "0.9", changefreq: "monthly" },
      { path: "/faq", priority: "0.8", changefreq: "monthly" },
      { path: "/contact-us", priority: "0.9", changefreq: "monthly" },
      { path: "/calculator", priority: "0.7", changefreq: "monthly" },
      
      // Industry pages
      { path: "/landlord-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/contractor-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/small-business-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/medical-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/attorney-judgment-enforcement", priority: "0.9", changefreq: "weekly" },
      { path: "/individual-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/judgment-investor-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/lender-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/government-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      
      // State pages
      { path: "/michigan-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/indiana-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/illinois-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/wisconsin-judgment-recovery", priority: "0.9", changefreq: "weekly" },
      { path: "/minnesota-judgment-recovery", priority: "0.9", changefreq: "weekly" },
    ];

    const lastmod = new Date().toISOString().split('T')[0];
    const baseUrl = "https://www.judgmentrecoveryservices.com";

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(route => `  <url>
    <loc>${baseUrl}${route.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    // Set content type and return XML
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = window.URL.createObjectURL(blob);
    
    // Create download link
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sitemap.xml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Also display in console for easy copying
    console.log('Sitemap XML:', xml);
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <div className="max-w-2xl mx-auto text-center">
        <h1 className="text-4xl font-bold mb-4">Sitemap Generated</h1>
        <p className="text-muted-foreground mb-6">
          The sitemap.xml has been generated. Check your downloads folder or the browser console.
        </p>
        <p className="text-sm text-muted-foreground">
          Copy the XML from the console and save it as sitemap.xml in your public folder.
        </p>
      </div>
    </div>
  );
}
