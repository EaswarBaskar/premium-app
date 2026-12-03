export type LayoutType = "classic" | "cinematic" | "cartoon" | "royalscroll" | "magazine";

export type MarketplaceCategory =
  | "Cultural & Regional"
  | "Destination & Glam"
  | "Editorial & Minimal";

export interface CulturalSubPreset {
  id: string;
  label: string;
  description: string;
  defaultMessage: string;
  defaultEvents: Array<{ name: string; time: string }>;
}

export interface TemplatePreset {
  id: string;
  /** Display name stored in `invite.template` */
  name: string;
  /** CSS `data-theme` key used by InviteClient & InvitationMock */
  themeKey: string;
  /** CSS class key in LuxuryTemplateShowcase.module.css */
  showcaseStyleKey: string;
  /** Recommended structural layout (`classic`, `cinematic`, `royalscroll`, `magazine`, `cartoon`) */
  defaultLayout: LayoutType;
  category: MarketplaceCategory;
  badge: string;
  description: string;
  crestIcon: string;
  kicker: string;
  eyebrow: string;
  sampleFirstName: string;
  sampleSecondName: string;
  tagline: string;
  sampleDate: string;
  sampleVenue: string;
  subtitle: string;
  chips: string[];
  defaultMessage: string;
  defaultEvents: Array<{ name: string; time: string }>;
  subPresets?: CulturalSubPreset[];
}

export const MARKETPLACE_PRESETS: TemplatePreset[] = [
  {
    id: "south-indian-temple",
    name: "South Indian Temple",
    themeKey: "templeKalyanam",
    showcaseStyleKey: "themeTempleKalyanam",
    defaultLayout: "royalscroll",
    category: "Cultural & Regional",
    badge: "🪔 Cultural Flagship",
    description: "Temple gopuram, brass lamps & Kanjeevaram gold",
    crestIcon: "🪔",
    kicker: "SHUBHA MUHURTHAM · KALYANAM",
    eyebrow: "With the blessings of elders & ancestors",
    sampleFirstName: "Karthik",
    sampleSecondName: "Ananya",
    tagline: "Join us as two families unite in sacred tradition",
    sampleDate: "24 · 01 · 2027",
    sampleVenue: "Sri Kapaleeshwarar Mandapam, Chennai",
    subtitle: "Temple Heritage · Tamil Brahmin & Telugu Presets",
    chips: ["Temple Doors", "Ritual Presets", "Nadaswaram"],
    defaultMessage:
      "With the blessings of our parents and elders, we joyfully invite you to grace the auspicious Muhurtham and bless the couple.",
    defaultEvents: [
      { name: "Vratham & Haldi", time: "07:30" },
      { name: "Kashi Yatra & Oonjal", time: "09:00" },
      { name: "Shubha Muhurtham", time: "10:15" },
      { name: "Kalyana Virundhu (Feast)", time: "12:30" },
    ],
    subPresets: [
      {
        id: "tamil-brahmin",
        label: "Tamil Brahmin",
        description: "Vratham, Kashi Yatra, Oonjal & Muhurtham",
        defaultMessage:
          "Seek your presence and blessings as we celebrate the auspicious Tamil Kalyanam with traditional rituals, Nadaswaram & Kalyana Virundhu.",
        defaultEvents: [
          { name: "Janavasam & Nichayathartham", time: "18:30" },
          { name: "Vratham & Kashi Yatra", time: "07:30" },
          { name: "Oonjal & Kanyadaanam", time: "09:15" },
          { name: "Muhurtham & Mangalya Dharanam", time: "10:30" },
        ],
      },
      {
        id: "telugu-traditional",
        label: "Telugu Traditional",
        description: "Pelli Choopulu, Jeelakarra Bellam & Talambralu",
        defaultMessage:
          "With immense joy, our families invite you to witness the sacred Telugu Vivaham, Jeelakarra Bellam & Talambralu blessings.",
        defaultEvents: [
          { name: "Pellikoduku & Pellikuthuru", time: "08:00" },
          { name: "Kashi Yatra & Jeelakarra Bellam", time: "10:00" },
          { name: "Sumuhurtham", time: "11:15" },
          { name: "Talambralu & Vindu Bhojanam", time: "12:30" },
        ],
      },
    ],
  },
  {
    id: "islamic-nikah",
    name: "Islamic Nikah",
    themeKey: "islamicNikah",
    showcaseStyleKey: "themeIslamicNikah",
    defaultLayout: "classic",
    category: "Cultural & Regional",
    badge: "☪️ New Collection",
    description: "Emerald arabesque, crescent gold & Bismillah elegance",
    crestIcon: "☪",
    kicker: "BISMILLAH-IR-RAHMAN-IR-RAHIM",
    eyebrow: "With gratitude to Almighty Allah",
    sampleFirstName: "Zayd",
    sampleSecondName: "Aaliya",
    tagline: "Request the honour of your presence at their Nikah",
    sampleDate: "14 · 02 · 2027",
    sampleVenue: "Taj Falaknuma Courtyard, Hyderabad",
    subtitle: "Nikah & Walima · Emerald & Champagne Gold",
    chips: ["Arabesque Border", "Nikah + Walima", "Dua Wishes"],
    defaultMessage:
      "In the name of Allah, the Most Beneficent and Merciful, our families warmly invite you to share our joy at the sacred Nikah ceremony and Walima reception.",
    defaultEvents: [
      { name: "Mehndi & Dholki", time: "19:00" },
      { name: "Nikah Ceremony", time: "11:30" },
      { name: "Rukhsati", time: "16:00" },
      { name: "Dawat-e-Walima", time: "20:00" },
    ],
  },
  {
    id: "christian-wedding",
    name: "Christian Wedding",
    themeKey: "christianWedding",
    showcaseStyleKey: "themeChristianWedding",
    defaultLayout: "magazine",
    category: "Cultural & Regional",
    badge: "✝️ New Collection",
    description: "Ivory parchment, botanical laurel & cathedral grace",
    crestIcon: "✝",
    kicker: "HOLY MATRIMONY · FOREVER",
    eyebrow: "Together with their parents",
    sampleFirstName: "Daniel",
    sampleSecondName: "Hannah",
    tagline: "Invite you to witness their vows before God",
    sampleDate: "06 · 03 · 2027",
    sampleVenue: "St. Mary's Basilica & The Leela, Kochi",
    subtitle: "Church Vows & Reception · Pearl Ivory & Sage",
    chips: ["Cathedral Crest", "Church + Reception", "RSVP Ready"],
    defaultMessage:
      "Two hearts, one faith, and a lifetime together. We warmly invite you to join us for the Holy Matrimony service followed by dinner and dancing.",
    defaultEvents: [
      { name: "Roce / Bridal Shower", time: "18:00" },
      { name: "Holy Matrimony Service", time: "16:00" },
      { name: "Champagne Toast & Portraits", time: "17:45" },
      { name: "Grand Wedding Reception", time: "19:30" },
    ],
  },
  {
    id: "destination-goa",
    name: "Destination Wedding Goa",
    themeKey: "destinationGoa",
    showcaseStyleKey: "themeDestinationGoa",
    defaultLayout: "cinematic",
    category: "Destination & Glam",
    badge: "🌴 Destination",
    description: "Coastal sunset terracotta, palm gold & itinerary-first",
    crestIcon: "☀",
    kicker: "SUN, SEA & PHERAS · GOA",
    eyebrow: "Pack your linen & dancing shoes",
    sampleFirstName: "Rohan",
    sampleSecondName: "Tara",
    tagline: "Three days of sunset vows by the Arabian Sea",
    sampleDate: "19 · 12 · 2026",
    sampleVenue: "W Goa, Vagator Beach",
    subtitle: "Beachside Weekend · Travel & Dress Code Ready",
    chips: ["Travel Guide", "3-Day Itinerary", "Sunset Palette"],
    defaultMessage:
      "Sun-kissed vows, ocean breezes, and unforgettable nights. Join us in Goa for a three-day celebration of love, music, and coastal magic.",
    defaultEvents: [
      { name: "Welcome Sundowner & Pool Party", time: "16:30" },
      { name: "Haldi by the Palms", time: "10:30" },
      { name: "Beachside Sunset Pheras", time: "17:15" },
      { name: "Starlight Reception & Afterparty", time: "20:30" },
    ],
  },
  {
    id: "palace-wedding",
    name: "Palace Wedding",
    themeKey: "royalIndian",
    showcaseStyleKey: "themeRoyalKalyanam",
    defaultLayout: "royalscroll",
    category: "Destination & Glam",
    badge: "★ Most Popular",
    description: "Udaipur & Jaipur royal velvet maroon with 24K foil",
    crestIcon: "❖",
    kicker: "SHUBH VIVAH · ROYAL DARBAR",
    eyebrow: "Together with their families",
    sampleFirstName: "Aarav",
    sampleSecondName: "Meera",
    tagline: "Request the honour of your presence & blessings",
    sampleDate: "12 · 12 · 2026",
    sampleVenue: "The City Palace Courtyard, Udaipur",
    subtitle: "Rajwadi Heritage · Velvet Maroon & Gold",
    chips: ["Rajwadi Scroll", "Wax Seal", "Music Enabled"],
    defaultMessage:
      "With hearts full of gratitude, our families invite you to celebrate a royal union amidst timeless heritage, music, and warm hospitality.",
    defaultEvents: [
      { name: "Mehndi & Folk Evening", time: "15:00" },
      { name: "Sangeet Darbar", time: "20:00" },
      { name: "Baraat & Royal Pheras", time: "17:30" },
      { name: "Grand Reception Banquet", time: "20:30" },
    ],
  },
  {
    id: "bollywood-luxury",
    name: "Bollywood Luxury",
    themeKey: "bollywoodLuxury",
    showcaseStyleKey: "themeBollywoodLuxury",
    defaultLayout: "cinematic",
    category: "Destination & Glam",
    badge: "✨ Sangeet & Glam",
    description: "Obsidian velvet, spotlight gold & red-carpet drama",
    crestIcon: "★",
    kicker: "THE GRAND CELEBRATION · MUMBAI",
    eyebrow: "Lights, music & forever begins",
    sampleFirstName: "Kabir",
    sampleSecondName: "Kiara",
    tagline: "An unforgettable evening of glamour, dance & vows",
    sampleDate: "28 · 11 · 2026",
    sampleVenue: "Taj Lands End Ballroom, Mumbai",
    subtitle: "Red-Carpet Sangeet & Cocktail · Noir & Gold",
    chips: ["Cinematic Hero", "3D Particles", "Sangeet First"],
    defaultMessage:
      "Dress to dazzle and dance the night away! Join us for a glamorous celebration filled with music, laughter, and our forever story.",
    defaultEvents: [
      { name: "Cocktail & Red Carpet", time: "19:30" },
      { name: "Grand Sangeet Night", time: "21:00" },
      { name: "Wedding Varmala & Pheras", time: "18:00" },
      { name: "Black-Tie Afterparty", time: "22:00" },
    ],
  },
  {
    id: "floral-premium",
    name: "Floral Premium",
    themeKey: "gardenFloral",
    showcaseStyleKey: "themeGardenBotanical",
    defaultLayout: "classic",
    category: "Editorial & Minimal",
    badge: "🌸 Botanical Luxe",
    description: "Forest emerald, pressed botanicals & champagne foil",
    crestIcon: "❀",
    kicker: "A BEAUTIFUL PROMISE",
    eyebrow: "Joyfully invite you to celebrate",
    sampleFirstName: "Riya",
    sampleSecondName: "Aditya",
    tagline: "For the beginning of our forever",
    sampleDate: "18 · 10 · 2026",
    sampleVenue: "The Glasshouse Pavilion, Bangalore",
    subtitle: "Garden & Engagement · Emerald & Rose Gold",
    chips: ["Laurel Arch", "RSVP Ready", "Dress Code"],
    defaultMessage:
      "Surrounded by blooms and our favourite people, we invite you to celebrate our engagement and wedding festivities.",
    defaultEvents: [
      { name: "Botanical High Tea", time: "16:00" },
      { name: "Garden Ceremony", time: "17:30" },
      { name: "Glasshouse Dinner", time: "20:00" },
    ],
  },
  {
    id: "minimal-luxury",
    name: "Minimal Luxury",
    themeKey: "modernIvory",
    showcaseStyleKey: "themeMinimalLuxury",
    defaultLayout: "magazine",
    category: "Editorial & Minimal",
    badge: "✦ Haute Editorial",
    description: "Warm alabaster, Vogue-style serif & quiet luxury",
    crestIcon: "✧",
    kicker: "EDITION 01 · THE WEDDING",
    eyebrow: "Request the pleasure of your company",
    sampleFirstName: "Vikram",
    sampleSecondName: "Sana",
    tagline: "Intimate vows, timeless architecture & candlelight",
    sampleDate: "09 · 01 · 2027",
    sampleVenue: "Ahilya Fort, Maheshwar",
    subtitle: "Modern Editorial · Warm Ivory & Charcoal",
    chips: ["Magazine Layout", "Clean Typography", "Digital Shagun"],
    defaultMessage:
      "Understated, intimate, and deeply personal. We would be honoured to have you with us as we begin this new chapter.",
    defaultEvents: [
      { name: "Welcome Candlelight Dinner", time: "19:30" },
      { name: "Intimate Vows", time: "17:00" },
      { name: "Courtyard Supper", time: "20:00" },
    ],
  },
];

/** Backward-compatible theme normalization for both legacy & expanded template names */
const LEGACY_AND_NEW_THEME_MAP: Record<string, string> = {
  elegantgold: "elegantGold",
  royalindian: "royalIndian",
  palacewedding: "royalIndian",
  modernivory: "modernIvory",
  minimalluxury: "modernIvory",
  gardenfloral: "gardenFloral",
  floralpremium: "gardenFloral",
  tamilheritage: "tamilHeritage",
  templekalyanam: "templeKalyanam",
  southindiantemple: "templeKalyanam",
  tamilbrahmin: "templeKalyanam",
  telugutraditional: "templeKalyanam",
  islamicnikah: "islamicNikah",
  christianwedding: "christianWedding",
  destinationweddinggoa: "destinationGoa",
  destinationgoa: "destinationGoa",
  bollywoodluxury: "bollywoodLuxury",
  funbright: "funBright",
  midnightluxe: "midnightLuxe",
  minimaljoy: "minimalJoy",
};

export function resolveThemeKey(template = "Elegant Gold"): string {
  const norm = (template || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return LEGACY_AND_NEW_THEME_MAP[norm] || "elegantGold";
}

export function getTemplatePreset(nameOrId?: string): TemplatePreset | undefined {
  if (!nameOrId) return undefined;
  const norm = nameOrId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return MARKETPLACE_PRESETS.find(
    (p) =>
      p.id.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() === norm ||
      p.name.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() === norm
  );
}

export const BIRTHDAY_TEMPLATES = [
  { name: "Fun & Bright", description: "Joyful, energetic & vivid" },
  { name: "Midnight Luxe", description: "Dark, sleek & celebratory" },
  { name: "Minimal Joy", description: "Soft, modern & understated" },
];
