# CampusHub Diagram Index

This index maps each required diagram to its editable source, rendered outputs, and recommended placement in the Software Engineering project report.

## Admin Web Viewer

The diagrams and report are available at `/docs` to signed-in administrators. Diagram images, PlantUML sources, the PDF, and the DOCX are served through admin-checked file routes rather than public static URLs. The PlantUML playground supports the repository's existing diagrams, fullscreen presentation, and drafts saved in the current browser; canvas positions do not rewrite the PlantUML layout.

## Simplified Diagrams

The presentation-friendly versions are in `docs/diagrams/simplified diagrams/`. The original diagrams below remain unchanged.

| Diagram | Editable PlantUML | SVG | PNG |
|---|---|---|---|
| Use case | [01-use-case.puml](<./diagrams/simplified diagrams/01-use-case.puml>) | [01-use-case.svg](<./diagrams/simplified diagrams/01-use-case.svg>) | [01-use-case.png](<./diagrams/simplified diagrams/01-use-case.png>) |
| Activity | [02-activity-diagram.puml](<./diagrams/simplified diagrams/02-activity-diagram.puml>) | [02-activity-diagram.svg](<./diagrams/simplified diagrams/02-activity-diagram.svg>) | [02-activity-diagram.png](<./diagrams/simplified diagrams/02-activity-diagram.png>) |
| Sequence | [03-sequence-diagram.puml](<./diagrams/simplified diagrams/03-sequence-diagram.puml>) | [03-sequence-diagram.svg](<./diagrams/simplified diagrams/03-sequence-diagram.svg>) | [03-sequence-diagram.png](<./diagrams/simplified diagrams/03-sequence-diagram.png>) |
| ER (Chen notation) | [04-er-diagram.puml](<./diagrams/simplified diagrams/04-er-diagram.puml>) | [04-er-diagram.svg](<./diagrams/simplified diagrams/04-er-diagram.svg>) | [04-er-diagram.png](<./diagrams/simplified diagrams/04-er-diagram.png>) |
| Deployment | [05-deployment-diagram.puml](<./diagrams/simplified diagrams/05-deployment-diagram.puml>) | [05-deployment-diagram.svg](<./diagrams/simplified diagrams/05-deployment-diagram.svg>) | [05-deployment-diagram.png](<./diagrams/simplified diagrams/05-deployment-diagram.png>) |
| System flowchart | [06-system-flowchart.puml](<./diagrams/simplified diagrams/06-system-flowchart.puml>) | [06-system-flowchart.svg](<./diagrams/simplified diagrams/06-system-flowchart.svg>) | [06-system-flowchart.png](<./diagrams/simplified diagrams/06-system-flowchart.png>) |

## 1) Use Case Diagram

- Source: `docs/diagrams/source/01-use-case.puml`
- Rendered PNG: `docs/diagrams/rendered/01-use-case.png`
- Rendered SVG: `docs/diagrams/rendered/01-use-case.svg`
- Recommended report section: **System Analysis and Functional Requirements**
- Purpose in report: Present actor-wise functional scope for Student and Administrator.

## 2) Activity Diagram

- Source: `docs/diagrams/source/02-activity-diagram.puml`
- Rendered PNG: `docs/diagrams/rendered/02-activity-diagram.png`
- Rendered SVG: `docs/diagrams/rendered/02-activity-diagram.svg`
- Recommended report section: **Process Modelling / Dynamic Behaviour**
- Purpose in report: Explain control flow and alternate paths for Student Event Registration.

## 3) Sequence Diagram

- Source: `docs/diagrams/source/03-sequence-diagram.puml`
- Rendered PNG: `docs/diagrams/rendered/03-sequence-diagram.png`
- Rendered SVG: `docs/diagrams/rendered/03-sequence-diagram.svg`
- Recommended report section: **Interaction Design / Runtime Behaviour**
- Purpose in report: Show temporal interaction between UI, server logic, auth, and database.

## 4) ER Diagram

- Source: `docs/diagrams/source/04-er-diagram.puml`
- Rendered PNG: `docs/diagrams/rendered/04-er-diagram.png`
- Rendered SVG: `docs/diagrams/rendered/04-er-diagram.svg`
- Recommended report section: **Database Design**
- Purpose in report: Document schema entities, keys, relationships, and cardinalities.

## 5) Deployment Diagram

- Source: `docs/diagrams/source/05-deployment-diagram.puml`
- Rendered PNG: `docs/diagrams/rendered/05-deployment-diagram.png`
- Rendered SVG: `docs/diagrams/rendered/05-deployment-diagram.svg`
- Recommended report section: **System Architecture and Deployment**
- Purpose in report: Describe client/server/service topology and communication paths.

## 6) System Flowchart

- Source: `docs/diagrams/source/06-system-flowchart.puml`
- Rendered PNG: `docs/diagrams/rendered/06-system-flowchart.png`
- Rendered SVG: `docs/diagrams/rendered/06-system-flowchart.svg`
- Recommended report section: **Overall System Workflow**
- Purpose in report: Show end-to-end request flow from browser to Next.js, Supabase Auth, PostgreSQL and Storage.

## Description Document

- File: `docs/diagrams/descriptions/diagram-descriptions.md`
- Recommended report usage: Place each description directly below the corresponding figure.

## Report Integration Order (Suggested)

1. Use Case Diagram
2. Activity Diagram
3. Sequence Diagram
4. ER Diagram
5. Deployment Diagram
6. System Flowchart

This order moves from functional requirements to behavior, data design, and final runtime architecture.
