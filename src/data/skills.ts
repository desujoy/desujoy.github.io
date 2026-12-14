import type { SkillGroup } from "./types";

export const skillGroups: SkillGroup[] = [
  { label: "Languages", items: ["Python", "TypeScript", "JavaScript", "SQL", "HTML", "CSS", "C", "C++", "Go", "Rust", "Bash"] },
  { label: "Backend", items: ["FastAPI", "Django", "Node.js", "PostgreSQL", "MongoDB", "Redis", "Apache Kafka", "Apache Airflow", "Qdrant"] },
  { label: "Cloud & DevOps", items: ["AWS (EKS, EC2, Lambda, S3, SES, ECR)", "Docker", "Kubernetes", "Terraform", "ArgoCD", "KEDA"] },
  { label: "Automation", items: ["Playwright", "Camoufox", "curl_cffi", "React", "Next.js", "GitHub Actions", "LLM APIs (OpenAI, Gemini)"] },
];
