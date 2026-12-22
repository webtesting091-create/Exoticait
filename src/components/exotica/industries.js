export const auditHref = "/contact";

export const industries = [
  {
    name: "Construction",
    path: "/construction",
    headline: "Keep projects moving with less administrative drag",
    bottleneck: "Project updates, requests, and records often have to move between people and tools.",
    proof: "",
  },
  {
    name: "Property Management",
    path: "/property-management",
    headline: "Make property operations easier to coordinate",
    bottleneck: "Requests, inspections, and follow-ups can involve repeated manual coordination.",
    proof: "",
  },
  {
    name: "Real Estate",
    path: "/real-estate",
    headline: "Give your team more time for clients and decisions",
    bottleneck: "Property information and client follow-ups are often spread across multiple systems.",
    proof: "",
  },
  {
    name: "Home & Field Services",
    path: "/home-field-services",
    headline: "Connect field work with the office",
    bottleneck: "Scheduling, job updates, and customer communication can create repetitive handoffs.",
    proof: "",
  },
];

export const builds = [
  "Explore practical ways to coordinate project information, requests, and updates.",
  "Explore practical ways to manage requests, inspections, and follow-ups.",
  "Explore practical ways to organize property information and client follow-ups.",
  "Explore practical ways to connect scheduling, job updates, and customer communication.",
];

export const workflows = [
  {
    before: "Project updates are gathered and passed between teams.",
    outcome: "A more consistent flow of information from the field to the office.",
    steps: [
      ["Capture", "Collect project updates in a consistent format.", "Person"],
      ["Organize", "Route information to the right project or team.", "AI"],
      ["Review", "Flag items that need a person to decide.", "Person"],
    ],
  },
  {
    before: "Requests and inspection notes are followed up across separate channels.",
    outcome: "A clearer process for tracking requests through to follow-up.",
    steps: [
      ["Receive", "Bring requests into one consistent workflow.", "AI"],
      ["Prioritize", "Organize requests by urgency and property.", "AI"],
      ["Resolve", "Keep people responsible for decisions and completion.", "Person"],
    ],
  },
  {
    before: "Property details and client follow-ups are maintained in different places.",
    outcome: "A more connected view of information and next steps.",
    steps: [
      ["Collect", "Gather relevant property and client details.", "AI"],
      ["Prepare", "Make information easier for the team to review.", "AI"],
      ["Follow up", "Let a person approve communications and next steps.", "Person"],
    ],
  },
  {
    before: "Schedules, job notes, and customer updates require repeated coordination.",
    outcome: "A clearer handoff between field teams and office staff.",
    steps: [
      ["Schedule", "Organize job details and assigned resources.", "Person"],
      ["Update", "Summarize job progress for the office.", "AI"],
      ["Confirm", "Review customer updates before they are sent.", "Person"],
    ],
  },
];

export const workedExamples = [
  ["A project update arrives from the field.", "Key details are organized for review.", "A project lead approves the next action."],
  ["A maintenance request is received.", "The request is categorized and routed.", "A property manager confirms the response."],
  ["A new property enquiry is received.", "Relevant property details are collected.", "An agent reviews and follows up with the client."],
  ["A technician submits a job update.", "The update is summarized for the office.", "A coordinator confirms the customer communication."],
];
