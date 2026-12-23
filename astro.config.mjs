import { defineConfig, envField, fontProviders } from "astro/config";
import mdx from "@astrojs/mdx";
import icon from "astro-icon";
import sitemap from "@astrojs/sitemap";

const font = (name, cssVariable, options) => ({ provider: fontProviders.fontsource(), name, cssVariable, ...options });

export default defineConfig({
  site: "https://felixlaplante.com",
  i18n: {
    defaultLocale: "en",
    locales: ["en", "fr"],
  },
  env: {
    schema: { FLICKR_USER: envField.string({ context: "client", access: "public" }) },
  },
  integrations: [mdx(), icon(), sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https://tile.openstreetmap.org",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
  fonts: [
    font("Source Sans 3", "--font-body", { weights: [400, 600], styles: ["normal", "italic"], fallbacks: ["system-ui", "sans-serif"] }),
    font("DM Sans", "--font-heading", { weights: [700], styles: ["normal"], fallbacks: ["system-ui", "sans-serif"] }),
    font("EB Garamond", "--font-serif", { styles: ["italic"], fallbacks: ["Georgia", "serif"] }),
  ],
});
