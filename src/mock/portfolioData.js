export const portfolioData = {
  personalInfo: {
    name: "Pradeep Raj R",
    title: "Senior Software Engineer · React.js & React Native",
    bio: "Results-driven software engineer with 6+ years of experience across ColdFusion backend development and React.js / React Native frontend development. I deliver government-scale digital platforms, mobile applications, and enterprise tools — with a focus on API integration, performance optimization, and on-time delivery.",
    email: "rpredeepraj@gmail.com",
    phone: "+91 8428402482",
    location: "Chennai, Tamil Nadu, India 600096",
    linkedin: "https://linkedin.com/in/pradeepraj-r-739a7a168",
    linkedinDisplay: "linkedin.com/in/pradeepraj-r-739a7a168",
    resumeUrl: "Pradeep_Raj_Resume.pdf",
    profileImg: "https://avatars.githubusercontent.com/u/44294362?v=4"
  },
  skillsData: [
    {
      id: "frontend",
      label: "Frontend & Mobile",
      icon: "layout",
      skills: [
        { name: "React.js", level: "Expert" },
        { name: "React Native", level: "Expert" },
        { name: "JavaScript (ES6+)", level: "Advanced" },
        { name: "TypeScript", level: "Basics" },
        { name: "Redux / State Management", level: "Expert" },
        { name: "HTML5 & CSS3", level: "Advanced" },
        { name: "Ant Design (Antd)", level: "Advanced" },
        { name: "jQuery", level: "Intermediate" },
        { name: "Webpack & Babel", level: "Intermediate" }
      ]
    },
    {
      id: "backend",
      label: "Backend & Database",
      icon: "hard-drive",
      skills: [
        { name: "Adobe ColdFusion (CFML)", level: "Expert" },
        { name: "CFScript", level: "Expert" },
        { name: "ColdFusion Components (CFCs)", level: "Expert" },
        { name: "SQL / Query Optimization", level: "Advanced" },
        { name: "ColdFusion ORM / cfquery", level: "Advanced" },
        { name: "REST API Development", level: "Advanced" },
        { name: "Google Maps API", level: "Advanced" },
        { name: "BillDesk Payment Gateway", level: "Advanced" },
        { name: "AI Image Recognition Integration", level: "Intermediate" }
      ]
    },
    {
      id: "gis",
      label: "GIS & Mapping",
      icon: "map",
      skills: [
        { name: "OpenLayers (OLMap)", level: "Expert" },
        { name: "GeoServer", level: "Advanced" },
        { name: "GeoJSON API Integration", level: "Expert" },
        { name: "Geofencing & Geo-tagging", level: "Expert" },
        { name: "GIS Coordinate Systems", level: "Advanced" }
      ]
    },
    {
      id: "cloud",
      label: "Cloud & Tools",
      icon: "cloud",
      skills: [
        { name: "AWS Amplify", level: "Advanced" },
        { name: "AWS S3", level: "Advanced" },
        { name: "AWS CloudFront", level: "Advanced" },
        { name: "AWS CloudWatch Monitoring", level: "Advanced" },
        { name: "AWS CodeCommit", level: "Advanced" },
        { name: "Git / GitHub", level: "Expert" },
        { name: "Jira & Agile Workflows", level: "Expert" },
        { name: "VS Code / Sublime Text", level: "Expert" },
        { name: "Antigravity", level: "Advanced" }
      ]
    }
  ],
  learningData: [
    {
      title: "Full-Stack with Next.js & Express.js",
      icon: "layers",
      desc: "Building proof-of-concept projects covering both frontend and backend layers.",
      tags: ["Next.js", "Express.js", "Node.js"]
    },
    {
      title: "Deployment & Supabase",
      icon: "database",
      desc: "Hands-on with end-to-end full-stack deployment workflows and Supabase for backend services, authentication, and database integration.",
      tags: ["Supabase", "Auth", "Postgres"]
    }
  ],
  experienceData: [
    {
      date: "Jan 2021 – May 2026",
      start: "2021-01",
      end: "2026-05",
      company: "FarmwiseAI Pvt Ltd, Chennai",
      companyName: "FarmwiseAI Pvt Ltd",
      location: "Chennai",
      badge: "Founding Engineer",
      tone: "primary",
      highlights: [
        { value: "5", label: "Government products" },
        { value: "2", label: "State clients (TN & Telangana)" },
        { value: "0 → 1", label: "Built the React / RN stack" }
      ],
      title: "Senior Software Engineer",
      desc: "Joined as the founding engineer and built the company's complete React.js and React Native technology stack from the ground up, establishing frontend architecture and delivery workflows.",
      bullets: [
        "Developed Cadastral Maps Digitization, Agre-X crop monitoring, AgriCart e-commerce, WRD mobile app, and Pest Detection — all for state government clients across Tamil Nadu and Telangana.",
        "Built and delivered React Native mobile applications for Android, including geofencing, interactive maps, AI image recognition, and bilingual support for rural farmer accessibility.",
        "Integrated AWS S3, Amplify, CloudFront, CloudWatch, and CodeCommit for scalable, secure cloud infrastructure across all products.",
        "Worked directly with government clients and product stakeholders to gather requirements, define UI/UX workflows, and ensure on-time delivery.",
        "Mentored interns and junior engineers through code reviews, pair programming, and structured knowledge-transfer sessions on React and React Native best practices."
      ],
      tags: ["React.js", "React Native", "Redux", "TypeScript", "OpenLayers", "GeoServer", "AWS"]
    },
    {
      date: "Jan 2019 – Jan 2021",
      start: "2019-01",
      end: "2021-01",
      company: "Mitrahsoft Technologies Pvt Ltd, Kovilpati",
      companyName: "Mitrahsoft Technologies Pvt Ltd",
      location: "Kovilpatti",
      badge: "Backend",
      tone: "secondary",
      highlights: [
        { value: "99%+", label: "Uptime for FLIR Systems SLA" },
        { value: "40%", label: "Less manual work via CF tasks" },
        { value: "2 yrs", label: "Enterprise ColdFusion" }
      ],
      title: "ColdFusion Developer",
      desc: "Maintained and enhanced Raven SiteBuilder — a professional enterprise site planning application for FLIR Systems — managing ongoing ColdFusion (CFML) backend stability, bug resolution, performance tuning, and feature enhancements.",
      bullets: [
        "Built robust ColdFusion Components (CFCs) to encapsulate business logic, manage application state via Application.cfc, and deliver reusable backend services.",
        "Integrated Google Maps API and thermal security camera simulation into the ColdFusion application, enabling real-time visual site planning for FLIR integrators.",
        "Implemented CF Scheduled Tasks for automated data sync, report generation, and maintenance jobs — reducing manual intervention by 40%.",
        "Designed and optimized SQL queries via ColdFusion ORM and cfquery, improving data retrieval performance and reducing page load times.",
        "Resolved critical CFML and server configuration defects in production, maintaining 99%+ application uptime for FLIR Systems SLA requirements.",
        "Mentored junior team members on CFML coding standards, ColdFusion debugging techniques, and application architecture patterns."
      ],
      tags: ["Adobe ColdFusion", "CFScript", "CFCs", "SQL", "Google Maps API", "jQuery"]
    }
  ],
  keyProjects: [
    {
      name: "Pest Detection – AI-Driven Mobile Application",
      category: "AI · Mobile App",
      icon: "bug",
      tone: "primary",
      date: "Jul 2025 – May 2026",
      client: "Department of Water Resources, Tamil Nadu",
      desc: "AI-driven pest detection and expert advisory app that identifies pest and disease symptoms from uploaded photos and gives farmers personalized recommendations, with bilingual (English/Tamil) support and geo-tagged pest monitoring.",
      tags: ["React Native", "Redux", "TypeScript", "AI Image Recognition", "Geotagging"]
    },
    {
      name: "AgriCart – Agricultural E-Commerce Platform",
      category: "E-Commerce · Web",
      icon: "shopping-cart",
      tone: "secondary",
      date: "Jan 2024 – Jun 2025",
      client: "Department of Agriculture, Tamil Nadu",
      desc: "Full-featured e-commerce platform for Tamil Nadu Agricultural University offering seeds, fertilizers, and pesticides — with BillDesk payments, S3 media, AI chat for customer support, and ColdFusion backend services.",
      tags: ["React.js", "Redux", "ColdFusion", "AWS S3", "BillDesk", "AI Chat"]
    },
    {
      name: "Agre-X – Precision Crop Monitoring System",
      category: "Remote Sensing · Web",
      icon: "satellite",
      tone: "accent",
      date: "Jan 2023 – Dec 2023",
      client: "Telangana Government",
      desc: "Near real-time, high-resolution crop map products monitoring crop health, yield potential, and acreage. Integrated remote sensing and geospatial APIs alongside data science teams for ML model integration.",
      tags: ["React.js", "Redux", "ColdFusion", "Remote Sensing", "Geospatial"]
    },
    {
      name: "Digitization of Cadastral Maps",
      category: "GIS · Web",
      icon: "map",
      tone: "warning",
      date: "Apr 2022 – Dec 2022",
      client: "FarmwiseAI Pvt Ltd",
      desc: "State-wide geo-referencing solution for Tamil Nadu sub-divisions, integrating soil and land data into an interactive multi-layer map platform.",
      tags: ["React.js", "GeoServer", "OpenLayers"]
    },
    {
      name: "WRD – Water Resource Data Collection App",
      category: "Mobile + Web Dashboard",
      icon: "droplets",
      tone: "secondary",
      date: "Mar 2021 – Apr 2022",
      client: "Water Resource Department, Tamil Nadu",
      desc: "React Native app for well water-level data collection with 100m geofencing validation, plus an admin web dashboard for district-wise analytics and hydrograph reporting.",
      tags: ["React Native", "Redux", "Google Maps API"]
    },
    {
      name: "Raven SiteBuilder – Enterprise Security Site Planning",
      category: "Enterprise · Web",
      icon: "shield-check",
      tone: "primary",
      date: "Aug 2019 – Jan 2021",
      client: "FLIR Systems (via Mitrahsoft Technologies)",
      desc: "Maintained a mission-critical thermal security camera simulation and site planning platform — bug fixes, enhancements, CF REST APIs, and Google Maps API updates, sustaining 99%+ uptime per SLA.",
      tags: ["ColdFusion", "CFCs", "jQuery", "Google Maps API", "SQL"]
    }
  ],
  awardsData: [
    { title: "Innovation and Delivery Award", icon: "lightbulb", desc: "Recognized for implementing cutting-edge solutions that accelerated project delivery timelines and exceeded client expectations." },
    { title: "On-Time Delivery of the Year Award", icon: "calendar-check", desc: "Honored for consistently meeting project deadlines with high-quality, production-ready outcomes across multiple government-scale projects." }
  ],
  servicesData: [
    {
      icon: "smartphone",
      title: "Cross-Platform Mobile Apps",
      desc: "Native-performing iOS and Android apps using React Native. Perfect for geofencing, mapping, offline support, and AI tools."
    },
    {
      icon: "globe",
      title: "Custom Web Applications",
      desc: "Interactive web interfaces using React.js and TypeScript. Complete state management with Redux, integration with backend REST APIs."
    },
    {
      icon: "map",
      title: "GIS & Geospatial Portals",
      desc: "Map dashboards with OpenLayers and GeoServer. Seamless geofencing, custom marker clusters, and layers overlay."
    },
    {
      icon: "cpu",
      title: "ColdFusion Backend & APIs",
      desc: "Highly secure enterprise backends, CFC business components, secure REST endpoints, database optimization, and scheduling tasks."
    }
  ]
};
