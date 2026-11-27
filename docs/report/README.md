# CampusHub Project Report

This directory contains the generated academic report deliverables for CampusHub.

## Deliverables

- `CampusHub_Project_Report.docx` — editable Microsoft Word document with native headings, tables, headers/footers, page fields and a Word TOC field.
- `CampusHub_Project_Report.pdf` — print-ready A4 PDF generated from the same report content and design system.
- `source/report-content.md` — editable Markdown content source.
- `source/document-generation-script.py` — reproducible DOCX/PDF generation script.
- `source/styles/report-style-guide.md` — report design and print guidance.
- `assets/university-logo/` — supplied TIU logo.
- `assets/diagrams/` — copied rendered diagram assets used by the report.

The existing `docs/diagrams/` directory remains the authoritative location for editable PlantUML sources.

## Regenerating

From the repository root:

```powershell
python docs/report/source/document-generation-script.py
```

The report uses placeholders for unspecified department, academic session, course code, faculty guide, group number and submission date. Test results are marked pending because no live test execution evidence was supplied.
