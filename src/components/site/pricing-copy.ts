/* ────────────────────────────────────────────────────────────────
   Tarifas — contenido bilingüe (v1.55 · ES por defecto · EN)
   Todo el contenido comercial de la sección Tarifas vive aquí, por
   idioma: tarjetas de Web & Desarrollo (USD/CUP), planes mensuales
   de Contenido & Creatividad, servicios a cotizar (Automatización &
   Bots, Sistemas & Análisis), infraestructura, condiciones
   comerciales y textos de interfaz. pricing.tsx solo presenta.
   Los importes son idénticos en ambos idiomas; en inglés los miles
   en CUP usan coma (25,000) en lugar de punto (25.000).
   ──────────────────────────────────────────────────────────────── */

import {
  BellRing,
  Bot,
  ClipboardList,
  FileSearch,
  GraduationCap,
  LayoutDashboard,
  Package,
  Send,
  Users,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";

export type CurrencyTab = "intl" | "cu";

export type Tier = {
  name: string;
  price: string;
  currency: string;
  period?: string;
  features: string[];
  featured?: boolean;
};

export type Condition = {
  title: string;
  phrase: string;
  meta: string;
  img: string;
};

export type ContentPlan = {
  tag: string;
  badge: string;
  name: string;
  price: string;
  currency: string;
  priceNote?: string;
  description: string;
  features: string[];
  ideal: string;
  videos: string;
};

export type ServiceItem = { icon: LucideIcon; title: string; text: string };
export type ServiceGroup = { intro: string; services: ServiceItem[]; tarifa: string };

export const CATEGORY_IDS = ["web", "contenido", "auto", "sistemas"] as const;
export type Category = (typeof CATEGORY_IDS)[number];

type PricingCopy = {
  ui: {
    eyebrow: string;
    title: [string, string];
    currencyAria: string;
    currencyTabs: Record<CurrencyTab, string>;
    categoriesAria: string;
    categories: Record<Category, { label: string; short: string }>;
    popular: string;
    startProject: string;
    asyncStrong: string;
    asyncText: string;
    webFootnote: string;
    conditionsTitle: string;
    conditionsBadge: string;
    conditionsHint: string;
    conditionsAria: string;
    contentIntro: string;
    includesMonthly: string;
    idealFor: string;
    videoSpecTitle: string;
    limitsTitle: string;
    monthlyTitle: string;
    videoSpecKeys: [string, string, string, string, string];
    videoSpecValues: [string, string, string, string];
    quote: string;
    quoteSub: string;
    requestQuote: string;
    rate: string;
    infraTitle: string;
  };
  tiers: Record<CurrencyTab, Tier[]>;
  conditions: Condition[];
  contentPlans: Record<CurrencyTab, ContentPlan>;
  planLimits: string;
  monthlyConditions: string[];
  automation: ServiceGroup;
  systems: ServiceGroup;
  infraPoints: string[];
  commercialNote: string;
};

/* Imágenes y metadatos que no cambian entre idiomas */
const COND_IMG = [
  "/images/hero-02.jpg",
  "/images/hero-07.jpg",
  "/images/hero-10.jpg",
  "/images/hero-12.jpg",
  "/images/about-workspace.jpg",
];

export const PRICING: Record<Lang, PricingCopy> = {
  /* ═════════════════════════════ ES ═════════════════════════════ */
  es: {
    ui: {
      eyebrow: "Tarifas",
      title: ["Precios claros,", "sin sorpresas."],
      currencyAria: "Moneda de tarifas",
      currencyTabs: { intl: "Internacional · USD", cu: "Nacional · Cuba (CUP)" },
      categoriesAria: "Categorías de servicios",
      categories: {
        web: { label: "Web & Desarrollo", short: "Web" },
        contenido: { label: "Contenido & Creatividad", short: "Contenido" },
        auto: { label: "Automatización & Bots", short: "Bots" },
        sistemas: { label: "Sistemas & Análisis", short: "Sistemas" },
      },
      popular: "Más popular",
      startProject: "Empezar proyecto",
      asyncStrong: "Trabajo 100 % asíncrono.",
      asyncText:
        "Cero reuniones innecesarias: envías tu brief en 2 minutos por Telegram/WhatsApp y recibes un prototipo vivo en 48 h.",
      webFootnote:
        "Precios de lanzamiento: estoy empezando y construyendo mi portafolio, así que estas son tarifas de entrada para los primeros proyectos; se revisarán a medida que sume experiencia. El ecommerce, las reservas avanzadas, los backends personalizados y las automatizaciones extensas se presupuestan por separado. El presupuesto final depende de las integraciones y la complejidad.",
      conditionsTitle: "Condiciones comerciales",
      conditionsBadge: "Acuerdos claros",
      conditionsHint: "Toca o pasa el cursor por cada franja.",
      conditionsAria: "Condiciones comerciales",
      contentIntro:
        "Suscripciones mensuales de contenido comercial para negocios, marcas personales y emprendimientos.",
      includesMonthly: "Incluye cada mes",
      idealFor: "Ideal para: ",
      videoSpecTitle: "Especificación de los vídeos",
      limitsTitle: "Límites del servicio",
      monthlyTitle: "Condiciones de los planes mensuales",
      videoSpecKeys: ["Cantidad", "Formato", "Duración", "Estilo", "Uso"],
      videoSpecValues: [
        "vertical 9:16.",
        "6 a 10 segundos cada uno.",
        "Motion Graphics básico, textos animados, transiciones sencillas y elementos gráficos.",
        "promociones cortas de productos, servicios, ofertas o mensajes de marca.",
      ],
      quote: "Cotización",
      quoteSub: "según alcance del proyecto",
      requestQuote: "Solicitar cotización",
      rate: "Tarifa: ",
      infraTitle: "Infraestructura y condiciones técnicas",
    },
    tiers: {
      intl: [
        {
          name: "Landing Básica",
          price: "$150",
          currency: "USD",
          features: [
            "Diseño personalizado esencial",
            "Versión responsive",
            "Botones de contacto o formulario sencillo",
            "Publicación incluida",
            "1 ronda de cambios",
          ],
        },
        {
          name: "Landing Completa",
          price: "$250",
          currency: "USD",
          features: [
            "Diseño personalizado",
            "Estructura orientada a conversión",
            "Responsive + animaciones e interacciones",
            "SEO básico y publicación",
            "2 rondas de cambios",
            "Soporte menor 7–14 días",
          ],
          featured: true,
        },
        {
          name: "Landing Avanzada",
          price: "$400",
          currency: "USD",
          features: [
            "Diseño y estructura a medida, con mayor profundidad",
            "Motion avanzado e interacciones personalizadas",
            "Integraciones adicionales",
            "Refinamiento técnico",
            "Copywriting a cotizar según alcance",
          ],
        },
      ],
      cu: [
        {
          name: "Landing Sencilla",
          price: "12.000",
          currency: "CUP",
          features: [
            "Estructura esencial",
            "Diseño personalizado sencillo",
            "Adaptación móvil",
            "Botones de contacto",
            "Publicación incluida",
          ],
        },
        {
          name: "Landing Completa",
          price: "25.000",
          currency: "CUP",
          features: [
            "Diseño personalizado, varias secciones",
            "Responsive + formulario o contacto",
            "Microinteracciones",
            "SEO básico",
            "2 rondas de cambios",
          ],
          featured: true,
        },
        {
          name: "Landing Avanzada",
          price: "40.000",
          currency: "CUP",
          features: [
            "Mayor profundidad de diseño y estructura",
            "Animaciones e interacciones avanzadas",
            "Refinamiento técnico",
            "SEO básico",
            "Integraciones sencillas según el proyecto",
          ],
        },
      ],
    },
    conditions: [
      {
        title: "Pagos",
        phrase: "50% al comenzar y 50% antes de la entrega o publicación definitiva.",
        meta: "50 / 50",
        img: COND_IMG[0],
      },
      {
        title: "Alcance",
        phrase:
          "Cada paquete incluye únicamente los entregables y rondas de cambios especificadas.",
        meta: "Por paquete",
        img: COND_IMG[1],
      },
      {
        title: "Cambios extra",
        phrase: "Los cambios fuera del alcance acordado se presupuestan por separado.",
        meta: "A presupuestar",
        img: COND_IMG[2],
      },
      {
        title: "Dominio & hosting",
        phrase:
          "Dominio, hosting, suscripciones y servicios de terceros no están incluidos salvo que se especifique.",
        meta: "No incluido",
        img: COND_IMG[3],
      },
      {
        title: "Proyectos complejos",
        phrase: "Los proyectos complejos reciben un presupuesto personalizado.",
        meta: "A medida",
        img: COND_IMG[4],
      },
    ],
    contentPlans: {
      cu: {
        tag: "Plan Nacional",
        badge: "Tarifa de lanzamiento",
        name: "Impulso Digital",
        price: "7.500",
        currency: "CUP/mes",
        description:
          "Para emprendedores y pequeños negocios que necesitan mantener una presencia visual activa y profesional.",
        features: [
          "8 piezas gráficas para publicaciones en redes sociales.",
          "8 adaptaciones de esas piezas al formato de historias.",
          "4 textos publicitarios breves con llamadas a la acción.",
          "Calendario mensual de contenido.",
          "1 creatividad promocional con apoyo de IA.",
          "2 vídeos verticales sencillos estilo Motion Graphics.",
          "1 ronda de ajustes por entrega mensual.",
        ],
        ideal: "tiendas, cafeterías, restaurantes, profesionales y emprendimientos locales.",
        videos: "2 vídeos al mes por suscripción.",
      },
      intl: {
        tag: "Plan Internacional · Asíncrono",
        badge: "100 % asíncrono",
        name: "Contenido Global",
        price: "$150–250",
        currency: "USD/mes",
        priceNote: "Esencial $150 · Pro $250 — precio de lanzamiento, según volumen de piezas y canales.",
        description:
          "Un apoyo creativo con IA, sin reuniones: envías el brief por Telegram o WhatsApp y recibes las entregas listas para publicar.",
        features: [
          "Flujo 100 % asíncrono: brief en 2 minutos por Telegram/WhatsApp, cero reuniones innecesarias.",
          "Primera propuesta visual en 48 h tras recibir el brief.",
          "Calendario editorial mensual sencillo.",
          "8 (Esencial) o 12 (Pro) piezas gráficas personalizadas, con su adaptación vertical a historias.",
          "4 (Esencial) o 8 (Pro) textos publicitarios con llamadas a la acción.",
          "2 (Esencial) o 4 (Pro) imágenes comerciales con IA a partir de tus referencias de producto.",
          "2 (Esencial) o 4 (Pro) vídeos verticales estilo Motion Graphics.",
          "Entregas por tandas acordadas y hasta 2 rondas de ajustes por entrega, todo por mensaje.",
          "Resumen mensual con aprendizajes y próximos pasos.",
        ],
        ideal:
          "marcas personales, pequeños negocios y emprendimientos en Latinoamérica, Europa y EE. UU.",
        videos: "2 (Esencial) o 4 (Pro) vídeos al mes por suscripción.",
      },
    },
    planLimits:
      "No incluye grabación presencial, rodaje, locución profesional, animación 3D, efectos complejos, edición audiovisual avanzada, publicación de contenido ni administración de cuentas. El cliente debe proporcionar la información, precios, logotipos y fotografías de los productos cuando corresponda.",
    monthlyConditions: [
      "Los paquetes cubren únicamente los entregables enumerados para cada mes.",
      "Las solicitudes adicionales, cambios fuera de las rondas incluidas o entregables extra se cotizan por separado.",
      "No incluye inversión publicitaria, gestión de mensajes, publicación en redes ni suscripciones de terceros.",
      "Los plazos de producción se coordinan después de recibir toda la información y los materiales del cliente.",
    ],
    automation: {
      intro:
        "Implementación de herramientas ligeras que ayudan a reducir tareas repetitivas y mejorar la atención a clientes.",
      services: [
        {
          icon: ClipboardList,
          title: "Automatización de formularios",
          text: "Recibir solicitudes y organizar los datos en hojas de cálculo.",
        },
        {
          icon: BellRing,
          title: "Notificaciones automáticas",
          text: "Avisos de nuevos pedidos, registros o consultas.",
        },
        {
          icon: Send,
          title: "Bots de Telegram",
          text: "Preguntas frecuentes, consulta de catálogos, registro de pedidos y búsqueda de información.",
        },
        {
          icon: Bot,
          title: "Asistentes sencillos con IA",
          text: "Apoyo para responder consultas o localizar información en documentos, cuando exista una opción técnica viable.",
        },
        {
          icon: Workflow,
          title: "Flujos entre herramientas",
          text: "Conexión de formularios, hojas de cálculo, correo y otros servicios compatibles.",
        },
      ],
      tarifa:
        "Cotización personalizada según funcionalidades, complejidad, volumen de uso e integraciones necesarias.",
    },
    systems: {
      intro:
        "Herramientas sencillas para registrar, visualizar y comprender mejor la actividad de un negocio.",
      services: [
        {
          icon: Package,
          title: "Control de inventario",
          text: "Registro de productos, existencias y movimientos.",
        },
        {
          icon: Wallet,
          title: "Ventas y gastos",
          text: "Hojas de cálculo para registrar operaciones y consultar resultados.",
        },
        {
          icon: Users,
          title: "Pedidos y clientes",
          text: "Organización de solicitudes, contactos y estados de seguimiento.",
        },
        {
          icon: LayoutDashboard,
          title: "Dashboards y reportes",
          text: "Indicadores y resúmenes visuales para facilitar decisiones.",
        },
        {
          icon: FileSearch,
          title: "Análisis e investigación",
          text: "Limpieza, organización, análisis y presentación de información.",
        },
        {
          icon: GraduationCap,
          title: "Formación práctica en IA",
          text: "Sesiones para aprender a aplicar herramientas de IA en tareas reales.",
        },
      ],
      tarifa:
        "Cotización personalizada según alcance, datos disponibles y funcionalidades requeridas.",
    },
    infraPoints: [
      "Priorizar herramientas gratuitas, planes free y arquitecturas serverless cuando sean suficientes para el proyecto.",
      "Opciones posibles según el caso: Google Apps Script y Sheets; Cloudflare Workers, D1 y Cron Triggers; Vercel Functions; APIs y servicios con nivel gratuito.",
      "No prometer VPS, ejecución continua, disponibilidad empresarial 24/7 ni cargas elevadas dentro de una tarifa fija.",
      "Las APIs de pago, consumo de modelos de IA, alojamiento especializado, dominios, suscripciones y servicios externos se presupuestan aparte o se contratan con cuentas del cliente.",
      "Si un proyecto necesita procesos persistentes, alto volumen o infraestructura dedicada, explicar el requisito y solicitar aprobación de un presupuesto adicional antes de implementarlo.",
    ],
    commercialNote:
      "Desarrollamos soluciones priorizando herramientas gratuitas y tecnologías de bajo coste. Cada proyecto se evalúa según sus requisitos técnicos y los límites de las plataformas disponibles. Los servicios externos de pago se cotizan por separado.",
  },

  /* ═════════════════════════════ EN ═════════════════════════════ */
  en: {
    ui: {
      eyebrow: "Pricing",
      title: ["Clear pricing,", "no surprises."],
      currencyAria: "Pricing currency",
      currencyTabs: { intl: "International · USD", cu: "Cuba · Local (CUP)" },
      categoriesAria: "Service categories",
      categories: {
        web: { label: "Web & Development", short: "Web" },
        contenido: { label: "Content & Creative", short: "Content" },
        auto: { label: "Automation & Bots", short: "Bots" },
        sistemas: { label: "Systems & Analytics", short: "Systems" },
      },
      popular: "Most popular",
      startProject: "Start a project",
      asyncStrong: "100% async work.",
      asyncText:
        "Zero unnecessary meetings: send your brief in 2 minutes via Telegram/WhatsApp and get a live prototype in 48 h.",
      webFootnote:
        "Launch pricing: I'm just starting out and building my portfolio, so these are entry-level rates for my first projects; they'll be revised as I gain experience. Ecommerce, advanced booking, custom backends and extensive automations are quoted separately. The final quote depends on integrations and complexity.",
      conditionsTitle: "Commercial terms",
      conditionsBadge: "Clear agreements",
      conditionsHint: "Tap or hover over each strip.",
      conditionsAria: "Commercial terms",
      contentIntro:
        "Monthly commercial content subscriptions for businesses, personal brands and startups.",
      includesMonthly: "Included every month",
      idealFor: "Ideal for: ",
      videoSpecTitle: "Video specifications",
      limitsTitle: "Service limits",
      monthlyTitle: "Monthly plan terms",
      videoSpecKeys: ["Quantity", "Format", "Length", "Style", "Use"],
      videoSpecValues: [
        "vertical 9:16.",
        "6 to 10 seconds each.",
        "basic Motion Graphics, animated text, simple transitions and graphic elements.",
        "short promos for products, services, offers or brand messages.",
      ],
      quote: "Custom quote",
      quoteSub: "based on project scope",
      requestQuote: "Request a quote",
      rate: "Pricing: ",
      infraTitle: "Infrastructure & technical terms",
    },
    tiers: {
      intl: [
        {
          name: "Basic Landing",
          price: "$150",
          currency: "USD",
          features: [
            "Essential custom design",
            "Responsive version",
            "Contact buttons or a simple form",
            "Publishing included",
            "1 round of revisions",
          ],
        },
        {
          name: "Complete Landing",
          price: "$250",
          currency: "USD",
          features: [
            "Custom design",
            "Conversion-focused structure",
            "Responsive + animations and interactions",
            "Basic SEO and publishing",
            "2 rounds of revisions",
            "Minor support for 7–14 days",
          ],
          featured: true,
        },
        {
          name: "Advanced Landing",
          price: "$400",
          currency: "USD",
          features: [
            "Custom design and structure with greater depth",
            "Advanced motion and custom interactions",
            "Additional integrations",
            "Technical refinement",
            "Copywriting quoted based on scope",
          ],
        },
      ],
      cu: [
        {
          name: "Simple Landing",
          price: "12,000",
          currency: "CUP",
          features: [
            "Essential structure",
            "Simple custom design",
            "Mobile-friendly",
            "Contact buttons",
            "Publishing included",
          ],
        },
        {
          name: "Complete Landing",
          price: "25,000",
          currency: "CUP",
          features: [
            "Custom design, multiple sections",
            "Responsive + form or contact",
            "Micro-interactions",
            "Basic SEO",
            "2 rounds of revisions",
          ],
          featured: true,
        },
        {
          name: "Advanced Landing",
          price: "40,000",
          currency: "CUP",
          features: [
            "Deeper design and structure",
            "Advanced animations and interactions",
            "Technical refinement",
            "Basic SEO",
            "Simple integrations depending on the project",
          ],
        },
      ],
    },
    conditions: [
      {
        title: "Payments",
        phrase: "50% upfront and 50% before final delivery or launch.",
        meta: "50 / 50",
        img: COND_IMG[0],
      },
      {
        title: "Scope",
        phrase: "Each package includes only the specified deliverables and revision rounds.",
        meta: "Per package",
        img: COND_IMG[1],
      },
      {
        title: "Extra changes",
        phrase: "Changes outside the agreed scope are quoted separately.",
        meta: "Quoted",
        img: COND_IMG[2],
      },
      {
        title: "Domain & hosting",
        phrase:
          "Domain, hosting, subscriptions and third-party services are not included unless specified.",
        meta: "Not included",
        img: COND_IMG[3],
      },
      {
        title: "Complex projects",
        phrase: "Complex projects receive a custom quote.",
        meta: "Custom",
        img: COND_IMG[4],
      },
    ],
    contentPlans: {
      cu: {
        tag: "Cuba Plan",
        badge: "Launch pricing",
        name: "Digital Boost",
        price: "7,500",
        currency: "CUP/mo",
        description:
          "For entrepreneurs and small businesses that need an active, professional visual presence.",
        features: [
          "8 graphic pieces for social media posts.",
          "8 adaptations of those pieces to the stories format.",
          "4 short ad copies with calls to action.",
          "Monthly content calendar.",
          "1 AI-assisted promotional creative.",
          "2 simple vertical Motion Graphics videos.",
          "1 round of revisions per monthly delivery.",
        ],
        ideal: "shops, cafés, restaurants, professionals and local businesses.",
        videos: "2 videos per month per subscription.",
      },
      intl: {
        tag: "International Plan · Async",
        badge: "100% async",
        name: "Global Content",
        price: "$150–250",
        currency: "USD/mo",
        priceNote: "Essential $150 · Pro $250 — launch pricing based on volume of pieces and channels.",
        description:
          "AI-powered creative support, no meetings: send your brief via Telegram or WhatsApp and get deliveries ready to publish.",
        features: [
          "100% async workflow: a 2-minute brief via Telegram/WhatsApp, zero unnecessary meetings.",
          "First visual proposal within 48 h of receiving your brief.",
          "Simple monthly editorial calendar.",
          "8 (Essential) or 12 (Pro) custom graphic pieces, each adapted to vertical stories.",
          "4 (Essential) or 8 (Pro) ad copies with calls to action.",
          "2 (Essential) or 4 (Pro) AI product images based on your product references.",
          "2 (Essential) or 4 (Pro) vertical Motion Graphics videos.",
          "Deliveries in agreed batches and up to 2 revision rounds per delivery, all by message.",
          "Monthly recap with learnings and next steps.",
        ],
        ideal: "personal brands, small businesses and startups in Latin America, Europe and the US.",
        videos: "2 (Essential) or 4 (Pro) videos per month per subscription.",
      },
    },
    planLimits:
      "Does not include on-site recording, filming, professional voice-over, 3D animation, complex effects, advanced video editing, content publishing or account management. The client provides product information, prices, logos and photos where applicable.",
    monthlyConditions: [
      "Packages cover only the deliverables listed for each month.",
      "Additional requests, changes beyond the included rounds or extra deliverables are quoted separately.",
      "Does not include ad spend, message management, social media publishing or third-party subscriptions.",
      "Production timelines are set once all information and materials have been received from the client.",
    ],
    automation: {
      intro:
        "Lightweight tools that help reduce repetitive tasks and improve customer service.",
      services: [
        {
          icon: ClipboardList,
          title: "Form automation",
          text: "Receive requests and organize the data in spreadsheets.",
        },
        {
          icon: BellRing,
          title: "Automatic notifications",
          text: "Alerts for new orders, sign-ups or inquiries.",
        },
        {
          icon: Send,
          title: "Telegram bots",
          text: "FAQs, catalog lookups, order intake and information search.",
        },
        {
          icon: Bot,
          title: "Simple AI assistants",
          text: "Help answering inquiries or finding information in documents, when a viable technical option exists.",
        },
        {
          icon: Workflow,
          title: "Cross-tool workflows",
          text: "Connecting forms, spreadsheets, email and other compatible services.",
        },
      ],
      tarifa:
        "Custom quote based on features, complexity, usage volume and required integrations.",
    },
    systems: {
      intro:
        "Simple tools to record, visualize and better understand a business's activity.",
      services: [
        {
          icon: Package,
          title: "Inventory control",
          text: "Tracking of products, stock and movements.",
        },
        {
          icon: Wallet,
          title: "Sales & expenses",
          text: "Spreadsheets to record transactions and review results.",
        },
        {
          icon: Users,
          title: "Orders & customers",
          text: "Organizing requests, contacts and follow-up status.",
        },
        {
          icon: LayoutDashboard,
          title: "Dashboards & reports",
          text: "Visual indicators and summaries to support decisions.",
        },
        {
          icon: FileSearch,
          title: "Analysis & research",
          text: "Cleaning, organizing, analyzing and presenting information.",
        },
        {
          icon: GraduationCap,
          title: "Hands-on AI training",
          text: "Sessions to learn how to apply AI tools to real tasks.",
        },
      ],
      tarifa: "Custom quote based on scope, available data and required features.",
    },
    infraPoints: [
      "Free tools, free plans and serverless architectures come first whenever they are enough for the project.",
      "Possible options depending on the case: Google Apps Script and Sheets; Cloudflare Workers, D1 and Cron Triggers; Vercel Functions; APIs and services with a free tier.",
      "VPS hosting, always-on execution, 24/7 enterprise availability and heavy workloads are not part of a fixed rate.",
      "Paid APIs, AI model usage, specialized hosting, domains, subscriptions and external services are quoted separately or billed to the client's own accounts.",
      "If a project needs persistent processes, high volume or dedicated infrastructure, the requirement is explained and an additional budget is approved before implementation.",
    ],
    commercialNote:
      "We build solutions prioritizing free tools and low-cost technologies. Each project is assessed against its technical requirements and the limits of the available platforms. Paid external services are quoted separately.",
  },
};
