/*
 * ============================================================
 *  SITE CONTENT: edit this file to update the site.
 *  Anything marked PLACEHOLDER should be replaced.
 * ============================================================
 */

export type ProjectCategory = "personal" | "work";

/**
 * How a project card is displayed:
 * - "link":       text + buttons to a live site and/or GitHub
 * - "screenshot": text + one or more images (click to enlarge); links optional
 * - "text":       text only, for work projects that can't be shown or linked
 */
export type ProjectDisplay = "link" | "screenshot" | "text";

export interface ProjectLinks {
  live?: string;
  github?: string;
}

export interface Screenshot {
  /** Path under /public, e.g. "/projects/easy-events-calendar.png" */
  src: string;
  alt: string;
}

/** Shown at the top of cards that have no screenshot. */
export type ProjectIconName = "briefcase" | "calendar" | "globe" | "music";

export interface Project {
  name: string;
  icon: ProjectIconName;
  /** Shown on the card. Keep it under about 130 characters so every card fits. */
  summary: string;
  category: ProjectCategory;
  display: ProjectDisplay;
  /** The full description and highlights are shown in the Details pop-up. */
  description: string;
  highlights?: string[];
  /** Most important first: the card shows the first few, Details shows them all. */
  tech: string[];
  /** For display: "screenshot". The first one is shown on the card; Details shows them all, click to enlarge. */
  images?: Screenshot[];
  links?: ProjectLinks;
  /** Small note in the Details pop-up of text-only projects, e.g. why there's no code or screenshot */
  note?: string;
}

export interface Job {
  title: string;
  company: string;
  location: string;
  dates: string;
  highlights: string[];
  tech: string[];
}

export interface SiteData {
  name: string;
  tagline: string;
  about: string[];
  skills: string[];
  /** Path under /public. Leave out to hide the Resume button. */
  resumeUrl?: string;
  profileImage: string;
  experience: Job[];
  projects: Project[];
  contact: {
    email: string;
    linkedin: string;
    github: string;
    location: string;
  };
}

export const site: SiteData = {
  name: "Amjad Tleib",
  tagline: "I build reliable software for the web.",

  // PLACEHOLDER: rewrite these in your own voice.
  about: [
    "I'm a software developer based in Dallas, TX. I spent almost three years at Paycom on the Payroll Software Team, building and maintaining features that process payroll for thousands of companies.",
    "I graduated Cum Laude from the University of Texas at San Antonio with a B.S. in Computer Science, concentrating in Software Engineering.",
    "I enjoy working across the stack, from React and TypeScript interfaces to the APIs, databases and cloud infrastructure behind them.",
  ],

  skills: [
    "React", "Next.js", "TypeScript", "Tailwind CSS", "PHP", "C#", "Python",
    "Java", "Spring Boot", "Angular", "SQL", "MySQL", "PostgreSQL", "DynamoDB",
    "AWS", "Terraform", "Docker", "GitHub Actions",
  ],

  // Uncomment once public/Amjad_Tleib_Resume.docx exists. The Resume button is hidden until then.
  // resumeUrl: "/Amjad_Tleib_Resume.docx",
  profileImage: "/profile.jpg",

  experience: [
    {
      title: "Software Developer IV",
      company: "Paycom Software, Inc.",
      location: "Grapevine, TX",
      dates: "June 2023 – May 2026",
      // PLACEHOLDER: replace with your real accomplishments (numbers help!)
      highlights: [
        "Cut query runtime by 28% by optimizing existing SQL queries and engineered efficient new queries over large payroll datasets.",
        "Improved payroll data accuracy from 81% to 94% by constructing and executing a high-volume data fix involving 10,000+ records.",
		"Reduced support tickets by 17% by investigating and communicating with Product, Support, and QA to resolve client-impacting issues.",
		"Owned 8 payroll configuration modules (including taxes, earnings, deductions, and their templates) as owner of the core platform (PHP, React, MySQL, RESTful APIs).",
		"Implemented role-based access control (RBAC) that determined which data and features each client user could view or use.",
		"Built C#/.NET internal APIs powering the Minimum Wage configuration page in the company maintenance module of a PHP MVC application.",
      ],
      tech: ["PHP", "React", "TypeScript", "MySQL", "C#", ".NET", "Splunk"],
    },
  ],

  projects: [
    {
      name: "Portfolio Website",
      icon: "globe",
      summary:
        "This site: a static Next.js app with a serverless AWS backend, built with Terraform and deployed by GitHub Actions.",
      category: "personal",
      display: "link",
      description:
        "This site. A static Next.js app with a serverless backend, running entirely on AWS. All of the infrastructure is written in Terraform, and GitHub Actions handles every deployment.",
      highlights: [
        "Hosting: a private S3 bucket served through CloudFront, with Route 53 and ACM for the custom domain and HTTPS.",
        "Backend: API Gateway and TypeScript Lambda functions power the contact form and visitor counter, using DynamoDB for storage and SES for email.",
        "Pull requests: each one runs lint, type checks, Vitest and Playwright tests and a Terraform plan, then deploys to a hosted preview site for testing before merge.",
        "Merging to main: applies the Terraform changes, uploads the new build to S3 and clears the CloudFront cache.",
      ],
      tech: [
        "Next.js", "TypeScript", "Tailwind", "AWS Lambda", "API Gateway", "DynamoDB",
        "S3", "CloudFront", "Terraform", "GitHub Actions", "Playwright",
      ],
      links: {
        // Add once deployed: live: "https://your-domain.com",
        github: "https://github.com/atleib/amjad-tleib-portfolio",
      },
    },
    {
      name: "Easy Events",
      icon: "calendar",
      summary:
        "A calendar app with a Spring Boot API, an installable Angular web app and a JavaFX desktop client, running on AWS.",
      category: "personal",
      display: "screenshot",
      description:
        "A personal calendar app that began as a JavaFX class project. I rebuilt it as a Spring Boot REST API with an installable Angular web app and a JavaFX desktop client, all sharing one backend.",
      highlights: [
        "Replaced plain-text file storage with PostgreSQL, and added BCrypt password hashing and JWT logins so users only see their own events.",
        "Runs on AWS EC2 with Docker Compose, with automatic HTTPS through Caddy.",
        "Deploys itself: the server picks up new commits on main once their GitHub Actions checks pass.",
      ],
      tech: ["Java", "Spring Boot", "Angular", "TypeScript", "PostgreSQL", "JavaFX", "Docker", "AWS EC2", "GitHub Actions"],
      images: [
        { src: "/projects/easy-events-calendar.png", alt: "Easy Events month calendar with the selected day's events" },
        { src: "/projects/easy-events-login.png", alt: "Easy Events login screen" },
      ],
      links: {
        live: "https://easyevents.amjadtleib.com",
        github: "https://github.com/atleib/easy-events-calendar",
      },
    },
    {
      name: "Spotify Playlist Analytics",
      icon: "music",
      summary:
        "A Python web service that analyzes a user's Spotify playlists with Apache Spark map/reduce operations.",
      category: "personal",
      display: "link",
      description:
        "A Python web service that analyzes a user's Spotify playlists, retrieving the metadata from the Spotify API through Spotipy and aggregating it with Apache Spark map/reduce operations. Originally deployed on Google App Engine.",
      tech: ["Python", "Apache Spark", "Google App Engine"],
      links: {
        github: "https://github.com/atleib/spotify_project",
      },
    },
    {
      name: "Redesign Delivery",
      icon: "briefcase",
      summary:
        "Cut client setup times by 16% by rewriting a legacy payroll delivery setup process with a React UI and RESTful APIs.",
      category: "work",
      display: "text",
      description:
	  	"Modernized a legacy PHP application with a React UI and refactored business workflows into a reusable, maintainable component architecture, that would be used by specialists for client setups. " + 
		"Engineered RESTful APIs and system integrations that improved data exchange between internal applications.",
      highlights: [
        "Reduced setup times by 16% and increased operational efficiency for client onboarding by designing and implementing a rewrite of the client delivery setup process.",
        "Redesigned and consolidated legacy large-scale relational schemas for a 500K+ record paycheck delivery system, establishing a cleaner data model for future scaling.",
		"Gradually rolled out the feature to thousands of clients through a feature flag system, while still maintaining the legacy functionality.",
      ],
      tech: ["PHP", "React", "MySQL"],
      note: "Internal project. Code and screenshots aren't public.",
    },
    {
      name: "Payroll Tax Compliance",
      icon: "briefcase",
      summary:
        "Cut manual intervention by 50% with an automated background job, while leading payroll updates for new federal tax law.",
      category: "work",
      display: "text",
      description:
        "Led development of payroll compliance enhancements for new federal tax legislation, implementing functionality across React-based applications and legacy platforms.",
      highlights: [
        "Reduced manual intervention by 50% by building an asynchronous background job that evaluated earnings configurations and automatically updated eligibility statuses based on the newly added fields, ensuring payroll accuracy for thousands of clients.",
      ],
      tech: ["React", "PHP"],
      note: "Internal project. Code and screenshots aren't public.",
    },
  ],

  // PLACEHOLDER: fill in real values
  contact: {
    email: "atleib2001@gmail.com",
    linkedin: "https://www.linkedin.com/in/atleib",
    github: "https://github.com/atleib",
    location: "Dallas, TX",
  },
};
