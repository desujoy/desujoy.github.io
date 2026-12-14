import type { Experience } from "./types";

export const experience: Experience[] = [
  {
    company: "Kirat IT Solutions",
    companyUrl: "https://kiratitsolutions.com",
    role: "Backend Developer Intern",
    period: "Feb 2026 – Present",
    place: "Hybrid, Kolkata",
    bullets: [
      "Implemented HTML parsing with BeautifulSoup, TLS fingerprinting with curl_cffi, and proxy fallback on 403 and 429.",
      "Automated daily Airflow pipelines in Docker that load data into PostgreSQL, using a browser only when an API fails.",
      "Replaced Celery with Apache Kafka so background tasks start when new activity arrives.",
      "Developed APIs that collect messages and file attachments from 4 connected tools into one searchable platform.",
      "Deployed backend and Kafka consumers on AWS EKS with Terraform, ArgoCD, and KEDA queue-based scaling.",
    ],
    stack: ["Python", "Airflow", "PostgreSQL", "Kafka", "AWS EKS", "Terraform", "ArgoCD", "KEDA"],
  },
  {
    company: "KwkJob AI",
    companyUrl: "https://www.linkedin.com/company/kwkjob",
    role: "Software Engineer Intern",
    period: "Aug 2025 – Feb 2026",
    place: "Remote",
    bullets: [
      "Built Playwright and Camoufox agents that log in, handle email one-time codes, and submit job applications.",
      "Scraped application forms for new job sites instead of hard-coding the fields.",
      "Filled required blank form fields with Gemini by reading applicant resumes.",
      "Implemented Google sign-in and tracked each application as submitted, retried, or failed.",
    ],
    stack: ["Playwright", "Camoufox", "Gemini", "Python"],
  },
  {
    company: "Visakwik",
    companyUrl: "https://www.linkedin.com/company/visakwik",
    role: "SDE Intern, Backend",
    period: "Mar 2025 – Aug 2025",
    place: "Remote",
    bullets: [
      "Automated multi-country visa PDFs from a template for each application type.",
      "Parsed applicant emails and attachments into PDF dropdowns, checkboxes, and text fields.",
      "Stored a separate LLM prompt on each form so answers come from the applicant's uploaded documents.",
      "Validated extracted fields with an LLM before each visa application was submitted.",
      "Sent application status updates through Amazon SES after merging uploaded documents into one PDF.",
    ],
    stack: ["Python", "LLM", "Amazon SES", "PDF"],
  },
];
