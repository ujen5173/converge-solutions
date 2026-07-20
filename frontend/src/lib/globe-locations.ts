/**
 * Delivery footprint plotted on the About page globe. Shared so the WebGL
 * scene, the detail panel, and the non-visual fallback list can never drift
 * apart.
 */
export interface GlobeLocation {
  name: string;
  /** Region label shown under the name — short enough for the hover chip. */
  note: string;
  country: string;
  /** One or two sentences shown in the detail panel once a pin is selected. */
  blurb: string;
  /** Headline facts for the panel; kept to two so the card never reflows. */
  facts: { label: string; value: string }[];
  lat: number;
  lon: number;
}

export const GLOBE_HQ: GlobeLocation = {
  name: "Kathmandu",
  note: "HQ",
  country: "Nepal",
  blurb:
    "Our home office and the centre of gravity for every engagement. Design, engineering, QA, and delivery all sit in one building on Lazimpat.",
  facts: [
    { label: "Team", value: "40+ people" },
    { label: "Since", value: "2014" },
  ],
  lat: 27.7,
  lon: 85.3,
};

export const GLOBE_CITIES: GlobeLocation[] = [
  {
    name: "San Francisco",
    note: "Product & platform",
    country: "United States",
    blurb:
      "Venture-backed product teams who need a second engineering pod that ships at their pace. Mostly greenfield platform work.",
    facts: [
      { label: "Overlap", value: "3 hrs daily" },
      { label: "Focus", value: "SaaS platforms" },
    ],
    lat: 37.8,
    lon: -122.4,
  },
  {
    name: "New York",
    note: "Fintech",
    country: "United States",
    blurb:
      "Payments and trading infrastructure where correctness matters more than velocity. Audited codebases, heavy test coverage.",
    facts: [
      { label: "Overlap", value: "4 hrs daily" },
      { label: "Focus", value: "Payments & risk" },
    ],
    lat: 40.7,
    lon: -74.0,
  },
  {
    name: "Toronto",
    note: "Healthcare",
    country: "Canada",
    blurb:
      "Clinical workflow tools and patient portals built to PHIPA and HIPAA expectations from the first commit.",
    facts: [
      { label: "Overlap", value: "4 hrs daily" },
      { label: "Focus", value: "Clinical systems" },
    ],
    lat: 43.7,
    lon: -79.4,
  },
  {
    name: "London",
    note: "Banking",
    country: "United Kingdom",
    blurb:
      "Core banking modernisation — moving batch mainframe processes onto event-driven services without a big-bang cutover.",
    facts: [
      { label: "Overlap", value: "6 hrs daily" },
      { label: "Focus", value: "Core banking" },
    ],
    lat: 51.5,
    lon: -0.1,
  },
  {
    name: "Dubai",
    note: "Logistics",
    country: "United Arab Emirates",
    blurb:
      "Freight and warehousing operators running on real-time tracking, customs integration, and a lot of offline-first mobile.",
    facts: [
      { label: "Overlap", value: "Full day" },
      { label: "Focus", value: "Freight & WMS" },
    ],
    lat: 25.2,
    lon: 55.3,
  },
  {
    name: "Singapore",
    note: "Payments",
    country: "Singapore",
    blurb:
      "Regional payment rails and merchant tooling across South-East Asia, with MAS compliance baked into the delivery process.",
    facts: [
      { label: "Overlap", value: "Full day" },
      { label: "Focus", value: "Payment rails" },
    ],
    lat: 1.35,
    lon: 103.8,
  },
  {
    name: "Sydney",
    note: "Fleet ops",
    country: "Australia",
    blurb:
      "Telematics and dispatch platforms for fleet operators — heavy on streaming data, mapping, and driver-facing mobile apps.",
    facts: [
      { label: "Overlap", value: "5 hrs daily" },
      { label: "Focus", value: "Telematics" },
    ],
    lat: -33.9,
    lon: 151.2,
  },
];

/** HQ first — the order the detail panel and the fallback list both use. */
export const GLOBE_ALL: GlobeLocation[] = [GLOBE_HQ, ...GLOBE_CITIES];
