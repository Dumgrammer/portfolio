import { asset } from "@/asset"

export type Accent = "blue" | "red" | "green" | "yellow"

export const CONTACT = {
  email: "bastianlacap55@gmail.com",
  github: "https://github.com/Dumgrammer",
  linkedin: "https://linkedin.com/in/karl-bastian-lacap",
  cv: asset("Karl_Bastian_C_Lacap_CV.pdf"),
  cvFile: "Karl_Bastian_C_Lacap_CV.pdf",
}

export const ABOUT = {
  role: "Aspiring DevOps & Cloud engineer",
  text: "I build modern web apps and ship them with CI/CD, containers, and AWS. These days I'm focused on reliable cloud infrastructure — turning rough ideas into systems people can actually depend on.",
}

export const projectId = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-")

export type Project = {
  name: string
  tag: string
  accent: Accent
  href: string
  blurb: string
  stack: string[]
  /** Screenshot of the running project, when there is one. */
  preview?: string
  /** Data paths through the system, each listed from start to end. */
  architecture: string[][]
}

export const PROJECTS: Project[] = [
  {
    name: "CurioDocs",
    tag: "Cloud SaaS",
    accent: "blue" as const,
    href: "https://www.curiodocs.me/",
    blurb:
      "Collaborative document workspace — cloud-hosted SaaS with Node.js/TypeScript, AWS S3, CloudFormation, Docker, Nginx, and HTTPS. CI/CD via Jenkins and GitHub Actions.",
    stack: [
      "Node.js",
      "TypeScript",
      "React",
      "AWS S3",
      "CloudFormation",
      "Docker",
      "Jenkins",
    ],
    preview: asset("previews/curiodocs.jpg"),
    architecture: [
      ["Browser", "Nginx + HTTPS", "Node.js API", "AWS S3"],
      ["Jenkins / GitHub Actions", "Docker", "CloudFormation"],
    ],
  },
  {
    name: "Provident Loan System",
    tag: "In-house Accounting platform",
    accent: "green" as const,
    href: "https://github.com/Dumgrammer",
    blurb:
      "DepEd SDO accounting platform for transaction-based lending. REST APIs, SQL Server, JWT auth, Argon2 hashing, and role-based access — containerized with Docker.",
    stack: ["Next.js", "Node.js", "SQL Server", "JWT", "Docker"],
    architecture: [["Next.js", "JWT + roles", "Node.js REST API", "SQL Server"]],
  },
  {
    name: "LASC RFID",
    tag: "Full-stack",
    accent: "yellow" as const,
    href: "https://lasc.appgradesol.online/login",
    blurb:
      "Little Angel Study Center Inc. Attendance and Monitoring System — React frontend, Prisma REST APIs, MySQL, auth, validation, and sms notifications.",
    stack: ["React", "Prisma", "MySQL", "REST"],
    architecture: [
      ["React", "REST API", "Prisma", "MySQL"],
      ["Attendance", "SMS notification"],
    ],
  },
  {
    name: "Smile",
    tag: "PWA",
    accent: "red" as const,
    href: "https://github.com/Dumgrammer/Project_Smile",
    blurb:
      "Appointment and patient-record PWA. REST APIs with validation, GitHub Actions CI/CD, Nginx reverse proxy, and deployment monitoring on AWS.",
    stack: ["Next.js", "Express", "MongoDB", "AWS", "GitHub Actions"],
    architecture: [
      ["Next.js PWA", "Nginx", "Express API", "MongoDB"],
      ["GitHub Actions", "AWS", "Monitoring"],
    ],
  },
  {
    name: "SentinelStream",
    tag: "Real-time security detection",
    accent: "blue" as const,
    href: "https://github.com/Dumgrammer/Project-_Sec",
    blurb:
      "Real-time security detection on a streaming pipeline — produce events, detect threats in Flink, enrich them asynchronously, and watch alerts land live.",
    stack: [
      "Golang",
      "Java",
      "Flink",
      "AWS Kinesis",
      "Docker",
    ],
    architecture: [
      ["Producer", "Kinesis", "Flink detection", "Async enrichment", "Live alerts"],
    ],
  },
]

export const EXPERIENCE = [
  {
    role: "Software Developer",
    org: "Career Team",
    when: "Oct 2026 – Present",
    where: "",
    accent: "red" as const,
    points: [
      "Ship full-stack features for Career Edge, a workforce platform used by state agencies, in a TypeScript monorepo of NestJS services and Next.js apps.",
      "Built role-based protection for sensitive participant data: configurable categories, per-role permissions, server-side hiding, and MongoDB migrations.",
      "Lead WCAG 2.2 AA accessibility work in the shared component library: keyboard-operable tables and calendars, and alternatives to drag and drop.",
      "Resolve urgent production issues by tracing them through read-only MongoDB lookups and AWS Cognito user pools, and harden the Lambda and S3 document pipeline.",
      "Built AI developer tooling with Claude Code: agent workflows that plan, implement, test, and check accessibility for each ticket, plus a dashboard for tickets and PR reviews.",
    ],
  },
  {
    role: "Software Engineering Intern",
    org: "Skydev Solutions Inc.",
    when: "Feb 2025 – May 2025",
    where: "",
    accent: "blue" as const,
    points: [
      "Started in QA — functional testing, regression, defect tracking, and production quality checks.",
      "Promoted to Software Engineering after one month; shipped frontend and backend features in JS/TS.",
      "Contributed to CI/CD with GitHub Actions and GCP; code reviews, debugging, and log-based troubleshooting in Agile.",
    ],
  },
  {
    role: "AWS CC PH Mentee",
    org: "AWS Cloud Club Philippines",
    when: "Dec 2024 – Present",
    where: "Remote",
    accent: "yellow" as const,
    points: [
      "Hands-on with S3, Lambda, DynamoDB, SQS, EventBridge, EC2, VPC, IAM, and CloudWatch.",
      "Built serverless and event-driven patterns; wrote docs for cloud monitoring and serverless setups.",
    ],
  },
  {
    role: "IT Intern",
    org: "Commission on Elections",
    when: "2023",
    where: "Olongapo City",
    accent: "green" as const,
    points: [
      "Built a Java Swing app for inventory tracking and voter record management.",
      "Supported secure data handling, validation, troubleshooting, and system integrity.",
    ],
  },
]

export const STACK: { group: string; accent: Accent; items: string[] }[] = [
  {
    group: "Languages",
    accent: "blue",
    items: ["TypeScript", "JavaScript", "Node.js", "Python", "PHP", "SQL"],
  },
  {
    group: "Frontend",
    accent: "red",
    items: ["React", "Next.js", "Angular", "Material UI", "HTML", "CSS", "Tailwind"],
  },
  {
    group: "Backend & APIs",
    accent: "green",
    items: [
      "NestJS",
      "Express.js",
      "REST APIs",
      "JWT",
      "Auth",
      "PostgreSQL",
      "MongoDB",
      "Redis",
    ],
  },
  {
    group: "Cloud & DevOps",
    accent: "yellow",
    items: [
      "AWS",
      "Docker",
      "GitHub Actions",
      "Jenkins",
      "Nginx",
      "CloudFormation",
      "Turborepo",
      "Claude Code",
    ],
  },
  {
    group: "Testing & QA",
    accent: "blue",
    items: [
      "Vitest",
      "Jest",
      "Playwright",
      "Unit",
      "Integration",
      "API Testing",
      "E2E",
      "WCAG 2.2",
    ],
  },
  {
    group: "AWS services",
    accent: "green",
    items: [
      "S3",
      "Lambda",
      "DynamoDB",
      "SQS",
      "EventBridge",
      "EC2",
      "IAM",
      "CloudWatch",
      "Cognito",
    ],
  },
]

export const CERTS = [
  {
    name: "AWS Certified Cloud Practitioner",
    issuer: "Amazon Web Services",
    badge: "AWS",
    accent: "yellow" as const,
    image: asset("AWSCC.jpg"),
  },
  {
    name: "CCNAv7: Switching, Routing, and Wireless Essentials",
    issuer: "Cisco Networking Academy",
    badge: "CCNA",
    accent: "green" as const,
    image: asset("Switch.png"),
  },
  {
    name: "CCNAv7: Introduction to Networks",
    issuer: "Cisco Networking Academy",
    badge: "CCNA",
    accent: "blue" as const,
    image: asset("Networking.png"),
  },
  {
    name: "Introduction to Cybersecurity",
    issuer: "Cisco Networking Academy · Gordon College",
    badge: "SEC",
    accent: "red" as const,
    image: asset("IntrotoCs.png"),
  },
  {
    name: "Introduction to Data Science",
    issuer: "Cisco Networking Academy",
    badge: "DS",
    accent: "blue" as const,
    image: asset("IntroductionstoDS.png"),
  },
  {
    name: "Programming for Beginners Using Python",
    issuer: "DICT · ILCDB",
    badge: "PY",
    accent: "yellow" as const,
    image: asset("Python.png"),
  },
  {
    name: "Programming for Intermediate Users Using Python",
    issuer: "DICT · ILCDB",
    badge: "PY",
    accent: "blue" as const,
    image: asset("IntPython.png"),
  },
  {
    name: "Analyze Data with Python",
    issuer: "DICT · ILCDB",
    badge: "PY",
    accent: "green" as const,
    image: asset("DAPython.png"),
  },
  {
    name: "Learn Basic Statistics with Python",
    issuer: "DICT · ILCDB",
    badge: "PY",
    accent: "red" as const,
    image: asset("StatPython.png"),
  },
  {
    name: "Visualize Data with Python",
    issuer: "DICT · ILCDB",
    badge: "PY",
    accent: "yellow" as const,
    image: asset("DVPython.png"),
  },
]

/** Certificates as pictures, for the viewer. */
export const CERT_PICTURES = CERTS.map(({ image, name, issuer }) => ({
  image,
  title: name,
  note: issuer,
}))

export const WINS = [
  {
    stat: "2x Regional Placer",
    label: "Hack4Gov 2 & 3 — Region 3 CTF 2nd Placer",
    note: "DICT regional CTF · Blue Team & forensics",
    accent: "red" as const,
  },
  {
    stat: "Cum Laude",
    label: "BS Information Technology",
    note: "Gordon College · Programmer of the Year",
    accent: "blue" as const,
  },
  {
    stat: "Excellence Award",
    label: "BS Information Technology",
    note: "Technical workshops and mentorship for student members",
    accent: "yellow" as const,
  },
  {
    stat: "VP",
    label: "GCCCS ELITES Organization",
    note: "Internal Affairs & Public Information Officer",
    accent: "green" as const,
  },
]

export const ACHIEVEMENT_PHOTOS = [
  {
    title: "Hack4Gov 3 — 2nd Runner-Up",
    note: "Team GC · Subic Bay Exhibition and Convention Center",
    image: asset("Achievements/3.jpg"),
    accent: "red" as const,
  },
  {
    title: "Hack4Gov Regional Placer",
    note: "Gordon College CCS · led with teammates under faculty coaches",
    image: asset("Achievements/7.jpg"),
    accent: "red" as const,
  },
  {
    title: "4th Regional Cyber Security Conference",
    note: "DICT regional cybersecurity conference",
    image: asset("Achievements/8.jpg"),
    accent: "blue" as const,
  },
  {
    title: "AWS Learning Club — Ignite the Spark",
    note: "AWS Learning Club GC CCS · 580 Coffee Shop, Olongapo",
    image: asset("Achievements/1.jpg"),
    accent: "yellow" as const,
  },
  {
    title: "YGG Play Summit",
    note: "AWS Learning Club GC CCS · SMX Convention Aura, BGC",
    image: asset("Achievements/5.jpg"),
    accent: "yellow" as const,
  },
  {
    title: "Phoenix's Journey to the Cloud",
    note: "AWS Learning Club GC CCS · Arthaland Century Pacific Tower, BGC",
    image: asset("Achievements/9.jpg"),
    accent: "yellow" as const,
  },
  {
    title: "GCCCS Acquaintance Day '23",
    note: "ELITES · Marikit Park",
    image: asset("Achievements/2.jpg"),
    accent: "green" as const,
  },
  {
    title: "Graduation — Cum Laude",
    note: "Gordon College · BS Information Technology",
    image: asset("Achievements/6.jpg"),
    accent: "blue" as const,
  },
  {
    title: "Graduation Day",
    note: "Gordon College commencement",
    image: asset("Achievements/4.jpg"),
    accent: "blue" as const,
  },
  {
    title: "With classmates — Graduation",
    note: "Gordon College · class of IT",
    image: asset("Achievements/Sdsi.jpg"),
    accent: "green" as const,
  },
  {
    title: "Diploma day",
    note: "Gordon College graduates",
    image: asset("Achievements/diploma-day.jpg"),
    accent: "yellow" as const,
  },
]

export const STATS = [
  { k: "AWS", v: "Cloud Practitioner" },
  { k: "Cum Laude", v: "BS IT · Gordon College" },
  { k: "2nd Placer", v: "Hack4Gov Region 3" },
  { k: String(PROJECTS.length), v: "Selected projects" },
]

export type Job = (typeof EXPERIENCE)[number]
export type StackGroup = (typeof STACK)[number]
export type Cert = (typeof CERTS)[number]
export type Win = (typeof WINS)[number]
export type Stat = (typeof STATS)[number]
