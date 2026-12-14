export interface Profile {
  name: string;
  hero: string;
  role: string;
  availability: { open: boolean; label: string };
  location: { label: string; timeZone: string; coords: { lat: number; lng: number } };
  email: string;
  links: { label: string; href: string }[];
}

export interface Experience {
  company: string;
  companyUrl?: string;
  role: string;
  period: string;
  place: string;
  bullets: string[];
  stack: string[];
}

export interface Project {
  slug: string;
  name: string;
  blurb: string;
  stack: string[];
  repo: string;
  demo?: string;
  featured: boolean;
}

export interface Education {
  school: string;
  period: string;
  degree: string;
  score: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export interface Achievement {
  title: string;
  detail: string;
  href?: string;
}
