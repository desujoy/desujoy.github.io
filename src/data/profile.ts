import type { Profile } from "./types";

export const profile: Profile = {
  name: "Sujoy De",
  hero: "I build backends and cloud infrastructure, with a cybersecurity foundation.",
  role: "Backend Developer Intern",
  availability: { open: true, label: "Open to work" },
  location: { label: "Kolkata, India", timeZone: "Asia/Kolkata", coords: { lat: 22.65, lng: 88.34 } },
  email: "sujoydeofficial@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/desujoy" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sujoy-de" },
    { label: "Email", href: "mailto:sujoydeofficial@gmail.com" },
  ],
};
