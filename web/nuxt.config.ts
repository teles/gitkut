import { fileURLToPath } from "node:url";

export default defineNuxtConfig({
  ssr: true,
  srcDir: "src/",
  compatibilityDate: "2026-05-10",
  devtools: {
    enabled: false,
  },
  experimental: {
    viteEnvironmentApi: process.env.NODE_ENV !== "production",
  },
  css: ["~/style.css"],
  runtimeConfig: {
    public: {
      apiUrl:
        process.env.NUXT_PUBLIC_API_URL ??
        process.env.VITE_API_URL ??
        "http://localhost:8787",
      useMsw: process.env.NUXT_PUBLIC_USE_MSW ?? process.env.VITE_USE_MSW ?? "false",
    },
  },
  nitro: {
    preset:
      process.env.NITRO_PRESET ??
      (process.env.NODE_ENV === "production" ? "cloudflare_pages" : "node-server"),
    // The mock service worker is only registered by the dev server and by
    // Storybook, so builds must not publish it.
    ignore: ["**/mockServiceWorker.js"],
    // The posts of the blog, for the server to read.
    serverAssets: [
      {
        baseName: "blog",
        dir: fileURLToPath(new URL("./content/blog", import.meta.url)),
      },
    ],
  },
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },
  app: {
    head: {
      htmlAttrs: {
        lang: "en",
      },
      title: "Gitkut",
      meta: [
        {
          name: "description",
          content:
            "A retro social profile for developers, powered by public GitHub data.",
        },
        {
          name: "application-name",
          content: "Gitkut",
        },
        {
          name: "apple-mobile-web-app-title",
          content: "Gitkut",
        },
        {
          name: "theme-color",
          content: "#a03b56",
        },
      ],
      link: [
        {
          rel: "icon",
          type: "image/svg+xml",
          href: "/favicon.svg",
        },
        {
          rel: "manifest",
          href: "/site.webmanifest",
        },
      ],
    },
  },
  typescript: {
    strict: true,
  },
});
