/** Everything you are likely to edit lives here. Page text is in content.json. */

// TODO: your real inbox
export const CONTACT_HREF = "mailto:contact@ashimpact.example";

// Optional background video for the hero. Empty = animated rain.
export const HERO_VIDEO_URL: string = "";

// TODO: add real profile URLs
export const SOCIAL_LINKS: { label: string; href: string }[] = [
  { label: "LinkedIn", href: "" },
  { label: "YouTube", href: "" },
  { label: "Instagram", href: "" },
];

// TODO: real numbers (0 shows as a dash)
export const IMPACT_STATS = [
  {
    id: "stat-1",
    value: 0,
    suffix: "+",
    labelKey: "stats.communities",
    isPlaceholder: true,
  },
  {
    id: "stat-2",
    value: 0,
    suffix: "+",
    labelKey: "stats.professionals",
    isPlaceholder: true,
  },
  {
    id: "stat-3",
    value: 0,
    suffix: "",
    labelKey: "stats.countries",
    isPlaceholder: true,
  },
  {
    id: "stat-4",
    value: 72,
    suffix: "h",
    labelKey: "stats.window",
    isPlaceholder: true,
  },
];

export const FEATURED_COLLABORATION = {
  name: "Resilience, Innovation & Health Hub – Sderot",
  note: "Community resilience work in Sderot.",
};

export const COLLABORATIONS = [
  { id: "j-ready", name: "J-Ready" },
  { id: "jewish-agency", name: "The Jewish Agency for Israel" },
  {
    id: "sydney-jewish-community",
    name: "Jewish community – Sydney (resilience project)",
  },
  {
    id: "melbourne-csg",
    name: "Jewish community – Melbourne (Community Security Group Victoria)",
  },
  { id: "zionism-2000", name: "Zionism 2000" },
  { id: "sapir-college", name: "Sapir College" },
  {
    id: "manufacturers-association-israel",
    name: "Manufacturers Association of Israel",
  },
  {
    id: "kibbutz-industries-association",
    name: "Kibbutz Industries Association",
  },
  { id: "ministry-of-diaspora-affairs", name: "Ministry of Diaspora Affairs" },
  {
    id: "mashav",
    name: "MASHAV – Israel's Agency for International Development Cooperation",
  },
  {
    id: "international-shulamit-mexico",
    name: "International work with Shulamit Graber (Mexico)",
  },
];

type Course = {
  id: string;
  title: string;
  description: string;
  price: number;
  lessons: number;
  hours: number;
  tag: string;
};

export const COURSES: Course[] = [
  {
    id: "c1",
    title: "Mental Health First Response",
    description:
      "Recognise the signs of a mental health crisis and learn the first steps to take.",
    price: 49,
    lessons: 12,
    hours: 3,
    tag: "Beginner",
  },
  {
    id: "c2",
    title: "De-escalation Techniques",
    description:
      "Practical communication skills for calming tense or high-risk conversations.",
    price: 79,
    lessons: 16,
    hours: 5,
    tag: "Intermediate",
  },
  {
    id: "c3",
    title: "Supporting Colleagues at Work",
    description:
      "Build a supportive workplace culture and know when and how to escalate.",
    price: 59,
    lessons: 10,
    hours: 4,
    tag: "Beginner",
  },
  {
    id: "c4",
    title: "Emergency Protocols & Referral",
    description:
      "Know your emergency options, documentation duties and referral pathways.",
    price: 99,
    lessons: 20,
    hours: 7,
    tag: "Advanced",
  },
];
