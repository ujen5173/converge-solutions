/**
 * Seed content for Converge Solutions.
 *
 * Mirrored into cms/src/seed-data.ts, which the bootstrap seeder in
 * cms/src/index.ts consumes — keep the two files identical.
 *
 * The `satisfies` clauses below are load-bearing: content.ts falls back to
 * these values whenever Strapi is unreachable, so a field added to types.ts
 * but forgotten here would otherwise only surface as a runtime hole on the
 * exact path that is hardest to test. Relations are stored by slug/name and
 * resolved in content.ts, hence the two Seed* shapes.
 */

import type {
  AboutPage,
  Article,
  Author,
  CareersPage,
  Category,
  FaqItem,
  GlobalContent,
  Homepage,
  Job,
  LegalPage,
  Project,
  Service,
  Testimonial,
} from "../types";

type SeedProject = Omit<Project, "serviceName">;

type SeedArticle = Omit<Article, "category" | "author"> & {
  categorySlug: string;
  authorName: string;
};

export const global = {
  siteName: "Converge Solutions",
  tagline: "Software that ships fast and lasts",
  email: "hello@convergesolutions.com",
  phone: "+977 9801-234567",
  address: "Naikap, Chandragiri, Kathmandu 44600, Nepal",
  mapEmbedUrl:
    "https://maps.google.com/maps?q=Naikap,+Kathmandu,+Nepal&t=&z=14&ie=UTF8&iwloc=&output=embed",
  linkedinUrl: "https://www.linkedin.com/company/converge-solutions",
  twitterUrl: "https://twitter.com/convergesol",
  githubUrl: "https://github.com/converge-solutions",
  footerText:
    "Converge Solutions is a Kathmandu-based software company building custom platforms, cloud infrastructure, and digital transformation for clients in Nepal and worldwide. Senior teams, honest estimates, and code you own always.",
} satisfies GlobalContent;

export const homepage = {
  heroEyebrow: "Software · Consulting · Cloud · Transformation",
  heroTitle: "Where great ideas and great engineering converge",
  heroSubtitle:
    "We're a 40-person engineering team in Kathmandu building software for banks, hospitals, factories, and startups across three continents. From KIOSK banking platforms to fleet operations systems we ship products that work on day one and still work in year five.",
  missionTitle:
    "Technology should work for your business not the other way around",
  missionText:
    "Most software projects fail on trust, not technology: inflated estimates, invisible progress, and code the client never really owns. We built Converge to be the opposite senior engineers you talk to directly, working software demoed every single week, and every line of code, every server, every document in your name from day one. That's why 98% of our clients are still with us.",
  stats: [
    { value: "150+", label: "Projects shipped since 2014" },
    { value: "12", label: "Years in business" },
    { value: "98%", label: "Clients who stay with us" },
    { value: "3", label: "Continents we deliver to" },
  ],
  processTitle: "A proven path from idea to impact",
  processSteps: [
    {
      title: "Discover",
      description:
        "A 1–2 week discovery sprint: stakeholder interviews, systems audit, and success metrics. You get a costed, sequenced plan whether or not you build with us.",
    },
    {
      title: "Design",
      description:
        "Architecture and UX designed together, validated with the people who'll actually use the system dispatchers, tellers, nurses before a line of code is written.",
    },
    {
      title: "Build",
      description:
        "Two-week sprints, working software demoed every Friday, open backlog you can inspect any time. Progress you can click, not status reports.",
    },
    {
      title: "Scale",
      description:
        "Launch is the start. We harden, monitor, and evolve the platform and train your team until they can run it without us.",
    },
  ],
  industriesTitle: "Industries where we go deep",
  industries: [
    {
      title: "Banking & Finance",
      description:
        "KIOSK banking, core system integrations, payment gateways, and compliance-aware delivery for banks and fintechs.",
      icon: "landmark",
    },
    {
      title: "Healthcare",
      description:
        "Patient portals, digital intake, and EHR integrations built to HIPAA-grade privacy standards.",
      icon: "heart-pulse",
    },
    {
      title: "Logistics & Transport",
      description:
        "Real-time fleet tracking, route optimization, and dispatch platforms for moving goods on time.",
      icon: "truck",
    },
    {
      title: "Retail & E-commerce",
      description:
        "Inventory, point-of-sale, and cloud platforms that keep stores trading through every peak.",
      icon: "shopping-bag",
    },
    {
      title: "Manufacturing & Energy",
      description:
        "IoT sensor analytics, predictive maintenance, and ERP modernization for heavy operations.",
      icon: "factory",
    },
    {
      title: "Fitness & Hospitality",
      description:
        "Member management, access control, bookings, and payment automation for service businesses.",
      icon: "dumbbell",
    },
  ],
  whyUsTitle: "Why organizations choose Converge",
  whyUs: [
    {
      title: "Senior teams, not bench rotations",
      description:
        "The engineers who scope your project build your project. Average experience across our delivery teams: 8+ years.",
      icon: "users",
    },
    {
      title: "Kathmandu value, global standards",
      description:
        "Senior engineering at a fraction of Western agency rates with the same tooling, process discipline, and code quality.",
      icon: "globe",
    },
    {
      title: "Working demos every Friday",
      description:
        "No status-report theater. You see running software weekly and course-correct while changes are still cheap.",
      icon: "eye",
    },
    {
      title: "You own the code. Always.",
      description:
        "Repositories, cloud accounts, and documentation live under your name from the first commit. No lock-in, ever.",
      icon: "key",
    },
    {
      title: "Built for bad networks and real life",
      description:
        "Our systems survive power cuts, offline stretches, and festival-rush loads because we build where resilience isn't optional.",
      icon: "shield",
    },
    {
      title: "Honest enough to say no",
      description:
        "If a smaller build, an off-the-shelf tool, or waiting six months serves you better, we'll tell you. That honesty is why clients stay.",
      icon: "handshake",
    },
  ],
} satisfies Homepage;

export const services = [
  {
    name: "Custom Software Development",
    slug: "custom-software-development",
    icon: "code",
    order: 1,
    tagline: "Software built around your business not the other way around",
    excerpt:
      "Web platforms, mobile apps, kiosk systems, and enterprise tools designed, built, and maintained by senior full-stack teams.",
    overview:
      "Off-the-shelf tools force your business to adapt to their limitations. We build the opposite: software shaped around your processes, your data, and your customers. Our delivery teams have shipped everything from multi-tenant KIOSK banking platforms with cash and cheque hardware integration, to real-time fleet operations systems tracking 400+ vehicles, to gym automation platforms processing thousands of daily check-ins.\n\nEvery project runs the same way: a senior team of 3–6, two-week sprints, a working demo every Friday, and a codebase engineered for the team that inherits it usually yours. We write TypeScript across the stack, test what matters, and document as we go, because software that only its authors understand is a liability, not an asset.",
    offerings: [
      "Web application development (React, Next.js, Node.js)",
      "Mobile apps for iOS & Android (Flutter, React Native)",
      "KIOSK & self-service systems with hardware integration",
      "Enterprise systems, dashboards & internal tools",
      "API design & third-party integrations (payments, core banking, EHR)",
      "QA automation, performance testing & ongoing maintenance",
    ],
    benefits: [
      {
        title: "Exact fit to your workflows",
        description:
          "No workarounds or unused modules every screen and integration earns its place.",
        icon: "puzzle",
      },
      {
        title: "Full-stack senior teams",
        description:
          "Product, design, engineering, and QA in one accountable team.",
        icon: "layers",
      },
      {
        title: "Modern, maintainable stack",
        description:
          "TypeScript, proven frameworks, and automated testing keep total cost of ownership low.",
        icon: "code",
      },
      {
        title: "Hardware-savvy",
        description:
          "Cash recyclers, cheque scanners, biometric turnstiles, IoT sensors we integrate the physical world too.",
        icon: "wrench",
      },
      {
        title: "Scales with your growth",
        description:
          "Architecture sized for tomorrow's load, users, and features without over-engineering today.",
        icon: "trending-up",
      },
      {
        title: "You own everything",
        description:
          "Source code, infrastructure, documentation fully yours, from the first commit.",
        icon: "key",
      },
    ],
    processSteps: [
      {
        title: "Product discovery",
        description:
          "Workshops to align on users, goals, and success metrics; a prioritized roadmap in two weeks.",
      },
      {
        title: "Design & architecture",
        description:
          "UX prototypes validated with real users, and an architecture sized for your scale.",
      },
      {
        title: "Iterative build",
        description:
          "Two-week sprints with Friday demos, automated tests, and continuous deployment to staging.",
      },
      {
        title: "Launch & evolve",
        description:
          "Production hardening, monitoring, training, and a roadmap for continuous improvement.",
      },
    ],
    caseStudyTitle: "Multi-tenant KIOSK banking for Himalayan United Bank",
    caseStudySummary:
      "Self-service kiosks with integrated cash and cheque deposit, built multi-tenant so six banks run on one platform. Deposits work through power cuts and network drops with every rupee reconciled automatically.",
    caseStudyResults: [
      { value: "68%", label: "Shorter branch queues" },
      { value: "24/7", label: "Deposit availability" },
      { value: "6", label: "Banks on one platform" },
    ],
    faqs: [
      {
        question: "How long does a custom software project take?",
        answer:
          "Most projects ship a first production release in 3–6 months. We scope a minimal valuable version first, launch it, and grow it iteratively so you see returns early instead of waiting for a big-bang release.",
      },
      {
        question: "What technologies do you use?",
        answer:
          "Primarily TypeScript across the stack React and Next.js on the frontend, Node.js services on the backend with PostgreSQL, Flutter for mobile, and AWS or Azure for infrastructure. We choose boring, proven technology and keep the stack as small as the problem allows.",
      },
      {
        question: "Can you integrate with hardware devices?",
        answer:
          "Yes it's a specialty. We've integrated cash recyclers, MICR cheque scanners, receipt printers, biometric readers, QR turnstiles, and industrial IoT sensors, always behind a device abstraction layer so hardware can be swapped without rewriting business logic.",
      },
      {
        question: "Can you take over an existing codebase?",
        answer:
          "Yes. We start with a technical audit to map risks and quick wins, stabilize what's fragile, and then evolve the system incrementally no risky rewrites unless the audit genuinely justifies one.",
      },
    ],
  },
  {
    name: "IT Consulting",
    slug: "it-consulting",
    icon: "compass",
    order: 2,
    tagline: "Clarity and direction for your technology decisions",
    excerpt:
      "Independent, vendor-neutral guidance on strategy, architecture, and security so every rupee and dollar of IT spend moves the business forward.",
    overview:
      "Technology decisions compound. The right architecture, platform, or process choice pays dividends for years; the wrong one becomes a tax on everything you do next. Our consultants bring decades of hands-on delivery experience to your hardest decisions with no reseller commissions or vendor allegiances shaping the advice.\n\nWe work at whatever altitude you need: board-level technology strategy, architecture reviews before a major build, security and compliance readiness, or fractional CTO leadership while you grow. Every engagement ends with a concrete, prioritized plan not a slide deck that gathers dust.",
    offerings: [
      "Technology strategy & 12–36 month roadmaps",
      "Architecture & codebase audits with prioritized findings",
      "Security & compliance readiness (ISO 27001, SOC 2, NRB directives)",
      "Build-vs-buy analysis & vendor selection",
      "Fractional CTO & engineering leadership",
      "Digital maturity assessments for growing organizations",
    ],
    benefits: [
      {
        title: "Vendor-neutral advice",
        description:
          "We don't resell licenses. Recommendations serve your interests only.",
        icon: "scale",
      },
      {
        title: "Practitioners, not theorists",
        description:
          "Advice from people who have built and operated the systems they recommend.",
        icon: "wrench",
      },
      {
        title: "Actionable roadmaps",
        description:
          "Prioritized, costed, sequenced plans your team can execute immediately.",
        icon: "map",
      },
      {
        title: "Risk visibility",
        description:
          "Security, compliance, and continuity gaps surfaced before they become incidents.",
        icon: "shield",
      },
      {
        title: "Right-sized spend",
        description:
          "Typical engagements find 20–30% of IT budget that can be redeployed to higher value.",
        icon: "piggy-bank",
      },
      {
        title: "Fractional leadership",
        description:
          "CTO-level guidance on demand, without the full-time cost.",
        icon: "briefcase",
      },
    ],
    processSteps: [
      {
        title: "Assess",
        description:
          "Structured audit of systems, spend, security posture, and team capabilities.",
      },
      {
        title: "Align",
        description:
          "Working sessions with leadership to connect technology options to business strategy.",
      },
      {
        title: "Roadmap",
        description:
          "A prioritized, costed plan with quick wins, strategic bets, and clear owners.",
      },
      {
        title: "Support",
        description:
          "Ongoing advisory as you execute from architecture reviews to vendor negotiations.",
      },
    ],
    caseStudyTitle: "Technology strategy for FinEdge Capital",
    caseStudySummary:
      "FinEdge's technology spend had doubled in three years with little to show for it. Our 6-week assessment mapped every system and contract, then delivered an 18-month roadmap covering consolidation, security remediation, and a build-vs-buy strategy for their client portal.",
    caseStudyResults: [
      { value: "27%", label: "IT spend redeployed" },
      { value: "18mo", label: "Roadmap delivered" },
      { value: "0", label: "Audit findings after remediation" },
    ],
    faqs: [
      {
        question: "What does a typical consulting engagement look like?",
        answer:
          "Most start with a 4–6 week assessment producing a prioritized roadmap. From there, clients either execute internally, retain us for ongoing advisory, or engage our delivery teams whichever serves them best.",
      },
      {
        question: "Are you tied to specific vendors?",
        answer:
          "No. We hold partnerships for technical access (AWS, Azure, Google Cloud) but take no resale commissions, so recommendations are shaped only by fit, cost, and risk.",
      },
      {
        question: "Can you work with our existing IT team?",
        answer:
          "That's the default. We're most effective augmenting your team's context with our breadth and we always transfer knowledge so capability stays in-house.",
      },
      {
        question: "Do you help with compliance frameworks?",
        answer:
          "Yes we prepare clients for ISO 27001, SOC 2, HIPAA, and PCI DSS, and we understand the regulatory landscape Nepali banks and financial institutions operate under.",
      },
    ],
  },
  {
    name: "Cloud Solutions",
    slug: "cloud-solutions",
    icon: "cloud",
    order: 3,
    tagline: "Cloud infrastructure that's faster, safer, and costs less",
    excerpt:
      "Migration, modernization, and 24/7 managed operations across AWS, Azure, and Google Cloud engineered for reliability and a bill that makes sense.",
    overview:
      "The cloud's promise elasticity, resilience, speed only materializes with deliberate engineering. Lifted-and-shifted workloads usually cost more than the servers they left. Our cloud team designs landing zones, migrates workloads, and modernizes architectures so the economics and the reliability actually deliver.\n\nWe cover the full lifecycle: readiness assessment, migration planning and execution, containerization and serverless modernization, infrastructure as code, CI/CD pipelines, observability, and FinOps cost management. Everything is codified, documented, and monitored no hand-built snowflake environments, no dependence on the one engineer who remembers how it works.",
    offerings: [
      "Cloud migration & data-center exit (AWS, Azure, GCP)",
      "Kubernetes & container platform engineering",
      "Infrastructure as code with Terraform",
      "CI/CD pipeline design & developer tooling",
      "FinOps reviews & cloud cost optimization",
      "24/7 managed cloud operations & incident response",
    ],
    benefits: [
      {
        title: "Right-sized economics",
        description:
          "FinOps practices typically cut cloud spend 25–40% without sacrificing performance.",
        icon: "piggy-bank",
      },
      {
        title: "Resilient by design",
        description:
          "Multi-AZ architectures, automated failover, and tested disaster recovery.",
        icon: "refresh",
      },
      {
        title: "Everything as code",
        description:
          "Terraform-managed infrastructure reviewable, repeatable, recoverable.",
        icon: "file-code",
      },
      {
        title: "Security guardrails",
        description:
          "Least-privilege access, encryption everywhere, continuous compliance scanning.",
        icon: "shield",
      },
      {
        title: "Ship faster",
        description:
          "CI/CD pipelines that take deployments from quarterly events to daily non-events.",
        icon: "rocket",
      },
      {
        title: "24/7 managed option",
        description:
          "Monitoring, patching, and incident response handled by our cloud operations team.",
        icon: "activity",
      },
    ],
    processSteps: [
      {
        title: "Assess & plan",
        description:
          "Workload inventory, dependency mapping, and a migration wave plan with cost model.",
      },
      {
        title: "Build the foundation",
        description:
          "Secure landing zone: accounts, networking, identity, guardrails all as code.",
      },
      {
        title: "Migrate & modernize",
        description:
          "Wave-by-wave migration with validation gates; refactor where ROI justifies it.",
      },
      {
        title: "Operate & optimize",
        description:
          "Observability, cost management, and continuous hardening after cutover.",
      },
    ],
    caseStudyTitle: "Data-center exit for Atlas Retail Group",
    caseStudySummary:
      "Facing a data-center lease renewal, Atlas needed 70 workloads moved to AWS in nine months. We delivered the migration in seven with zero unplanned downtime across 46 stores and a FinOps practice that keeps spend visible per business unit.",
    caseStudyResults: [
      { value: "34%", label: "Lower infrastructure cost" },
      { value: "0", label: "Minutes of unplanned downtime" },
      { value: "7mo", label: "Full migration, 2 months early" },
    ],
    faqs: [
      {
        question: "Which cloud platform should we choose?",
        answer:
          "It depends on your workloads, team skills, and existing licensing and we're neutral across AWS, Azure, and Google Cloud. Our assessment produces a concrete recommendation with cost projections rather than a generic comparison.",
      },
      {
        question: "How disruptive is a cloud migration?",
        answer:
          "Done right, barely. We migrate in waves with rehearsals, rollback plans, and cutovers scheduled around your business calendar. Most of our migrations complete with zero unplanned downtime.",
      },
      {
        question:
          "Our cloud bill is out of control. Can you help without a big project?",
        answer:
          "Yes a standalone FinOps review typically finds 25–40% savings through right-sizing, reserved capacity, storage tiering, and eliminating orphaned resources. Most reviews pay for themselves within the first quarter.",
      },
      {
        question: "Do you offer ongoing cloud management?",
        answer:
          "Yes. Our managed cloud service covers 24/7 monitoring, patching, backup verification, incident response, and monthly cost reviews as fully managed or co-managed with your team.",
      },
    ],
  },
  {
    name: "Digital Transformation",
    slug: "digital-transformation",
    icon: "sparkles",
    order: 4,
    tagline: "Modernize how your organization works, not just its tools",
    excerpt:
      "Process automation, legacy modernization, and data unification turning manual workflows into digital capabilities that compound.",
    overview:
      "Digital transformation fails when it's treated as a technology shopping list. It succeeds when process, platform, and people change together. We start from your business outcomes faster service, self-serve customers, decisions made on data instead of memory and work backward to the workflows, integrations, and systems that enable them.\n\nWe've digitized paper-driven gyms into app-first businesses, modernized 20-year-old ERPs without a day of downtime, and unified data scattered across branch registers into live dashboards. Every phase ships something your teams actually use, so momentum and buy-in build together no two-year programs with nothing to show until the end.",
    offerings: [
      "Business process automation & workflow digitization",
      "Legacy system modernization (strangler-fig, not rip-and-replace)",
      "Data unification & self-serve analytics dashboards",
      "Payment & billing automation (eSewa, Khalti, Stripe, banks)",
      "Pragmatic AI & ML integration where it demonstrably pays",
      "Change management, training & adoption programs",
    ],
    benefits: [
      {
        title: "Outcome-first roadmaps",
        description:
          "Every initiative traces to a measurable business result, not a technology trend.",
        icon: "target",
      },
      {
        title: "Incremental modernization",
        description:
          "Legacy systems evolved safely, strangler-style no big-bang rewrites.",
        icon: "git-branch",
      },
      {
        title: "Process automation",
        description:
          "Manual, error-prone workflows replaced with reliable digital ones.",
        icon: "zap",
      },
      {
        title: "Unified data",
        description:
          "Silos connected into a single source of truth with self-serve analytics.",
        icon: "database",
      },
      {
        title: "Change that sticks",
        description:
          "Training and champion programs so adoption survives the launch.",
        icon: "users",
      },
      {
        title: "AI, pragmatically",
        description:
          "Automation and AI applied where it demonstrably pays not for the press release.",
        icon: "sparkles",
      },
    ],
    processSteps: [
      {
        title: "Vision & baseline",
        description:
          "Define target outcomes and honestly assess current processes, systems, and data.",
      },
      {
        title: "Roadmap",
        description:
          "Sequence initiatives by value and dependency into fundable, deliverable phases.",
      },
      {
        title: "Deliver in waves",
        description:
          "Cross-functional teams ship platform, process, and training changes together.",
      },
      {
        title: "Measure & compound",
        description:
          "Track outcome metrics, feed learnings forward, and expand what works.",
      },
    ],
    caseStudyTitle: "Full gym automation for IronPeak Fitness",
    caseStudySummary:
      "IronPeak ran five gyms on paper registers and phone-call renewals. We automated the entire member lifecycle QR turnstiles, subscription billing with eSewa and Khalti, class scheduling, and live dashboards cutting front-desk workload by 70%.",
    caseStudyResults: [
      { value: "-70%", label: "Front-desk workload" },
      { value: "+32%", label: "Membership renewals" },
      { value: "5", label: "Branches automated" },
    ],
    faqs: [
      {
        question: "How is this different from just building new software?",
        answer:
          "Software is one ingredient. Transformation engagements also redesign the processes around it, migrate and unify the data underneath it, and manage the people-side change because a new tool on an old process just digitizes the inefficiency.",
      },
      {
        question: "How long does digital transformation take?",
        answer:
          "The full journey is typically 12–36 months, but we structure it so the first improvements ship within a quarter. Early wins fund and build momentum for the deeper phases.",
      },
      {
        question: "What about our legacy systems?",
        answer:
          "We rarely recommend rip-and-replace. Using strangler-fig patterns, we modernize around legacy cores incrementally keeping the business running while risk stays contained.",
      },
      {
        question: "How do you measure success?",
        answer:
          "Each initiative gets baseline and target metrics up front cycle time, cost per transaction, NPS, revenue per employee. We report against them throughout, so value is visible, not assumed.",
      },
    ],
  },
] satisfies Service[];

export const projects = [
  {
    title: "Multi-Tenant KIOSK Banking Platform",
    slug: "kiosk-banking-platform",
    client: "Himalayan United Bank",
    industry: "Banking & Finance",
    year: "2025",
    featured: true,
    summary:
      "Self-service banking kiosks with integrated cash and cheque deposit built multi-tenant, so an entire network of banks and branches runs on one platform.",
    challenge:
      "Branch queues at Himalayan United were driving customers away: tellers spent most of their day on routine deposits, cash-handling errors triggered painful end-of-day reconciliations, and every new branch multiplied the cost. The bank wanted self-service kiosks that could accept cash and cheques reliably and a platform strong enough to offer to partner banks as a service, which meant true multi-tenancy from day one.",
    approach:
      "We started on the branch floor, not the whiteboard shadowing tellers and queue lines for a week to map exactly which transactions clogged branches and where deposits actually failed. That research shaped the two principles the whole platform is built on: reconciliation comes first, and hardware will misbehave. Every deposit is designed as an atomic, auditable transaction that can survive a jammed note, a power cut, or a dropped connection to the core banking system without ever losing money or trust.\n\nFor multi-tenancy, we isolated each bank's configuration, branding, device fleet, and settlement rules behind a strict tenant boundary, then abstracted the hardware layer cash recyclers, MICR cheque scanners, receipt printers behind a device API so new kiosk models can be certified without touching business logic. We piloted with two kiosks in one branch for six weeks, hardened everything the pilot surfaced, and only then scaled the fleet.",
    solution:
      "The platform pairs a touch kiosk application with integrated cash recyclers and MICR cheque scanners, connected to each bank's core banking system through a resilient transaction gateway with store-and-forward for network outages. A central console manages the whole fleet: device health, cash levels, cheque image review, tenant configuration, and real-time reconciliation dashboards. Customers authenticate by card or QR, deposit cash or cheques in under a minute, and get instant receipts and SMS confirmation 24 hours a day.",
    results: [
      { value: "68%", label: "Shorter branch queues" },
      { value: "24/7", label: "Deposit availability" },
      { value: "6", label: "Banks on one platform" },
    ],
    tags: [
      "Custom Software",
      "Kiosk",
      "Multi-tenant",
      "Payments",
      "Hardware Integration",
    ],
    serviceSlug: "custom-software-development",
    testimonialQuote:
      "The kiosks simply work through power cuts, network drops, and festival-season rushes. Converge understood banking operations at a depth we didn't expect from a software partner.",
    testimonialAuthor: "Rajesh Shrestha",
    testimonialRole: "Head of Digital Banking, Himalayan United Bank",
  },
  {
    title: "Full Gym Automation & Management System",
    slug: "gym-automation-system",
    client: "IronPeak Fitness",
    industry: "Fitness & Wellness",
    year: "2024",
    featured: true,
    summary:
      "End-to-end automation for a growing Kathmandu fitness chain memberships, access control, billing, class scheduling, and a member app on one platform.",
    challenge:
      "IronPeak was growing fast and drowning in paper. Memberships lived in registers, renewals were chased by phone, front desks queued at peak hours checking people in manually, and the owners had no reliable picture of attendance or revenue across branches. Expired members walked in unnoticed; loyal ones churned because nobody knew their renewal was due.",
    approach:
      "We spent the first week working the front desk at their busiest branch every manual touchpoint went on an automation map, ranked by how much time it burned and how much revenue it leaked. That map became the roadmap: automate check-in first (the daily pain), then billing and renewals (the revenue leak), then scheduling and analytics (the growth levers).\n\nTwo design rules ran through everything. First, the front desk should be optional any member action should be possible from the app or the turnstile. Second, the system had to keep working when the internet didn't: access control validates locally and syncs when connectivity returns, because a member locked out by a network blip never forgives the brand.",
    solution:
      "The platform covers the full member lifecycle: sign-up and KYC on a tablet, QR and biometric turnstile access, subscription billing with eSewa and Khalti integration, automated renewal reminders, class and trainer scheduling, and attendance analytics per branch. Members get a mobile app with their pass, class bookings, and payment history; owners get dashboards showing live occupancy, revenue, churn risk, and trainer utilization across all five branches.",
    results: [
      { value: "-70%", label: "Front-desk workload" },
      { value: "+32%", label: "Membership renewals" },
      { value: "5", label: "Branches automated" },
    ],
    tags: [
      "Digital Transformation",
      "Automation",
      "Mobile App",
      "Payments",
      "IoT",
    ],
    serviceSlug: "digital-transformation",
    testimonialQuote:
      "Our front desk used to be a bottleneck; now it's a welcome desk. Renewals happen by themselves, and I can see every branch's numbers from my phone.",
    testimonialAuthor: "Anisha Gurung",
    testimonialRole: "Founder, IronPeak Fitness",
  },
  {
    title: "Real-Time Fleet Operations Platform",
    slug: "meridian-fleet-platform",
    client: "Meridian Logistics",
    industry: "Transportation & Logistics",
    year: "2025",
    featured: true,
    summary:
      "A unified operations platform replacing five disconnected tools live tracking for 400+ vehicles, automated route optimization, and driver mobile apps.",
    challenge:
      "Meridian's dispatch team coordinated 400+ vehicles through five separate systems and spreadsheets. Route planning was manual, customer ETAs were guesses, and a single dispatcher error could cascade across the day's schedule.",
    approach:
      "Before designing anything, our team rode along with drivers and sat with dispatchers through full shifts. The insight that shaped the product: dispatchers didn't need more data they needed fewer decisions. So we designed the platform exception-first: the system plans and re-plans routes continuously, and humans only see the cases that genuinely need judgment.\n\nWe de-risked the migration by running the new platform in shadow mode alongside the old tools for a month, comparing its route plans against dispatcher decisions daily until the team trusted it then cut over one region at a time.",
    solution:
      "We built a real-time operations platform: live GPS ingestion, an optimization engine that continuously re-plans routes as conditions change, dispatcher dashboards with exception-first workflows, and mobile apps that give drivers turn-by-turn plans and digital proof of delivery.",
    results: [
      { value: "38%", label: "Faster dispatch cycles" },
      { value: "$1.2M", label: "Annual fuel savings" },
      { value: "4.8★", label: "Driver app rating" },
    ],
    tags: ["Custom Software", "React", "Node.js", "PostgreSQL", "AWS"],
    serviceSlug: "custom-software-development",
    testimonialQuote:
      "Converge didn't just build software they understood dispatch operations better than some people who've worked in logistics for years. The platform paid for itself in under a year.",
    testimonialAuthor: "Sarah Whitfield",
    testimonialRole: "COO, Meridian Logistics",
  },
  {
    title: "Patient Portal & Digital Intake",
    slug: "northgate-patient-portal",
    client: "Northgate Health",
    industry: "Healthcare",
    year: "2025",
    featured: false,
    summary:
      "Online scheduling, digital intake, and operational analytics for a 12-clinic network integrated with their EHR and HIPAA-compliant end to end.",
    challenge:
      "Every appointment at Northgate's twelve clinics started with a phone call and a clipboard. Front-desk teams re-keyed paper forms into the EHR, patients repeated their information at every visit, and leadership had no operational visibility across locations.",
    approach:
      "Healthcare projects live or die on clinical workflow fit, so we embedded with front-desk staff and nurses at three clinics before writing requirements. Two failed vendor projects had made the staff skeptical our counter was to ship something useful to them (not just to patients) in the first six weeks: a digital intake screen that eliminated re-keying into the EHR.\n\nCompliance was designed in, not bolted on: every data flow was mapped against HIPAA requirements up front, with audit trails and access controls built into the architecture from the first sprint.",
    solution:
      "Across three delivery waves we shipped online scheduling with real-time availability, digital intake that writes directly to the EHR, automated reminders that cut no-shows, and a cross-clinic operations dashboard all engineered to HIPAA requirements with full audit trails.",
    results: [
      { value: "71%", label: "Bookings self-served" },
      { value: "-42%", label: "Front-desk admin time" },
      { value: "-35%", label: "No-show rate" },
    ],
    tags: ["Digital Transformation", "Next.js", "HL7 FHIR", "Azure", "HIPAA"],
    serviceSlug: "digital-transformation",
    testimonialQuote:
      "Our staff was skeptical after two failed vendor projects. Converge won them over by shipping something useful every few weeks and actually listening to the front desk.",
    testimonialAuthor: "Dr. Alan Reyes",
    testimonialRole: "Chief Medical Officer, Northgate Health",
  },
  {
    title: "Data-Center Exit to AWS",
    slug: "atlas-cloud-migration",
    client: "Atlas Retail Group",
    industry: "Retail",
    year: "2024",
    featured: false,
    summary:
      "Seventy workloads migrated from an expiring data center to AWS in seven months zero unplanned downtime across 46 stores, and 34% lower run costs.",
    challenge:
      "A data-center lease expiring in nine months put a hard deadline on Atlas's infrastructure. Point-of-sale, e-commerce, and inventory systems for 46 stores had to move without disrupting trading and the CFO wanted the cloud bill lower than the lease, not higher.",
    approach:
      "Hard-deadline migrations fail on surprises, so we spent the first six weeks purely on discovery: every workload inventoried, every dependency mapped, every cutover rehearsed in a staging environment before it happened for real. Wave order was chosen by risk boring internal systems first to prove the pipeline, revenue-critical retail systems last, once the process was routine.\n\nCost discipline was engineered in from the start rather than optimized later: right-sizing, reserved capacity, and per-business-unit cost tagging were part of each workload's migration checklist, not a post-launch project.",
    solution:
      "We stood up a secure AWS landing zone as code, mapped dependencies across all 70 workloads, and executed a five-wave migration with rehearsals and rollback plans for each. Right-sizing, reserved capacity, and storage tiering were engineered in from the start, with per-business-unit cost visibility.",
    results: [
      { value: "34%", label: "Lower infrastructure cost" },
      { value: "0", label: "Unplanned downtime" },
      { value: "2mo", label: "Ahead of deadline" },
    ],
    tags: ["Cloud Solutions", "AWS", "Terraform", "Kubernetes", "FinOps"],
    serviceSlug: "cloud-solutions",
    testimonialQuote:
      "Every migration horror story we'd braced for simply didn't happen. Cutovers were non-events. Finance got cost dashboards they still use every month.",
    testimonialAuthor: "James Okafor",
    testimonialRole: "VP of Technology, Atlas Retail Group",
  },
  {
    title: "Technology Strategy & Compliance Roadmap",
    slug: "finedge-technology-strategy",
    client: "FinEdge Capital",
    industry: "Financial Services",
    year: "2024",
    featured: false,
    summary:
      "A 6-week assessment and 18-month roadmap that redeployed 27% of IT spend, remediated security gaps, and cleared the path to SOC 2 certification.",
    challenge:
      "FinEdge's technology budget had doubled in three years across overlapping tools, shadow IT, and unmanaged vendor contracts while an upcoming institutional client demanded SOC 2 within a year.",
    approach:
      "Assessments are only as good as the data underneath them, so we refused to work from org charts and vendor lists alone. We inventoried actual usage login analytics, spend records, data flows which is how fourteen redundant tools and three unmanaged shadow-IT systems surfaced. Findings were pressure-tested in workshops with the people who used each system before anything went in the report.\n\nThe roadmap was built backward from two fixed points: the SOC 2 audit date and the board's budget cycle. Every initiative was sized, costed, and sequenced so the CFO could fund it quarter by quarter which is why it actually got executed.",
    solution:
      "Our consultants inventoried every system, contract, and data flow; benchmarked spend; and ran leadership workshops to align technology with the firm's growth strategy. The resulting roadmap sequenced consolidation, security remediation, and SOC 2 preparation into fundable quarters with our advisors supporting execution.",
    results: [
      { value: "27%", label: "IT spend redeployed" },
      { value: "SOC 2", label: "Certified on schedule" },
      { value: "14", label: "Redundant tools retired" },
    ],
    tags: ["IT Consulting", "Security", "SOC 2", "FinOps"],
    serviceSlug: "it-consulting",
    testimonialQuote:
      "The assessment paid for itself before it was finished. For the first time, our board sees technology as an investment portfolio instead of a cost center.",
    testimonialAuthor: "Michelle Tran",
    testimonialRole: "CFO, FinEdge Capital",
  },
  {
    title: "IoT Analytics for Smart Manufacturing",
    slug: "bluepeak-iot-analytics",
    client: "Bluepeak Manufacturing",
    industry: "Manufacturing",
    year: "2025",
    featured: false,
    summary:
      "Sensor data from three plants unified into a real-time analytics platform predictive maintenance that cut unplanned line stoppages by more than half.",
    challenge:
      "Bluepeak's production lines generated terabytes of sensor data that went nowhere. Maintenance was calendar-based, so teams serviced healthy machines while failing ones halted production each unplanned stoppage costing roughly $40,000 an hour.",
    approach:
      "Industry 4.0 projects usually drown in platform-building before delivering value, so we inverted the order: pick the three failure modes that cost the most (bearing wear, belt tension, thermal drift), instrument for those, and prove the predictions pay before generalizing the platform. Plant managers saw live dashboards within ten weeks.\n\nWe also refused to let the models be a black box every anomaly alert links to the sensor traces behind it, because maintenance crews don't act on predictions they can't interrogate. Adoption, not accuracy, is what cuts downtime.",
    solution:
      "We built an ingestion pipeline streaming 12,000 sensors into a cloud time-series platform, dashboards giving plant managers live line visibility, and anomaly-detection models that flag developing failures days in advance turning maintenance from calendar-driven to condition-driven.",
    results: [
      { value: "-57%", label: "Unplanned stoppages" },
      { value: "$3.4M", label: "First-year savings" },
      { value: "12k", label: "Sensors streaming live" },
    ],
    tags: [
      "Custom Software",
      "IoT",
      "Python",
      "Time-series",
      "Machine Learning",
    ],
    serviceSlug: "custom-software-development",
    testimonialQuote:
      "We'd been told 'Industry 4.0' would take years and eight figures. Converge had live dashboards in front of plant managers in ten weeks.",
    testimonialAuthor: "Robert Castellanos",
    testimonialRole: "Director of Operations, Bluepeak Manufacturing",
  },
  {
    title: "Legacy ERP Modernization",
    slug: "veridian-erp-modernization",
    client: "Veridian Energy",
    industry: "Energy & Utilities",
    year: "2023",
    featured: false,
    summary:
      "A 20-year-old ERP modernized strangler-style into cloud services field operations went mobile and month-end close dropped from nine days to two.",
    challenge:
      "Veridian ran on a heavily customized, 20-year-old ERP that only two employees fully understood. Field crews carried paper work orders; finance spent nine days closing each month; and every integration was a fragile point-to-point script.",
    approach:
      "The tempting move rewrite the ERP was the one we ruled out first. Twenty years of undocumented business rules made a big-bang replacement a bet-the-company risk. Instead we mapped the system into seams: which capabilities could be extracted cleanly (field service, work orders), which had to stay put for now (general ledger), and what data-ownership rules would keep both worlds consistent during the transition.\n\nEach extracted service ran in parallel with its legacy module until the numbers matched for a full cycle only then did the old module go read-only. Momentum came from sequencing: field-service first, because paper work orders were the most visible pain, and its success funded organizational patience for the deeper financial modules.",
    solution:
      "Rather than a high-risk rip-and-replace, we modernized incrementally: an API layer over the legacy core, field-service and work-order management extracted into modern cloud services with mobile apps, and automated financial data flows retiring legacy modules one by one as replacements proved themselves.",
    results: [
      { value: "9→2", label: "Days to close the month" },
      { value: "100%", label: "Field crews on mobile" },
      { value: "-63%", label: "Integration incidents" },
    ],
    tags: ["Digital Transformation", "Legacy Modernization", "APIs", "Mobile"],
    serviceSlug: "digital-transformation",
    testimonialQuote:
      "Converge modernized the systems our whole company runs on without a single day of disruption. I still don't quite know how they pulled that off.",
    testimonialAuthor: "Patricia Nwosu",
    testimonialRole: "CIO, Veridian Energy",
  },
] satisfies SeedProject[];

export const testimonials = [
  {
    quote:
      "The kiosks simply work through power cuts, network drops, and festival-season rushes. Converge understood banking operations at a depth we didn't expect from a software partner.",
    authorName: "Rajesh Shrestha",
    authorRole: "Head of Digital Banking",
    company: "Himalayan United Bank",
    featured: true,
    order: 1,
  },
  {
    quote:
      "Our front desk used to be a bottleneck; now it's a welcome desk. Renewals happen by themselves, and I can see every branch's numbers from my phone.",
    authorName: "Anisha Gurung",
    authorRole: "Founder",
    company: "IronPeak Fitness",
    featured: true,
    order: 2,
  },
  {
    quote:
      "Converge didn't just build software they understood dispatch operations better than some people who've worked in logistics for years. The platform paid for itself in under a year.",
    authorName: "Sarah Whitfield",
    authorRole: "COO",
    company: "Meridian Logistics",
    featured: true,
    order: 3,
  },
  {
    quote:
      "Our staff was skeptical after two failed vendor projects. Converge won them over by shipping something useful every few weeks and actually listening to the front desk.",
    authorName: "Dr. Alan Reyes",
    authorRole: "Chief Medical Officer",
    company: "Northgate Health",
    featured: true,
    order: 4,
  },
  {
    quote:
      "Every migration horror story we'd braced for simply didn't happen. Cutovers were non-events. Finance got cost dashboards they still use every month.",
    authorName: "James Okafor",
    authorRole: "VP of Technology",
    company: "Atlas Retail Group",
    featured: false,
    order: 5,
  },
  {
    quote:
      "The assessment paid for itself before it was finished. For the first time, our board sees technology as an investment portfolio instead of a cost center.",
    authorName: "Michelle Tran",
    authorRole: "CFO",
    company: "FinEdge Capital",
    featured: false,
    order: 6,
  },
  {
    quote:
      "We'd been told 'Industry 4.0' would take years and eight figures. Converge had live dashboards in front of plant managers in ten weeks.",
    authorName: "Robert Castellanos",
    authorRole: "Director of Operations",
    company: "Bluepeak Manufacturing",
    featured: false,
    order: 7,
  },
  {
    quote:
      "Converge modernized the systems our whole company runs on without a single day of disruption. I still don't quite know how they pulled that off.",
    authorName: "Patricia Nwosu",
    authorRole: "CIO",
    company: "Veridian Energy",
    featured: false,
    order: 8,
  },
] satisfies Testimonial[];

export const authors = [
  {
    name: "Priya Raghavan",
    role: "Chief Technology Officer",
    bio: "Priya leads engineering at Converge Solutions. Before Converge, she spent a decade building large-scale distributed systems in fintech and healthcare.",
  },
  {
    name: "Dipesh Maharjan",
    role: "Founder & CEO",
    bio: "Dipesh founded Converge Solutions in Kathmandu in 2014 after a decade leading delivery teams for international clients, convinced that Nepali engineering could compete with anyone given honest process and real ownership.",
  },
  {
    name: "Sagar Koirala",
    role: "VP of Client Services",
    bio: "Sagar heads Converge's consulting practice, advising executive teams on technology strategy, cloud economics, and transformation programs across Nepal and abroad.",
  },
] satisfies Author[];

export const categories = [
  { name: "Cloud & Infrastructure", slug: "cloud-infrastructure" },
  { name: "Engineering", slug: "engineering" },
  { name: "Strategy", slug: "strategy" },
  { name: "Company News", slug: "company-news" },
] satisfies Category[];

export const articles = [
  {
    title:
      "The Real Reasons Your Cloud Bill Keeps Growing (and What to Do About It)",
    slug: "why-cloud-bills-grow",
    categorySlug: "cloud-infrastructure",
    authorName: "Sagar Koirala",
    publishedDate: "2026-06-18",
    readingTime: 7,
    featured: true,
    excerpt:
      "Cloud overspend is rarely one big mistake it's a hundred small defaults nobody owns. Here's where the money actually goes, and the FinOps practices that bring it back.",
    content:
      "## The bill nobody planned\n\nAlmost every cloud cost review we run finds the same pattern: no single catastrophic decision, but dozens of small defaults compounding quietly. Instances sized 'to be safe.' Dev environments running around the clock. Storage that was hot data three years ago and hasn't been touched since.\n\nIndividually, each is a rounding error. Together, they're routinely 25–40% of the bill.\n\n## Where the money actually goes\n\n**Over-provisioned compute.** Teams size for peak-plus-margin and never revisit. Utilization data usually shows fleets running at 15–20% meaning you're paying for five servers and using one.\n\n**Orphaned resources.** Load balancers for retired apps, unattached volumes, snapshots of machines that no longer exist. Nobody deletes what nobody owns.\n\n**Always-on non-production.** Dev and staging environments rarely need nights and weekends. That's 65% of the hours in a week spent computing nothing.\n\n**Storage without lifecycle policies.** Data lands in the fastest, priciest tier and stays there forever. Tiering policies are a one-time effort with permanent returns.\n\n**On-demand everything.** Stable baseline workloads on on-demand pricing leave 30–60% discounts from reserved capacity and savings plans on the table.\n\n## What actually works\n\nThe fix is less about heroic optimization than about visibility and ownership:\n\n1. **Tag everything, attribute everything.** Costs mapped to teams and products change behavior overnight. Engineers are excellent at optimizing numbers they can see.\n2. **Automate the janitorial work.** Scheduled shutdowns for non-production, lifecycle policies for storage, alerts for anomalies. Machines are better at this than checklists.\n3. **Make right-sizing routine.** A monthly 30-minute review of utilization outliers beats an annual optimization project every time.\n4. **Buy commitments against your baseline.** Once usage is stable and visible, reserved capacity is the closest thing to free money in infrastructure.\n\n## The mindset shift\n\nThe teams that keep cloud costs healthy treat cost as a first-class engineering metric reviewed alongside latency and error rates, not discovered in a finance escalation two quarters later. That cultural change outlasts any one-time cleanup.\n\nIf your bill has grown faster than your business for two consecutive quarters, it's time for a structured review. It usually pays for itself before it's finished.",
  },
  {
    title:
      "Strangler Figs, Not Big Bangs: A Safer Path to Legacy Modernization",
    slug: "strangler-fig-legacy-modernization",
    categorySlug: "engineering",
    authorName: "Priya Raghavan",
    publishedDate: "2026-05-27",
    readingTime: 8,
    featured: true,
    excerpt:
      "Full rewrites of legacy systems fail so often it's practically a law of software. The strangler-fig pattern offers a lower-risk route here's how we apply it in practice.",
    content:
      "## The rewrite trap\n\nEvery team living with a painful legacy system eventually hears the siren song: *let's just rewrite it properly.* It's almost always a mistake. Rewrites take twice as long as estimated, the legacy system keeps changing underneath them, and for years the business pays for two systems while benefiting from one.\n\nThe uncomfortable truth is that the legacy system encodes decades of business rules many undocumented, all load-bearing. A rewrite bets the company on rediscovering all of them at once.\n\n## The strangler-fig alternative\n\nNamed after the fig species that grows around a host tree, the strangler pattern modernizes a system from the outside in:\n\n1. **Put a facade in front.** An API gateway or routing layer through which all traffic flows. At first it just passes everything to the legacy core.\n2. **Extract one capability at a time.** Pick a bounded slice work orders, notifications, pricing and build its modern replacement. Route only that traffic to the new service.\n3. **Prove it, then move on.** The new slice runs in production, handling real load, while everything else stays put. If it fails, you route back. Risk is contained to the slice.\n4. **Retire the core gradually.** As slices move out, legacy modules go read-only, then get switched off. Eventually the old tree is hollow.\n\n## What makes it work in practice\n\n**Choose slices by seam, not by size.** The best first candidates have clear boundaries and few tangled dependencies reporting and notifications are classic starters. The worst are deeply entangled core entities; save those for when the pattern is proven.\n\n**Invest early in the data story.** The hardest part is rarely the code it's keeping data consistent while two systems share ownership. Change-data-capture and clear write-ownership rules per entity prevent most of the pain.\n\n**Keep a scoreboard.** Percentage of traffic on the new path, modules retired, incidents per system. Modernization programs die of invisibility; a scoreboard keeps sponsors funding them.\n\n## The payoff\n\nAt Veridian Energy, this approach took a 20-year-old ERP to modern cloud services with zero days of business disruption field crews went mobile and month-end close dropped from nine days to two, while the legacy core shrank quietly in the background.\n\nModernization doesn't have to be a bet-the-company event. Done strangler-style, it's just disciplined engineering one proven slice at a time.",
  },
  {
    title: "Building Software That Survives Power Cuts: Lessons from Kathmandu",
    slug: "offline-first-software-nepal",
    categorySlug: "engineering",
    authorName: "Priya Raghavan",
    publishedDate: "2026-04-15",
    readingTime: 6,
    featured: false,
    excerpt:
      "Building banking kiosks and access-control systems in Nepal taught us resilience lessons most Silicon Valley playbooks skip. They apply everywhere.",
    content:
      "## Where 'five nines' meets the real world\n\nMuch of the software industry designs for an imaginary world of stable power, fast networks, and users who retry politely. Build a banking kiosk for a branch in Kathmandu or an access turnstile for a gym during load-shedding season and that world evaporates. The machine must do the right thing when the power dies mid-transaction, when the network drops mid-sync, and when both come back in the wrong order.\n\nHere's what building for that reality taught us lessons we now apply to every system, everywhere, because networks fail in Texas too.\n\n## Lesson 1: Every operation is a transaction\n\nWhen a customer feeds cash into a kiosk, there is no acceptable version of 'the request failed, please try again.' The money is physically inside the machine. We design every such operation as an atomic, journaled transaction: the device records what it has accepted locally, durably, before any network call and reconciliation replays the journal until the core system confirms every rupee.\n\nThe generalized rule: identify the operations in your system where retry is not an option, and give them a durable local journal. You'll find more of them than you expect.\n\n## Lesson 2: Offline is a state, not an error\n\nOur gym access system validates memberships locally at the turnstile and syncs when connectivity returns. Members never notice a network outage which is the point. Systems that treat 'offline' as an exception path get exception-quality code there; systems that treat it as a first-class state get tested, reliable behavior.\n\nAsk of every feature: what should this do with no network? 'Show an error' is sometimes the right answer but it should be a decision, not a default.\n\n## Lesson 3: Recovery order matters more than uptime\n\nPower cuts end. What separates robust systems is what happens next: services that come back in the wrong order, queues that replay duplicates, clocks that drifted. We test recovery sequences explicitly kill the power mid-write in staging, on purpose, and watch what happens. The first time we did this, we found four bugs in an afternoon.\n\n## Lesson 4: Resilience is cheaper up front\n\nNone of this is expensive if it's designed in from the start a journal table, an idempotency key, a sync queue. Retrofitted after an incident, each becomes a migration project. The best time to buy insurance is before the fire.\n\n## The transferable insight\n\nBuilding in Nepal forces you to confront failure modes that better infrastructure lets you postpone but never actually removes. The AWS region outage, the fiber cut, the DDoS: they're load-shedding by another name. Software built where resilience isn't optional turns out to be exactly the software you want everywhere.",
  },
  {
    title:
      "How to Choose a Software Development Partner (From Someone Who Is One)",
    slug: "choosing-software-development-partner",
    categorySlug: "strategy",
    authorName: "Dipesh Maharjan",
    publishedDate: "2026-03-09",
    readingTime: 6,
    featured: false,
    excerpt:
      "We've won deals and lost deals, inherited great codebases and disasters. Here's the evaluation checklist we'd use if we were on the buying side.",
    content:
      "## An honest guide from the other side of the table\n\nAfter a decade of pitches and of inheriting projects from partners who over-promised we have strong opinions about how this decision should be made. Here's the checklist we'd use ourselves.\n\n## Signals worth trusting\n\n**They talk about your business before their stack.** A partner who leads with technology choices before understanding your goals is selling inventory, not solving problems.\n\n**The people in the pitch are the people on the project.** Ask directly: who exactly will work on this? Agencies that sell senior faces and staff junior benches are the industry's oldest trick.\n\n**They ship small and early.** Ask what you'll see after three weeks. The right answer is working software, however modest. The wrong answer is a document.\n\n**They'll tell you 'no.'** Ask about a project they turned down or descoped, and why. Partners who never push back are ones who bill for everything and warn about nothing.\n\n**Their references answer one question well:** *would you hire them again without a competitive process?* Anything but an immediate yes is a no.\n\n## Red flags that cost real money\n\n- Fixed-price quotes produced without discovery someone will pay for that guess, and it's usually you.\n- Vague ownership terms. You should own all code, infrastructure, and accounts from day one, unambiguously.\n- No opinion on maintainability. If they don't ask who will run the system in year three, they're building for handoff, not for you.\n- Estimates dramatically lower than everyone else's. That's not efficiency; that's a change-order strategy.\n\n## The questions that separate finalists\n\n1. Walk me through a project that went wrong. What did you do? (You're listening for honesty and recovery, not perfection.)\n2. How will we see progress, and how often? (Weekly working demos, or it isn't real.)\n3. What will you need from us to succeed? (Good partners demand your time and decisions. Ones who say 'nothing, we've got it' are hiding the ball.)\n4. How do we exit this relationship cleanly if we need to? (Confident partners have a good answer, because clean exits are how they'd want to be treated.)\n\n## The bottom line\n\nYou're not buying code you're renting judgment. Optimize for a partner whose incentives, transparency, and habits you'd trust when things go sideways, because on any project worth doing, at some point they will.",
  },
  {
    title: "Zero Trust for Mid-Size Companies: A Pragmatic Starting Point",
    slug: "zero-trust-pragmatic-guide",
    categorySlug: "cloud-infrastructure",
    authorName: "Priya Raghavan",
    publishedDate: "2026-02-11",
    readingTime: 7,
    featured: false,
    excerpt:
      "Zero trust has a marketing problem: it sounds like an enterprise-only moonshot. In practice, mid-size companies can capture most of the value with four focused moves.",
    content:
      "## Beyond the buzzword\n\nStrip away the vendor noise and zero trust is one idea: stop treating the network as the security boundary. No device, user, or service is trusted because of where it sits every access is verified, every time.\n\nFor mid-size companies, the good news is that you don't need a three-year program. Four moves capture most of the value.\n\n## Move 1: Identity is the new perimeter\n\nSingle sign-on plus enforced MFA across every business system is the highest-leverage security investment available today. Phishing-resistant MFA (hardware keys or passkeys) for admins and finance roles first. If you do nothing else this quarter, do this.\n\n## Move 2: Least privilege, enforced by default\n\nAudit who can access what, and cut ruthlessly. Standing admin rights should be rare and time-boxed just-in-time elevation for the moments that need it. In the cloud, this means scoped roles instead of shared root accounts, and service accounts with exactly the permissions they use.\n\n## Move 3: Assume the endpoint is hostile\n\nManaged devices with disk encryption, patching, and endpoint detection enforced as a condition of access, not a policy document. Access from unmanaged or non-compliant devices gets stepped-down permissions or blocked.\n\n## Move 4: Segment what matters\n\nFull microsegmentation is overkill for most mid-size environments. Segmenting the crown jewels isn't: production databases, financial systems, and backups should live in network segments that ordinary corporate traffic simply cannot reach.\n\n## What this buys you\n\nMost breaches at mid-size companies follow the same script: one phished credential, then lateral movement through a flat network to whatever pays. Each move above breaks a link in that chain stolen passwords stop working, compromised accounts hit walls, malware-ridden laptops lose access, and the crown jewels sit behind doors that don't open from the corporate LAN.\n\nZero trust isn't a product you buy. It's a posture you adopt incrementally and the first increments are neither expensive nor exotic.",
  },
  {
    title: "Weekly Demos Are the Most Underrated Practice in Software Delivery",
    slug: "weekly-demos-software-delivery",
    categorySlug: "engineering",
    authorName: "Priya Raghavan",
    publishedDate: "2026-01-28",
    readingTime: 5,
    featured: false,
    excerpt:
      "No ceremony we run does more for project health than the weekly demo. It sounds too simple to matter which is exactly why most teams skip it.",
    content:
      "## The simplest forcing function we know\n\nEvery Converge project, regardless of size, has a standing weekly demo: thirty minutes, working software only, client stakeholders in the room. No slides, no status decks, no 'almost done' claims. If it doesn't run, it doesn't get demoed.\n\nIt sounds almost too basic to be a differentiator. In practice it changes everything about how a project behaves.\n\n## What the demo actually does\n\n**It makes progress unfakeable.** Status reports can drift from reality for months. A demo can't. 'Ninety percent done' meets its natural predator when someone has to click the button live.\n\n**It surfaces misunderstandings while they're cheap.** Every project has moments where the built thing and the imagined thing diverge. Caught at week two, that's a conversation. Caught at month four, it's a crisis and a change order.\n\n**It forces continuous integration for real.** Demoing weekly means the system must *work* weekly branches merged, environments deployable, data realistic. The discipline compounds silently in quality.\n\n**It keeps stakeholders engaged.** Clients who watch their product grow week by week make faster decisions, give sharper feedback, and become advocates internally. Absent stakeholders are the root cause of more failed projects than bad code ever was.\n\n## Making them work\n\n- Demo from a deployed environment, never a laptop. The point is proving the system runs.\n- Let different team members drive. It spreads ownership and keeps one person from becoming the project's single narrator.\n- Show the rough edges. Trust comes from honesty about what's unfinished, not from stagecraft.\n- End with the same question every week: *is this still the most valuable thing we could build next?*\n\n## The compounding effect\n\nNone of this is glamorous. But after 150+ projects, the correlation is impossible to ignore: projects with disciplined weekly demos land on time and on trust; projects that let demos slip drift quietly until the drift is expensive. Thirty minutes a week is the cheapest insurance in software.",
  },
  {
    title:
      "Converge Solutions Turns Twelve: 150 Projects, Six Banks, and One Big Lesson",
    slug: "converge-twelve-years",
    categorySlug: "company-news",
    authorName: "Dipesh Maharjan",
    publishedDate: "2026-01-10",
    readingTime: 4,
    featured: false,
    excerpt:
      "Twelve years ago Converge was three engineers in a borrowed room in Kathmandu. This year our kiosk platform serves six banks and our client retention hit 98%. Here's what we've learned.",
    content:
      "## Twelve years in\n\nConverge Solutions turned twelve this month. We marked it the way we mark most things shipping but a birthday is a fair excuse to look back at what three engineers in a borrowed room in Kathmandu have become: a 40-person team whose software runs banking kiosks across six banks, tracks fleets on three continents, and checks thousands of gym members through turnstiles every morning.\n\n## What the numbers say\n\nThis year our client retention reached 98%, our 150th project shipped, and our KIOSK banking platform the most technically demanding thing we've ever built crossed six tenant banks with zero reconciliation incidents since launch. Meanwhile our consulting practice guided two clients through SOC 2 and ISO 27001 certifications on schedule.\n\nWe're prouder of a quieter number: more than half of this year's new business came from referrals by existing clients. Marketing budgets can buy attention; only delivery buys that.\n\n## The one big lesson\n\nIf twelve years compress into a single lesson, it's this: **trust is an engineering practice.** It's built in weekly demos where clients see real software, in estimates that survive contact with reality, in code repositories that live under the client's name from day one, and in the occasional uncomfortable conversation where we recommend against the bigger project.\n\nEvery practice we're known for exists because trust demanded it. The technology changes every few years; that doesn't.\n\n## What's next\n\n2026 is a building year: we're growing our cloud and data engineering practices, expanding the kiosk platform into new markets, and hiring across engineering, design, and consulting in Kathmandu including remote roles. If building things that matter, honestly, sounds like your kind of work, our careers page is open.\n\nTo our clients in Nepal and around the world thank you for twelve years of hard problems and straight talk. Here's to the next twelve.",
  },
] satisfies SeedArticle[];

export const faqItems = [
  {
    question: "What services does Converge Solutions offer?",
    answer:
      "We offer four core services: custom software development (web, mobile, kiosk, and enterprise applications), IT consulting (strategy, architecture, and security advisory), cloud solutions (migration, modernization, and managed operations across AWS, Azure, and Google Cloud), and digital transformation (process automation, legacy modernization, and data unification). Most client relationships span more than one.",
    category: "General",
    order: 1,
  },
  {
    question: "Where are you located, and who do you work with?",
    answer:
      "Our headquarters and engineering team are in Naikap, Kathmandu, Nepal. About half our work is for organizations in Nepal banks, fitness chains, hospitals, retailers and half for international clients across North America, Europe, and Australia who want senior engineering at sensible rates.",
    category: "General",
    order: 2,
  },
  {
    question: "Do you work with international clients across time zones?",
    answer:
      "Yes, constantly. Nepal's time zone overlaps European mornings and North American evenings, and we run async-first: written decision logs, recorded demos, and a shared backlog you can inspect any time. Clients typically get 2–4 hours of live overlap daily plus full transparency in between.",
    category: "General",
    order: 3,
  },
  {
    question: "What industries do you know best?",
    answer:
      "Banking and finance (including KIOSK banking and payment integrations), healthcare, logistics, retail, manufacturing, and fitness/hospitality. What matters more than industry is fit: complex operational problems where software can produce measurable business results.",
    category: "General",
    order: 4,
  },
  {
    question: "How big is a typical engagement?",
    answer:
      "Anywhere from a four-week advisory assessment to multi-year product partnerships. Most delivery projects run 3–9 months to first production release with a team of 3–6 specialists, then continue with a smaller evolution team.",
    category: "Process",
    order: 5,
  },
  {
    question: "How do you price projects?",
    answer:
      "Advisory work is typically fixed-price. Delivery work is time-and-materials against a jointly owned backlog, with monthly budget checkpoints we've found this keeps incentives honest on both sides. Kathmandu-based senior teams also mean rates well below Western agencies for the same seniority. Either way: transparent estimates up front, no surprise invoices.",
    category: "Pricing",
    order: 6,
  },
  {
    question: "How do you communicate during projects?",
    answer:
      "Every project gets a weekly working-software demo, an open backlog you can inspect anytime, a shared Slack or Teams channel, and a monthly steering review covering budget and roadmap. You'll never need to ask for a status report the status is always visible.",
    category: "Process",
    order: 7,
  },
  {
    question: "Who owns the intellectual property?",
    answer:
      "You do all code, designs, documentation, and infrastructure configuration, from the first commit. Repositories and cloud accounts are created under your ownership, so there's never a handover cliff or a lock-in lever.",
    category: "Process",
    order: 8,
  },
  {
    question: "Can you integrate with hardware kiosks, turnstiles, sensors?",
    answer:
      "Yes, it's one of our specialties. We've integrated cash recyclers, MICR cheque scanners, biometric readers, QR turnstiles, receipt printers, and industrial IoT sensors always behind a device abstraction layer, and always designed to survive power cuts and network drops.",
    category: "Services",
    order: 9,
  },
  {
    question: "What does ongoing support look like after launch?",
    answer:
      "Three options: full managed operations (24/7 monitoring, patching, incident response), a monthly evolution retainer for continuous improvement, or a clean handover to your team with documentation and training. Most clients choose a blend that shifts toward self-sufficiency over time.",
    category: "Services",
    order: 10,
  },
  {
    question: "Can you work alongside our in-house team?",
    answer:
      "Yes, and we prefer it. Blended teams transfer knowledge continuously, and our exit standard is that your team can run and evolve everything we build. We measure ourselves by how little you need us afterward which, paradoxically, is why clients keep us around.",
    category: "Process",
    order: 11,
  },
  {
    question: "How do we get started?",
    answer:
      "Reach out through our contact page or book a demo directly. We'll schedule a 30-minute conversation about your goals, and if there's a fit, propose a short discovery engagement with a concrete, costed plan. We respond to every inquiry within one business day.",
    category: "General",
    order: 12,
  },
] satisfies FaqItem[];

export const careersPage = {
  heroTitle: "Do the best work of your career, from Kathmandu",
  heroText:
    "We're a team of 40+ engineers, designers, and consultants proving that world-class software gets built in Nepal. Real problems banking kiosks, fleet platforms, hospital systems senior colleagues, honest culture, and no bureaucracy.",
  cultureTitle: "How we work",
  cultureValues: [
    {
      title: "Craft over shortcuts",
      description:
        "We ship work we're proud to sign. Quality is a habit here, not a phase of the project.",
      icon: "gem",
    },
    {
      title: "Candor with care",
      description:
        "Honest feedback, honest estimates, honest mistakes. We tell clients and each other the truth.",
      icon: "message-circle",
    },
    {
      title: "Ownership",
      description:
        "Small teams with real authority. If you see it, you're empowered to fix it.",
      icon: "key",
    },
    {
      title: "Always learning",
      description:
        "Dedicated learning budget and time. Curiosity is a job requirement.",
      icon: "book-open",
    },
    {
      title: "Sustainable pace",
      description:
        "We plan honestly so sprints don't become marathons. Rested people do better work.",
      icon: "battery",
    },
    {
      title: "Global standards, local roots",
      description:
        "We compete with the world's best agencies and we're building that standard in Nepal, for Nepal.",
      icon: "globe",
    },
  ],
  hiringTitle: "How hiring works here",
  hiringSteps: [
    {
      title: "Apply",
      description:
        "Send your CV or just a portfolio and a few honest lines about why this role. We reply to every application within a week.",
    },
    {
      title: "Intro call",
      description:
        "Thirty minutes with the hiring manager: your story, our reality including the parts of the job that are hard.",
    },
    {
      title: "Craft session",
      description:
        "A technical interview or portfolio walkthrough with the team you'd actually join. No trick puzzles; real problems from real projects.",
    },
    {
      title: "Offer",
      description:
        "Clear terms, a transparent salary band, and time to decide. No exploding deadlines, ever.",
    },
  ],
  benefitsTitle: "What we offer",
  benefits: [
    {
      title: "Top-of-market pay",
      description:
        "Salaries benchmarked against Nepal's best tech employers, reviewed annually, plus performance bonus.",
      icon: "dollar-sign",
    },
    {
      title: "Festival bonus & SSF",
      description:
        "Dashain bonus, Social Security Fund contributions, and gratuity the full package, properly done.",
      icon: "piggy-bank",
    },
    {
      title: "Health cover for your family",
      description:
        "Medical insurance for you and your dependents, plus annual health checkups.",
      icon: "heart",
    },
    {
      title: "Learning budget",
      description:
        "Annual budget for courses, certifications, and conferences plus dedicated learning time each month.",
      icon: "graduation-cap",
    },
    {
      title: "Remote-flexible",
      description:
        "Work from home, our Naikap office, or hybrid we optimize for output, not desk presence.",
      icon: "globe",
    },
    {
      title: "Generous leave",
      description:
        "25 days annual leave plus national holidays and festival breaks. Time off means actually off.",
      icon: "sun",
    },
  ],
} satisfies CareersPage;

export const jobs = [
  {
    title: "Senior Full-Stack Engineer",
    slug: "senior-full-stack-engineer",
    department: "Engineering",
    location: "Kathmandu / Remote",
    type: "Full-time",
    postedDate: "2026-06-24",
    summary:
      "Build client products end to end from architecture through launch on a senior team with real ownership.",
    description:
      "You'll join a delivery team of 3–6 building custom platforms for clients in banking, logistics, healthcare, and fitness. You'll own features from architecture through production, demo your work to clients weekly, and mentor mid-level engineers along the way. Our stack centers on TypeScript, React/Next.js, Node.js, PostgreSQL, and AWS but we hire for judgment, not framework trivia.",
    responsibilities: [
      "Design and build full-stack features across client projects, from data model to UI",
      "Participate in discovery and architecture decisions with clients in the room",
      "Demo working software to client stakeholders weekly",
      "Uphold engineering standards: tests, code review, observability, documentation",
      "Mentor mid-level engineers through pairing and review",
    ],
    requirements: [
      "5+ years building production web applications",
      "Deep experience with TypeScript, React, and Node.js (or equivalent stacks and fast learning)",
      "Strong relational data modeling and API design skills",
      "Comfort communicating directly with non-technical stakeholders in English",
      "Experience with cloud platforms (AWS, Azure, or GCP)",
    ],
    niceToHave: [
      "Payment gateway or core banking integration experience",
      "Next.js and modern SSR patterns",
      "CI/CD and infrastructure-as-code experience",
    ],
  },
  {
    title: "Cloud Solutions Architect",
    slug: "cloud-solutions-architect",
    department: "Engineering",
    location: "Kathmandu / Remote",
    type: "Full-time",
    postedDate: "2026-06-10",
    summary:
      "Design landing zones, lead migrations, and make cloud economics work for clients across AWS and Azure.",
    description:
      "You'll be the technical lead on cloud engagements: designing secure landing zones, planning and executing migration waves, and building the FinOps practices that keep client bills sane. You'll work alongside our consultants in pre-sales discovery and own the architecture through delivery.",
    responsibilities: [
      "Design cloud architectures and landing zones (AWS and/or Azure), documented as code",
      "Lead workload assessments, dependency mapping, and migration wave planning",
      "Execute migrations with rehearsals, rollback plans, and zero-drama cutovers",
      "Establish monitoring, security guardrails, and cost management for client environments",
      "Advise clients on platform choices, trade-offs, and cloud economics",
    ],
    requirements: [
      "5+ years architecting production cloud environments",
      "Deep experience with AWS or Azure (both a plus), including networking and identity",
      "Fluency with Terraform or equivalent infrastructure-as-code",
      "Track record leading migrations of real production workloads",
      "Clear written and verbal communication for technical and executive audiences",
    ],
    niceToHave: [
      "Kubernetes at production scale",
      "FinOps certification or practice",
      "Security/compliance framework experience (SOC 2, ISO 27001)",
    ],
  },
  {
    title: "DevOps Engineer",
    slug: "devops-engineer",
    department: "Engineering",
    location: "Kathmandu / Remote",
    type: "Full-time",
    postedDate: "2026-05-28",
    summary:
      "Build the pipelines, platforms, and observability that let delivery teams ship daily with confidence.",
    description:
      "You'll build and run the delivery infrastructure behind our client projects: CI/CD pipelines, containerized environments, infrastructure as code, and the observability that makes production boring. You'll work across several project teams, raising the operational bar everywhere you go.",
    responsibilities: [
      "Build and maintain CI/CD pipelines for client projects (GitHub Actions, GitLab CI)",
      "Manage containerized workloads on Kubernetes and serverless platforms",
      "Codify infrastructure with Terraform; treat environments as cattle, not pets",
      "Implement monitoring, alerting, and incident runbooks for production systems",
      "Coach delivery teams on operational excellence and deployment practices",
    ],
    requirements: [
      "3+ years in DevOps/platform/SRE roles",
      "Strong Kubernetes and container experience in production",
      "Fluency with Terraform and at least one major cloud provider",
      "Scripting proficiency (Bash, Python, or TypeScript)",
      "On-call maturity: calm diagnosis, honest postmortems",
    ],
    niceToHave: [
      "Multi-tenant platform experience",
      "Security automation and supply-chain hardening",
      "Cost optimization tooling",
    ],
  },
  {
    title: "Flutter Mobile Engineer",
    slug: "flutter-mobile-engineer",
    department: "Engineering",
    location: "Kathmandu / Remote",
    type: "Full-time",
    postedDate: "2026-06-15",
    summary:
      "Ship the member apps, driver apps, and field tools our clients' customers touch every day.",
    description:
      "Our client platforms almost always include a mobile surface gym member apps, driver navigation, field-service tools. You'll own these end to end in Flutter: architecture, offline-first data sync, push notifications, payment integration, and store releases. You'll work inside delivery teams alongside backend engineers and designers.",
    responsibilities: [
      "Build and ship production Flutter apps for iOS and Android",
      "Design offline-first sync and local storage for unreliable network conditions",
      "Integrate payments (eSewa, Khalti, Stripe), maps, biometrics, and push notifications",
      "Own store submission, release management, and crash monitoring",
      "Collaborate with designers on smooth, performant UI",
    ],
    requirements: [
      "3+ years of mobile development, 2+ shipping Flutter apps to production",
      "Strong Dart plus solid understanding of native iOS/Android fundamentals",
      "Experience with offline sync, background tasks, and app performance profiling",
      "REST/GraphQL API integration experience",
      "A portfolio of shipped apps we can download",
    ],
    niceToHave: [
      "Payment gateway integrations in Nepal",
      "IoT/BLE device connectivity",
      "React Native experience",
    ],
  },
  {
    title: "UI/UX Designer",
    slug: "ui-ux-designer",
    department: "Design",
    location: "Kathmandu (Hybrid)",
    type: "Full-time",
    postedDate: "2026-06-02",
    summary:
      "Design interfaces for complex operational software where clarity is the feature and users have real jobs to do.",
    description:
      "Our clients' users are bank tellers, gym receptionists, dispatchers, and nurses people with demanding jobs who need software that gets out of the way. You'll own design on 2–3 concurrent projects: research, flows, prototypes, and polished UI, working shoulder to shoulder with engineers who ship your work weekly.",
    responsibilities: [
      "Run discovery research and usability sessions with real end users",
      "Design flows, wireframes, and high-fidelity UI for web, mobile, and kiosk products",
      "Build and maintain project design systems in Figma",
      "Iterate rapidly with engineers inside weekly delivery cycles",
      "Present design decisions to client stakeholders with clear rationale",
    ],
    requirements: [
      "4+ years designing shipped digital products",
      "A portfolio showing complex workflow or B2B/operational design",
      "Strong systems thinking: components, states, edge cases",
      "Comfort testing designs with real users and being wrong quickly",
      "Fluency in Figma and modern handoff practices",
    ],
    niceToHave: [
      "Front-end literacy (HTML/CSS/React)",
      "Accessibility expertise (WCAG)",
      "Kiosk or embedded interface design",
    ],
  },
  {
    title: "Technology Strategy Consultant",
    slug: "technology-strategy-consultant",
    department: "Consulting",
    location: "Kathmandu (Hybrid)",
    type: "Full-time",
    postedDate: "2026-05-19",
    summary:
      "Guide executive teams through technology strategy, assessments, and roadmaps that actually get executed.",
    description:
      "You'll lead advisory engagements: technology assessments, architecture reviews, cloud strategy, and transformation roadmaps for clients in Nepal and abroad. You'll interview stakeholders, analyze systems and spend, facilitate executive workshops, and write the recommendations our clients bet budgets on. This role suits a technologist who loves the why as much as the how.",
    responsibilities: [
      "Lead technology assessments: systems, spend, security posture, team capability",
      "Facilitate executive workshops aligning technology investment with strategy",
      "Produce prioritized, costed roadmaps clients can actually execute",
      "Support clients through vendor selection and negotiation",
      "Contribute to Converge's thought leadership and methodology",
    ],
    requirements: [
      "6+ years across engineering, architecture, or IT leadership roles",
      "Experience presenting to and advising C-level stakeholders",
      "Strong analytical writing in English your documents drive major decisions",
      "Breadth across cloud, security, data, and enterprise systems",
      "Consulting experience or consulting-adjacent client work",
    ],
    niceToHave: [
      "Banking/financial services domain knowledge",
      "Compliance framework experience (ISO 27001, SOC 2)",
      "FinOps or cloud economics expertise",
    ],
  },
  {
    title: "Engagement Manager",
    slug: "engagement-manager",
    department: "Consulting",
    location: "Kathmandu (Hybrid)",
    type: "Full-time",
    postedDate: "2026-04-30",
    summary:
      "Own client relationships and delivery health across a portfolio of projects the person both sides trust.",
    description:
      "You'll steward 3–4 concurrent client engagements: keeping delivery healthy, budgets honest, stakeholders aligned, and teams unblocked. You're the escalation point both clients and delivery teams trust part project leader, part relationship builder, part truth-teller. International clients mean some evening overlap calls; we balance that with flexible mornings.",
    responsibilities: [
      "Own engagement health: scope, budget, timeline, and client satisfaction",
      "Run steering reviews and manage executive stakeholder relationships",
      "Unblock delivery teams and broker priority decisions with clients",
      "Identify growth opportunities within accounts, honestly and without pushiness",
      "Contribute to proposals and engagement design for new clients",
    ],
    requirements: [
      "4+ years managing software delivery for external clients",
      "Fluency in agile delivery and enough technical depth to keep conversations honest",
      "Excellent facilitation and expectation-management skills in English",
      "Commercial awareness: budgets, contracts, change management",
      "Calm under pressure; allergic to surprises",
    ],
    niceToHave: [
      "Consulting or agency background",
      "PMP/PRINCE2 or equivalent",
      "Experience with international clients across time zones",
    ],
  },
  {
    title: "QA Automation Engineer",
    slug: "qa-automation-engineer",
    department: "Engineering",
    location: "Kathmandu / Remote",
    type: "Full-time",
    postedDate: "2026-06-15",
    summary:
      "Build the automated safety nets that let client projects ship weekly without fear.",
    description:
      "Quality at Converge is engineered, not inspected. You'll build test automation into client projects from sprint one: API and end-to-end suites, performance baselines, and the CI integration that makes green mean go. You'll work across teams, making quality a property of the system rather than a phase.",
    responsibilities: [
      "Design test strategies for new client projects, from unit to end-to-end",
      "Build and maintain automation suites (Playwright, Vitest/Jest, API testing)",
      "Integrate quality gates into CI/CD pipelines",
      "Establish performance and accessibility baselines",
      "Coach engineers on testable design and testing craft",
    ],
    requirements: [
      "3+ years in test automation for web applications",
      "Strong Playwright or Cypress experience, plus API-level testing",
      "Programming fluency in TypeScript or JavaScript",
      "CI/CD integration experience",
      "A pragmatist's eye for what to automate and what not to",
    ],
    niceToHave: [
      "Performance testing (k6, Artillery)",
      "Accessibility auditing",
      "Mobile and kiosk testing experience",
    ],
  },
] satisfies Job[];

export const aboutPage = {
  heroTitle: "World-class software, built in Kathmandu",
  heroText:
    "Converge Solutions was founded on a conviction: that Nepali engineering can compete with anyone given honest process, senior craft, and real ownership. Twelve years and 150+ projects later, our software runs banks, gyms, fleets, and hospitals across three continents.",
  storyTitle: "Our story",
  storyText:
    "Converge Solutions started in 2014 with three engineers and one borrowed room in Kathmandu. Our founder, Dipesh Maharjan, had spent a decade building software for international clients through other firms watching talented Nepali engineers do the work while the trust, the relationships, and the ownership lived elsewhere. Converge was built to close that gap: a firm where the people who build the software own the client relationship, the estimates are honest, and the code belongs to the client from day one.\n\nOur first client was a Kathmandu fitness studio that needed a simple membership tracker. That tracker became a platform, the platform became a five-branch automation system, and the relationship became the template for how we work: start where the pain is, ship something real quickly, and let results earn the next conversation.\n\nToday we're 40+ engineers, designers, and consultants in Naikap, Kathmandu, serving two kinds of clients with equal pride: Nepali institutions modernizing how the country works banks rolling out self-service kiosks, businesses going digital and international companies from North America to Australia who've discovered that senior engineering doesn't have to cost Silicon Valley rates.\n\nThe name reflects the mission: great outcomes happen where business insight and engineering excellence converge. That intersection is where we live and we're proving, project by project, that it can live in Kathmandu.",
  globalTitle: "From Kathmandu to the world",
  globalText:
    "Our engineering home is Naikap, Kathmandu and our software runs on three continents. A time zone that overlaps Europe's mornings and America's evenings, async-first habits, and twelve years of distributed delivery make distance a detail, not a barrier.",
  milestonesTitle: "The journey so far",
  milestones: [
    {
      year: "2014",
      title: "Three engineers, one borrowed room",
      description:
        "Converge is founded in Kathmandu with a single client a local fitness studio and a conviction: Nepali engineering can compete with anyone.",
    },
    {
      year: "2016",
      title: "First international client",
      description:
        "A US logistics firm takes a chance on a small Kathmandu team. The engagement still runs today our longest continuous partnership.",
    },
    {
      year: "2018",
      title: "The consulting practice opens",
      description:
        "Clients kept asking 'what should we build?' before 'build this' so advising became a first-class service, not a side conversation.",
    },
    {
      year: "2020",
      title: "Async-first, stress-tested",
      description:
        "Lockdowns proved the remote playbook we'd been running for years: not a single sprint missed, on any continent.",
    },
    {
      year: "2022",
      title: "Cloud practice and project #100",
      description:
        "Migrations and FinOps become a dedicated team. Our hundredth project ships the same quarter.",
    },
    {
      year: "2024",
      title: "Five gyms go fully digital",
      description:
        "IronPeak's automation platform launches QR turnstiles, auto-renewals, live dashboards. Front-desk queues simply disappear.",
    },
    {
      year: "2025",
      title: "KIOSK banking goes multi-tenant",
      description:
        "Six banks running on one platform. Cash and cheque deposits, 24/7, resilient through power cuts and festival rushes.",
    },
    {
      year: "2026",
      title: "150+ projects, 40+ people",
      description:
        "Named a top technology consultancy. The room is much bigger now; the conviction hasn't changed.",
    },
  ],
  valuesTitle: "What we believe",
  values: [
    {
      title: "Client-first, always",
      description:
        "We recommend what serves the client, even when it's smaller than what we could sell.",
      icon: "handshake",
    },
    {
      title: "Radical transparency",
      description:
        "Open backlogs, honest estimates, visible progress. Trust is built in daylight.",
      icon: "eye",
    },
    {
      title: "Engineering excellence",
      description:
        "Senior craft, tested code, boring reliability. Quality is our default setting.",
      icon: "gem",
    },
    {
      title: "Outcomes over output",
      description:
        "Success is measured in client results, not hours billed or features shipped.",
      icon: "target",
    },
    {
      title: "Teach everything",
      description:
        "We transfer knowledge relentlessly. Dependency is not a business model.",
      icon: "book-open",
    },
    {
      title: "Raise the flag",
      description:
        "Every project is proof of what Nepali engineering can do. We build accordingly.",
      icon: "globe",
    },
  ],
  team: [
    {
      name: "Dipesh Maharjan",
      role: "Founder & CEO",
      bio: "A decade delivering software for international clients before founding Converge in 2014. Dipesh still reviews every proposal and still answers his own email.",
      funFact:
        "Ask me about: the first invoice we ever sent it's framed above my desk.",
    },
    {
      name: "Priya Raghavan",
      role: "Chief Technology Officer",
      bio: "A decade building large-scale distributed systems in fintech and healthcare. Priya leads engineering standards, architecture, and our technical hiring bar.",
      funFact: "Ask me about: surviving a datacenter failover at 3 a.m. twice.",
    },
    {
      name: "Sagar Koirala",
      role: "VP of Client Services",
      bio: "Sagar heads the consulting practice and owns client outcomes across the portfolio. Former enterprise architect with a talent for translating between boardrooms and codebases.",
      funFact: "Ask me about: turning a 14-tool audit into a one-page roadmap.",
    },
    {
      name: "Elina Shakya",
      role: "Head of Design",
      bio: "Elina leads product design across all engagements, championing the users tellers, receptionists, dispatchers, nurses who live in the software we build.",
      funFact:
        "Ask me about: why bank tellers are Nepal's best usability testers.",
    },
  ],
  stats: [
    { value: "2014", label: "Founded in Kathmandu" },
    { value: "150+", label: "Projects delivered" },
    { value: "40+", label: "Specialists on staff" },
    { value: "98%", label: "Client retention" },
  ],
} satisfies AboutPage;

export const legalPages = {
  privacyPolicy: {
    title: "Privacy Policy",
    updatedDate: "2026-01-15",
    content:
      '## Introduction\n\nConverge Solutions ("we," "us," or "our") respects your privacy and is committed to protecting the personal information you share with us. This policy explains what we collect, why, and the choices you have. It applies to convergesolutions.com and to information collected in the course of providing our services.\n\n## Information we collect\n\n**Information you provide.** When you contact us, request a proposal or demo, subscribe to updates, or apply for a role, we collect the details you submit typically your name, email address, phone number, company, and message content.\n\n**Information collected automatically.** We use analytics tools to understand how visitors use our site: pages viewed, approximate location (city level), device and browser type, and referral source. Where analytics cookies are used, they are set only in accordance with applicable law.\n\n## How we use your information\n\nWe use personal information to respond to your inquiries, provide and improve our services, send communications you\'ve requested, evaluate job applications, and maintain the security of our systems. We do not sell personal information, and we do not share it with third parties for their own marketing.\n\n## Legal bases\n\nWhere applicable law requires a legal basis, we process personal information to perform a contract with you, with your consent, to comply with legal obligations, or in pursuit of legitimate interests (such as improving our services) balanced against your rights.\n\n## Data retention\n\nWe keep personal information only as long as needed for the purposes described here, then delete or anonymize it. Contact inquiries are typically retained for 24 months; applicant data for 12 months unless you ask us to keep it longer.\n\n## Your rights\n\nDepending on your location, you may have rights to access, correct, delete, or receive a copy of your personal information, and to object to or restrict certain processing. To exercise any of these, email privacy@convergesolutions.com we respond to all verified requests within 30 days.\n\n## Security\n\nWe protect personal information with industry-standard measures: encryption in transit and at rest, least-privilege access controls, and regular security reviews. No system is perfectly secure, but we treat your data with the same care we bring to our clients\' systems.\n\n## Contact\n\nQuestions about this policy or our practices: privacy@convergesolutions.com, or write to Converge Solutions, Naikap, Chandragiri, Kathmandu, Nepal.',
  },
  termsOfService: {
    title: "Terms of Service",
    updatedDate: "2026-01-15",
    content:
      '## Agreement to terms\n\nBy accessing convergesolutions.com (the "Site"), you agree to these Terms of Service. If you do not agree, please do not use the Site. Services we provide to clients are governed by separate written agreements; these terms cover use of the Site itself.\n\n## Use of the site\n\nYou may use the Site for lawful purposes only. You agree not to attempt to gain unauthorized access to any systems, interfere with the Site\'s operation, scrape content at scale, or use the Site to transmit malicious code or unsolicited communications.\n\n## Intellectual property\n\nAll content on the Site text, graphics, logos, and design is the property of Converge Solutions or its licensors and is protected by intellectual property laws. You may view and share links to our content; you may not republish it commercially without written permission.\n\n## Content and no warranties\n\nContent on the Site, including blog articles and case studies, is provided for general information only and does not constitute professional advice for your specific situation. The Site is provided "as is" without warranties of any kind, express or implied. We do not guarantee the Site will be uninterrupted, error-free, or free of harmful components.\n\n## Limitation of liability\n\nTo the maximum extent permitted by law, Converge Solutions shall not be liable for any indirect, incidental, consequential, or punitive damages arising from your use of the Site.\n\n## Third-party links\n\nThe Site may link to third-party websites. We are not responsible for their content or privacy practices, and a link does not imply endorsement.\n\n## Changes\n\nWe may update these terms from time to time. The "last updated" date at the top reflects the current version; continued use of the Site after changes constitutes acceptance.\n\n## Governing law\n\nThese terms are governed by the laws of Nepal. Any disputes shall be resolved in the courts of Kathmandu, Nepal.\n\n## Contact\n\nQuestions about these terms: legal@convergesolutions.com.',
  },
} satisfies Record<"privacyPolicy" | "termsOfService", LegalPage>;
