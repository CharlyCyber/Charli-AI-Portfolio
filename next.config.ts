import type { NextConfig } from "next";

/* ── Cabeceras de seguridad (P10 del checklist) ─────────────────────────
   Se sirven para todas las rutas. La CSP no usa nonces: el sitio inyecta
   estilos y scripts inline propios (Next, GSAP, WebGL), así que 'unsafe-inline'
   es el mínimo viable sin refactor. En desarrollo se añade 'unsafe-eval'
   por el refresh de React; en producción no hace falta (no hay eval en el
   código: verificado con grep sobre src/).
   `frame-ancestors 'self'`: se mantiene la posibilidad de incrustar el
   propio sitio (vista previa embebida) pero se bloquea el clickjacking de
   terceros. Si algún día no se incrusta nunca, puede pasar a 'none'. */
const isDev = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  reactStrictMode: false,
  devIndicators: false,
  /* Quita la cabecera `x-powered-by` (banner de versión de Next). */
  poweredByHeader: false,
  /* Fix-8: la pasarela del preview sirve el sitio desde
     *.space-z.ai con un origen distinto de localhost:3000 — sin
     esto, Next 16 dispara el overlay de advertencia por las
     peticiones cross-origin a /_next/*. El comodín cubre cualquier
     chat-id de la pasarela. */
  allowedDevOrigins: ["*.space-z.ai", "*.e2b.app"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  experimental: {
    optimizePackageImports: [
      "@hugeicons/core-free-icons",
      "@hugeicons/react",
      "lucide-react",
      "framer-motion",
    ],
  },
};

export default nextConfig;
