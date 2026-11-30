import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/meetings/new", "/board", "/integrations", "/sign-in"].map((path) => ({
    url: new URL(path, base).toString(),
    lastModified: new Date(),
  }));
}
