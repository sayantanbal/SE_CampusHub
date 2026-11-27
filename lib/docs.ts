export const docsDiagrams = [
  {
    id: "use-case",
    title: "Use case",
    full: {
      svg: "diagrams/rendered/01-use-case.svg",
      png: "diagrams/rendered/01-use-case.png",
      puml: "diagrams/source/01-use-case.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/01-use-case.svg",
      png: "diagrams/simplified diagrams/01-use-case.png",
      puml: "diagrams/simplified diagrams/01-use-case.puml",
    },
  },
  {
    id: "activity",
    title: "Activity",
    full: {
      svg: "diagrams/rendered/02-activity-diagram.svg",
      png: "diagrams/rendered/02-activity-diagram.png",
      puml: "diagrams/source/02-activity-diagram.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/02-activity-diagram.svg",
      png: "diagrams/simplified diagrams/02-activity-diagram.png",
      puml: "diagrams/simplified diagrams/02-activity-diagram.puml",
    },
  },
  {
    id: "sequence",
    title: "Sequence",
    full: {
      svg: "diagrams/rendered/03-sequence-diagram.svg",
      png: "diagrams/rendered/03-sequence-diagram.png",
      puml: "diagrams/source/03-sequence-diagram.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/03-sequence-diagram.svg",
      png: "diagrams/simplified diagrams/03-sequence-diagram.png",
      puml: "diagrams/simplified diagrams/03-sequence-diagram.puml",
    },
  },
  {
    id: "er",
    title: "Entity relationship",
    full: {
      svg: "diagrams/rendered/04-er-diagram.svg",
      png: "diagrams/rendered/04-er-diagram.png",
      puml: "diagrams/source/04-er-diagram.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/04-er-diagram.svg",
      png: "diagrams/simplified diagrams/04-er-diagram.png",
      puml: "diagrams/simplified diagrams/04-er-diagram.puml",
    },
  },
  {
    id: "deployment",
    title: "Deployment",
    full: {
      svg: "diagrams/rendered/05-deployment-diagram.svg",
      png: "diagrams/rendered/05-deployment-diagram.png",
      puml: "diagrams/source/05-deployment-diagram.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/05-deployment-diagram.svg",
      png: "diagrams/simplified diagrams/05-deployment-diagram.png",
      puml: "diagrams/simplified diagrams/05-deployment-diagram.puml",
    },
  },
  {
    id: "system-flow",
    title: "System flowchart",
    full: {
      svg: "diagrams/rendered/06-system-flowchart.svg",
      png: "diagrams/rendered/06-system-flowchart.png",
      puml: "diagrams/source/06-system-flowchart.puml",
    },
    simplified: {
      svg: "diagrams/simplified diagrams/06-system-flowchart.svg",
      png: "diagrams/simplified diagrams/06-system-flowchart.png",
      puml: "diagrams/simplified diagrams/06-system-flowchart.puml",
    },
  },
] as const;

export type DocsDiagram = (typeof docsDiagrams)[number];
export type DocsDiagramVariant = "full" | "simplified";

export const reportDocuments = [
  {
    label: "Project report (PDF)",
    path: "report/CampusHub_Project_Report.pdf",
    description: "Open the print-ready report in a new tab.",
  },
  {
    label: "Project report (DOCX)",
    path: "report/CampusHub_Project_Report.docx",
    description: "Download the editable Microsoft Word report.",
  },
] as const;

export function docsFileUrl(filePath: string) {
  return `/docs/files/${filePath.split("/").map(encodeURIComponent).join("/")}`;
}

export const allowedDocsFiles = new Set([
  ...docsDiagrams.flatMap((diagram) => [
    diagram.full.svg,
    diagram.full.png,
    diagram.full.puml,
    diagram.simplified.svg,
    diagram.simplified.png,
    diagram.simplified.puml,
  ]),
  "diagrams/source/02-activity-diagram.png",
  "diagrams/source/05-deployment-diagram.png",
  ...reportDocuments.map((document) => document.path),
]);
