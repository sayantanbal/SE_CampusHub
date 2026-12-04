# CampusHub Project Report

This directory contains the generated academic report deliverables for CampusHub.

The PDF and editable DOCX can also be opened or downloaded from the admin-only `/docs` page. Direct file requests use the same admin authorization as the page.

## Deliverables

- `CampusHub_Project_Report.docx` — editable Microsoft Word document with native headings, tables, headers/footers, page fields and a Word TOC field.
- `CampusHub_Project_Report.pdf` — print-ready A4 PDF generated from the same report content and design system.
- `source/report-content.md` — editable Markdown content source.
- `source/document-generation-script.py` — reproducible DOCX/PDF generation script.
- `source/styles/report-style-guide.md` — report design and print guidance.
- `assets/university-logo/` — supplied TIU logo.
- `../diagrams/simplified diagrams/` — simplified PlantUML, SVG and PNG assets embedded by the report.

The report places its tabular index after the cover, starts displayed page numbering after the index, and begins each major section on a fresh page. Diagrams follow their relevant discussion sections.

## Regenerating

From the repository root:

```powershell
python docs/report/source/document-generation-script.py
```

The cover contains the supplied department, academic session, course name, group and submission date. Course code and faculty guide remain placeholders because values were not supplied. Test results are marked pending because no live test execution evidence was supplied.
