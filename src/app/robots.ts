import type { MetadataRoute } from "next";
import { site } from "@/content";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/buy/", "/kit"] }, sitemap: `${site.url}/sitemap.xml` };
}
