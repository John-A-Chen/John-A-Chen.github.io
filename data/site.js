export const siteProfile = {
  name: "John Alfred Chen",
  initials: "JC",
  degree:
    "Mechanical and Mechatronic Engineering student at the University of Technology Sydney, graduating in 2027.",
  tagline: "Mechanical design / Robotics / Embedded hardware",
  // Header mark: the bird on the home page, a small portrait everywhere else.
  brandLogo: "assets/images/profile/channels4_profile.jpg",
  brandLogoInner: "assets/images/profile/face-mark.jpg",
  headshot: "assets/images/profile/hellogit-square.jpg",
  // Home page tiles. Each links to a project that shows that kind of work.
  focusAreas: [
    {
      label: "CAD",
      title: "Mechanism design",
      body: "Parametric parts and assemblies, designed to be built.",
      image: "assets/images/projects/mecanum-wheel-study/cad/wheel-assembly-latest-iso.png",
      href: "projects/mecanum-wheel-study.html"
    },
    {
      label: "PCB",
      title: "Embedded hardware",
      body: "Schematic, layout and enclosure designed together.",
      image: "assets/images/projects/john-stm/repo/docs/screenshots/PCB2 Mockup A.png",
      href: "projects/john-stm.html"
    },
    {
      label: "Robotics",
      title: "Robot software",
      body: "ROS 2 perception, simulation and navigation.",
      image: "assets/images/projects/forestguard/repo/images/12_gazebo_husky_between_trees.png",
      href: "projects/forestguard.html"
    },
    {
      label: "Automation",
      title: "Industrial automation",
      body: "Robot cells, motion control and repeatable tooling.",
      image: "assets/images/projects/matlab-welding-robot/repo/media/dsc03374.jpg",
      href: "projects/matlab-welding-robot.html"
    }
  ],
  location: "Sydney, Australia",
  address: "Ultimo NSW 2007, Sydney, Australia",
  contactSubheading: "University of Technology Sydney (UTS) - I am practically always here.",
  contactEmail: "johnalfredchen@gmail.com",
  mapEmbedUrl:
    "https://www.google.com/maps?q=University+of+Technology+Sydney&z=15&output=embed",
  // category: "technical" or "other" decides which tab the role appears under.
  experienceTimeline: [
    {
      category: "technical",
      title: "Mechanical Engineering Intern, Toshiba International Corporation",
      period: "Jul 2026 - Present",
      detail:
        "Building automations, including in Copilot Studio, that cut manual data entry and move information between proprietary systems without modifying them. The aim is more reliable entry than by hand, freeing coworkers for other tasks and moving checks to downtime. Also developing an onboarding curriculum after identifying a training gap, with a section future interns can add to, and supporting project scheduling, cost forecasts and controlled engineering documentation."
    },
    {
      category: "technical",
      title: "Mechanical Design Intern, OpenTech Designs",
      period: "May 2025 - Mar 2026",
      detail:
        "Helped develop the SolidWorks Drafting Assistant: CAD automation tools, macros and property editors built on the SolidWorks API. Created and documented 230+ controlled part configurations with AS 1100 drawings, and resolved drawing mark-ups and fit-up issues with engineers, technicians and machinists."
    },
    {
      category: "technical",
      title: "Mechanical Engineer, UTS Motorsports Autonomous",
      period: "Mar 2024 - Nov 2025",
      detail:
        "Led mechanical design of a third-scale testbench car used to validate the autonomous sensor suite and embedded software, using FEA and repeatable tests to check mounting, alignment and serviceability. Also produced CAD models and supported pedal-box design."
    },
    {
      category: "other",
      title: "Student Ambassador, University of Technology Sydney",
      period: "Mar 2025 - Present",
      detail:
        "Answer high volumes of enquiries at outreach events, adapting explanations for Year 10 to 12 students, parents and mature-age students."
    },
    {
      category: "other",
      title: "Notetaker, University of Technology Sydney",
      period: "Feb 2026 - Jul 2026",
      detail:
        "Produced clear, accurate notes for students registered with the Accessibility Service across different subjects and teaching styles, consistently to deadline."
    },
    {
      category: "other",
      title: "Take-Out Waiter and All-Rounder, Toto\u2019s Pizzeria",
      period: "Jul 2023 - Jan 2026",
      detail:
        "Worked front of house, kitchen and deliveries during busy periods: phone and in-person orders, payments, packing and dispatch."
    }
  ],
  educationTimeline: [
    {
      title: "Bachelor of Engineering (Honours), Mechanical and Mechatronic Engineering",
      period: "University of Technology Sydney / Feb 2023 - expected 2027",
      detail:
        "Relevant study: Sensors and Control, Dynamic Systems and Control, Machines and Mechanisms, Embedded Mechatronics and Industrial Robotics."
    }
  ],
  // Shown as one compact list that follows the Technical / Non-technical tabs on the experience page.
  // `category` is "technical" (the default), "other" (non-technical) or "both".
  // `image` and `credential` are optional.
  certifications: [
    {
      title: "SOLIDWORKS Associate (CSWA)",
      note: "Dassault Systemes / CAD Design",
      image: "assets/images/profile/SOLIDWORKS Associate - CAD Design.png",
      credential: "assets/docs/Certificate_C-QEAZYSK6NG.pdf"
    },
    {
      title: "Altium Designer Essentials",
      note: "Altium / Feb 2025"
    },
    {
      title: "MVP (Mechanical)",
      note: "Award / UTS Motorsports Autonomous / Nov 2025"
    },
    {
      title: "First Place, Inter-University Design Competition",
      note: "Award / Engineers Without Borders / Mar 2023"
    },
    {
      title: "White Card",
      note: "General construction induction",
      category: "both"
    },
    {
      title: "RSA and RSG",
      note: "Responsible service of alcohol and gambling",
      category: "other"
    },
    {
      title: "Working with Children Check",
      note: "Clearance for child-related work",
      category: "other"
    },
    {
      title: "Driver licence",
      note: "Provisional P2 / Car",
      category: "other"
    }
  ],
  socials: [
    { label: "Discord", url: "https://discord.gg/zh0mg" },
    { label: "Instagram", url: "https://instagram.com/zh0mg" },
    { label: "LinkedIn", url: "https://linkedin.com/in/John-A-Chen" },
    { label: "Pinterest", url: "https://pinterest.com/zh0mg" },
    { label: "TikTok", url: "https://tiktok.com/@zh0mg" },
    { label: "YouTube", url: "https://youtube.com/@zh0mg" }
  ],
  links: {
    github: "https://github.com/John-A-Chen",
    website: "https://john-a-chen.github.io",
    linkedin: "https://linkedin.com/in/John-A-Chen",
    cv: "assets/docs/John_A_Chen_CV.pdf",
    transcript: "assets/docs/John_Chen_Academic_Transcript.pdf",
    journal: "assets/docs/41070_EDP3_Journal_Final.pdf"
  }
};
