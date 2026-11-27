from __future__ import annotations

import io
import os
import shutil
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[3]
REPORT = ROOT / "docs" / "report"
ASSETS = REPORT / "assets"
DIAGRAMS = ROOT / "docs" / "diagrams" / "simplified diagrams"
LOGO = ASSETS / "university-logo" / "TIU-Logo.png"
DOCX_PATH = REPORT / "CampusHub_Project_Report.docx"
PDF_PATH = REPORT / "CampusHub_Project_Report.pdf"
MD_PATH = REPORT / "source" / "report-content.md"

NAVY = "101A4C"
GOLD = "B8943D"
LIGHT = "EEF1F5"
GREY = "5B6472"

INDEX_ITEMS = [
    ("certificate", "Certificate / Declaration"),
    ("acknowledgment", "Acknowledgment"),
    ("abstract", "Abstract"),
    ("technology", "Technology Stack"),
    ("chapter1", "Chapter 1: Introduction"),
    ("chapter2", "Chapter 2: Software Requirement Specification"),
    ("chapter3", "Chapter 3: Requirement Analysis"),
    ("chapter4", "Chapter 4: System Design and Architecture"),
    ("chapter5", "Chapter 5: Database Design"),
    ("chapter6", "Chapter 6: UML and System Diagrams"),
    ("chapter7", "Chapter 7: Implementation"),
    ("chapter8", "Chapter 8: Testing"),
    ("chapter9", "Chapter 9: Deployment and Demonstration"),
    ("chapter10", "Chapter 10: Conclusion and Future Scope"),
    ("references", "References"),
]


TABLES = {
    "profiles": [
        ("id", "uuid", "PK/FK", "auth.users(id), cascade delete", "User identity and role profile"),
        ("full_name", "text", "", "NOT NULL, default ''", "Display name"),
        ("email", "text", "", "NOT NULL", "Email address"),
        ("student_id", "text", "UQ", "4-15 uppercase letters/digits", "University identifier"),
        ("department", "text", "", "Nullable", "Academic department"),
        ("year", "smallint", "", "1-5 or null", "Study year"),
        ("bio", "text", "", "Maximum 500 characters", "Profile biography"),
        ("avatar_url", "text", "", "Nullable", "Public avatar path/URL"),
        ("role", "text", "", "student or admin", "Authorization role"),
        ("created_at / updated_at", "timestamptz", "", "Defaults/trigger maintained", "Audit timestamps"),
    ],
    "clubs": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Club identifier"),
        ("name", "text", "UQ", "NOT NULL", "Club name"),
        ("description", "text", "", "NOT NULL", "Club description"),
        ("category", "text", "", "NOT NULL", "Classification"),
        ("image_url", "text", "", "Nullable", "Public cover image"),
        ("created_by", "uuid", "FK", "profiles(id), set null", "Creating administrator"),
        ("created_at / updated_at", "timestamptz", "", "Defaults/trigger maintained", "Audit timestamps"),
    ],
    "club_members": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Membership identifier"),
        ("club_id", "uuid", "FK", "clubs(id), cascade delete", "Joined club"),
        ("user_id", "uuid", "FK", "profiles(id), cascade delete", "Member"),
        ("joined_at", "timestamptz", "", "Default now()", "Join time"),
        ("unique(club_id, user_id)", "constraint", "UQ", "One membership per user/club", "Duplicate prevention"),
    ],
    "events": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Event identifier"),
        ("title / description", "text", "", "NOT NULL", "Event content"),
        ("event_date / event_time", "date / time", "", "NOT NULL", "Schedule"),
        ("location / organizer", "text", "", "NOT NULL", "Venue and owner"),
        ("capacity", "integer", "", "> 0", "Maximum registrations"),
        ("image_url", "text", "", "Nullable", "Public cover image"),
        ("created_by", "uuid", "FK", "profiles(id), set null", "Creating administrator"),
        ("created_at / updated_at", "timestamptz", "", "Defaults/trigger maintained", "Audit timestamps"),
    ],
    "event_registrations": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Registration identifier"),
        ("event_id", "uuid", "FK", "events(id), cascade delete", "Registered event"),
        ("user_id", "uuid", "FK", "profiles(id), cascade delete", "Student"),
        ("registered_at", "timestamptz", "", "Default now()", "Registration time"),
        ("unique(event_id, user_id)", "constraint", "UQ", "One registration per user/event", "Duplicate prevention"),
    ],
    "announcements": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Announcement identifier"),
        ("title / content", "text", "", "NOT NULL", "Announcement body"),
        ("category", "text", "", "Five allowed categories", "Announcement classification"),
        ("author_id", "uuid", "FK", "profiles(id), set null", "Publishing administrator"),
        ("created_at / updated_at", "timestamptz", "", "Defaults/trigger maintained", "Audit timestamps"),
    ],
    "resources": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Resource identifier"),
        ("title / description / subject", "text", "", "Title/subject required", "Resource metadata"),
        ("file_path", "text", "UQ", "Uploader folder constraint", "Private storage path"),
        ("file_name", "text", "", "NOT NULL, max 255", "Original filename"),
        ("file_size", "bigint", "", "> 0", "File size"),
        ("file_type", "text", "", "Nullable", "MIME/type metadata"),
        ("uploaded_by", "uuid", "FK", "profiles(id), cascade delete", "Uploader"),
        ("created_at", "timestamptz", "", "Default now()", "Upload time"),
    ],
    "comments": [
        ("id", "uuid", "PK", "Default gen_random_uuid()", "Comment identifier"),
        ("content", "text", "", "1-1000 characters", "Comment text"),
        ("author_id", "uuid", "FK", "profiles(id), cascade delete", "Comment author"),
        ("club_id", "uuid", "FK", "clubs(id), nullable", "Club target"),
        ("event_id", "uuid", "FK", "events(id), nullable", "Event target"),
        ("check(num_nonnulls(...)=1)", "constraint", "", "Exactly one target", "Polymorphic target rule"),
        ("created_at", "timestamptz", "", "Default now()", "Creation time"),
    ],
}


SECTIONS = [
    ("Chapter 1: Introduction", [
        ("1.1 Introduction to the Project", "CampusHub is a centralized student portal and campus management system. It brings student profiles, clubs, events, announcements, study resources and discussions into one authenticated web application."),
        ("1.2 Background and Motivation", "Campus activities are often distributed across notices, messaging groups and informal spreadsheets. CampusHub provides a consistent digital location for discovery, participation and administration while keeping authorization close to the data."),
        ("1.3 Problem Statement", "Students need a reliable way to discover campus opportunities and manage participation. Administrators need controlled tools for publishing and moderating the same information. The project addresses fragmentation, duplicate registrations, weak role separation and manual resource sharing."),
        ("1.4 Objectives", "The objectives are to provide role-aware authentication, responsive student and administrator workflows, relational data integrity, private resource delivery, server-side validation and a maintainable full-stack architecture."),
        ("1.5 Scope of the Project", "The implemented scope includes registration and login, profile management, clubs and memberships, events and registrations, announcements, resource metadata and file delivery, comments, and administrator CRUD and student-role management."),
        ("1.6 Intended Users", "The two implemented user classes are students and administrators. Visitors can access the landing/authentication surfaces and selected public content, while portal operations require a signed-in session."),
        ("1.7 Limitations", "The repository documents local development and a deployment design, but does not provide evidence of a production deployment or completed execution results for every test scenario. Email provider configuration, institutional SSO, analytics and notification delivery are outside the implemented scope."),
    ]),
    ("Chapter 2: Software Requirement Specification", [
        ("2.1 Purpose", "This SRS defines the observable behavior, constraints, security expectations and operating assumptions for CampusHub."),
        ("2.2 Product Perspective", "CampusHub is a Next.js 16 App Router application. Server Components read data, Server Actions perform validated writes, Route Handlers provide confirmation and signed-download flows, and Supabase supplies authentication, PostgreSQL and Storage."),
        ("2.3 Product Functions", "The system supports student onboarding, dashboard aggregation, profile updates, club discovery and membership, event discovery and registration, announcements, resource upload/download, comments, and administrator management."),
        ("2.4 User Classes and Characteristics", "Students require ordinary web literacy and receive student permissions by default. Administrators are trusted campus operators and receive additional management permissions only through the profiles role field and corresponding policies."),
        ("2.5 Operating Environment", "The documented development environment requires Node.js 22 or newer, a current browser, a Supabase project and environment variables from .env.local. The application is designed for local execution and can be hosted on a Next.js-compatible platform such as Vercel."),
        ("2.6 Hardware and Software Requirements", "A developer workstation with at least 4 GB RAM, network access and a modern browser is sufficient for ordinary development. Production sizing is deployment-dependent; no production capacity claim is made."),
        ("2.7 Assumptions and Constraints", "Supabase Auth owns credentials, PostgreSQL enforces constraints and RLS, files are uploaded to Storage, and server code never trusts browser validation alone. The project uses current Next.js proxy conventions and pinned package versions."),
    ]),
    ("Chapter 3: Requirement Analysis", [
        ("3.1 Business Requirements", "BR-01 centralize campus information; BR-02 reduce duplicate/manual participation records; BR-03 give administrators controlled publishing tools; BR-04 protect student and private-resource data; BR-05 provide a responsive and maintainable web experience."),
        ("3.2 User Requirements", "Students must be able to authenticate, maintain their profile, discover and participate in clubs/events, read announcements, share resources and comment. Administrators must be able to manage platform content and student roles."),
        ("3.3 Functional Requirements", "The following table summarizes the implemented functional baseline."),
        ("3.4 Non-Functional Requirements", "Performance is supported by server rendering and indexed foreign-key/filter columns. Security is layered through claims verification, data-access guards, Zod validation, database grants, RLS, constraints and storage policies. Reliability comes from database triggers and error-shaped action results. Usability is supported by responsive layouts, skeletons, empty states, dialogs and accessible controls. Maintainability is supported by typed database definitions, shared actions and reusable UI components."),
        ("3.5 Interface Requirements", "The browser is the primary interface. The application exposes page routes, Server Action form submissions and Route Handlers. Supabase is accessed through server and browser clients using the project URL and publishable key; secret keys are restricted to scripts/server-only code."),
        ("3.6 Performance Requirements", "The implementation avoids a separate API server, uses Server Components for reads, revalidates affected paths after writes, indexes common relationship/filter columns and uploads files directly to Storage to avoid Server Action body limits."),
        ("3.7 Security Requirements", "Unauthenticated users are redirected from portal routes. Admin actions use requireAdmin. Postgres RLS protects rows even when a client request is forged. Role updates are not accepted from user metadata, and private resources are delivered through short-lived signed URLs."),
        ("3.8 System Constraints", "The application depends on Supabase service configuration, browser support for modern React/Next.js behavior, correctly configured environment variables, and the existing schema/policies. Test execution requiring a live project remains environment-dependent."),
    ]),
    ("Chapter 4: System Design and Architecture", [
        ("4.1 System Architecture Overview", "CampusHub uses a full-stack web architecture in which Next.js is both the UI host and application runtime. Browser requests pass through proxy.ts for session refresh, portal pages use Server Components, writes use Server Actions, and Supabase provides the managed backend services."),
        ("4.2 Architectural Design", "The architecture separates presentation, application actions, authentication/data access, persistence and storage. The same user session is carried through Supabase SSR cookies so database queries run with the authenticated context."),
        ("4.3 Frontend Architecture", "The app directory defines route segments and layouts. Client Components are limited to interactive leaves such as forms, dialogs, file pickers, action buttons, mobile navigation and toast behavior. Shared components live in components/ui."),
        ("4.4 Backend/Application Logic", "lib/actions contains domain-specific Server Actions. Each action checks authorization, validates FormData or identifiers, performs a Supabase operation, maps errors to ActionState and revalidates affected paths."),
        ("4.5 Database Design", "The schema contains eight public tables, foreign keys, unique constraints, indexes, update timestamp triggers, a profile creation trigger and an event-capacity trigger. Database protection is treated as a second authorization boundary."),
        ("4.6 Authentication and Authorization", "Supabase Auth provides email/password sessions. getCurrentUser verifies claims and reads the profiles row; requireUser and requireAdmin provide reusable guards for pages and actions."),
        ("4.7 Data Flow", "A read flows from browser to Next.js Server Component to the server Supabase client and PostgreSQL. A write flows from an interactive component to a Server Action, through validation and authorization, to PostgreSQL/Storage, followed by path revalidation and an ActionState response."),
        ("4.8 Storage Architecture", "Avatars and cover images use public storage paths. Resources use a private bucket and uploader-folder constraint; a Route Handler creates a signed URL after checking the requesting user."),
    ]),
    ("Chapter 5: Database Design", [
        ("5.1 Database Overview", "Supabase PostgreSQL stores identity-linked profiles, campus content, participation records, resource metadata and comments. The actual table names are documented below; the prompt shorthand memberships/registrations corresponds to club_members/event_registrations."),
        ("5.2 Entity Relationship Description", "profiles is the central identity table. Clubs and events are authored by profiles and connect to students through bridge tables. Announcements are authored by profiles, resources belong to uploaders, and comments target exactly one club or event."),
        ("5.3 Database Tables", "The following tables are extracted from supabase/schema.sql."),
        ("5.4 Entity Relationships", "Foreign keys use cascade deletion for dependent memberships, registrations and comments where appropriate, and set-null deletion for historical author references on clubs, events and announcements."),
        ("5.5 Referential Integrity", "Unique constraints prevent duplicate membership and event registration. Check constraints validate roles, categories, capacities, text lengths, profile years and the single-target comment rule."),
        ("5.6 Row Level Security", "RLS policies distinguish public reads, authenticated student operations, owner-only edits and administrator operations. Grants first restrict which operations are possible; policies then restrict which rows are visible or mutable."),
        ("5.7 Storage Design", "The schema creates public buckets for avatars/images and a private resources bucket. Storage policies constrain upload paths, ownership and signed access."),
    ]),
    ("Chapter 6: UML and System Diagrams", [
        ("6.1 Use Case Diagram", "The use-case diagram distinguishes Student and Administrator actors. Administration extends student capabilities and includes club, event, announcement, resource and user management. Authentication, validation and policy enforcement are shown as shared system concerns."),
        ("6.2 Activity Diagram", "The activity diagram traces student event registration from session verification through event validation, capacity/duplicate checks, database insertion, revalidation and updated UI state."),
        ("6.3 Sequence Diagram", "The sequence diagram shows Browser, Server Action, Supabase Authentication and PostgreSQL interactions for event registration, including unauthenticated, invalid, duplicate, full and successful branches."),
        ("6.4 Entity Relationship Diagram", "The ER diagram represents the eight schema tables, bridge relationships, foreign keys, unique constraints and the event-capacity trigger."),
        ("6.5 Deployment Diagram", "The deployment diagram presents browser clients, a Next.js hosting layer and Supabase Auth/Postgres/Storage. It explicitly notes that there is no separate Express, Java or Python backend."),
        ("6.6 System Flowchart", "The system flowchart combines authentication, authorization, read and write paths, file upload handling, error outcomes and path revalidation."),
    ]),
    ("Chapter 7: Implementation", [
        ("7.1 Development Environment", "The repository pins Next.js 16.3.6, React 19.3.0, Tailwind CSS 4.3.3, Supabase clients, Zod 4.6.5 and Node.js >=22. Scripts provide development, build, lint, typecheck, seed and security-check commands."),
        ("7.2 Project Structure", "app contains routes and layouts; components contains reusable UI and domain pieces; lib contains actions, authentication, validation, Supabase clients and types; supabase contains schema; scripts contains controlled seed/security utilities; docs/diagrams contains editable and rendered diagrams."),
        ("7.3 Frontend Implementation", "Pages are predominantly Server Components. Search/filter, modal forms, file selection, confirmation and toast components are client-side where interaction requires browser state."),
        ("7.4 Authentication Implementation", "Registration validates identity/profile fields and sends metadata to Supabase Auth. A database trigger creates the profiles row. Login uses signInWithPassword; session refresh and confirmation are handled by the proxy and confirmation route."),
        ("7.5 Student Portal Implementation", "Dashboard queries aggregate clubs, registrations, upcoming events, announcements and resources. Club and event detail pages expose membership, registration and discussion workflows."),
        ("7.6 Admin Portal Implementation", "Admin pages provide overview statistics and create/edit/delete workflows for clubs, events, announcements and resources, as well as role changes and student deletion."),
        ("7.7 Database Integration", "The typed database definitions and server/browser Supabase clients centralize database access. Actions return a shared ActionState shape so forms can display messages and field errors."),
        ("7.8 Server Actions and Data Handling", "Actions use requireUser/requireAdmin, Zod schemas and safe identifier parsing before writing. revalidatePath keeps dashboard, landing, portal and admin views consistent."),
        ("7.9 File Upload and Storage", "The browser uploads directly to Storage. The action stores validated metadata and the resource route creates a 60-second signed URL for private files."),
        ("7.10 Error Handling and Validation", "Validation errors are returned as field-level errors. Database uniqueness and capacity errors are mapped to user-facing messages. Destructive actions use confirmation UI and server-side authorization."),
    ]),
    ("Chapter 8: Testing", [
        ("8.1 Testing Strategy", "The repository provides linting, typechecking, build execution and a live Supabase security-check script. This report does not claim that these commands were executed successfully unless evidence is present."),
        ("8.2 Unit Testing", "No dedicated unit-test suite is present in the inspected repository; therefore unit-test results are not claimed."),
        ("8.3 Integration Testing", "The security script exercises anonymous, student and admin clients against live Supabase policies and temporary records. Its result remains pending for this report unless run against configured credentials."),
        ("8.4 Functional Testing", "Functional scenarios are listed as a verification matrix below. Actual result and status remain pending where no execution evidence was supplied."),
        ("8.5 Authentication Testing", "Planned scenarios cover registration, confirmation, login, logout, session refresh and redirect behavior."),
        ("8.6 Authorization and Security Testing", "Planned scenarios cover student/admin separation, RLS reads/writes, private resource signed URLs, role immutability and duplicate/capacity protections."),
        ("8.7 Database Testing", "Schema-level checks include foreign keys, check constraints, unique constraints, timestamp triggers, profile creation and event-capacity triggers."),
        ("8.8 Test Cases", "The test-case table records expected outcomes without fabricating actual outcomes."),
    ]),
    ("Chapter 9: Deployment and Demonstration", [
        ("9.1 Deployment Architecture", "The documented deployment target is a Next.js-compatible host such as Vercel connected to Supabase. This is an architecture/design statement, not proof of a completed production deployment."),
        ("9.2 Environment Configuration", "Local execution uses .env.local derived from .env.example. Public Supabase URL/key values are used by clients; secret keys are reserved for server-only seed/admin utilities."),
        ("9.3 Database Setup", "Run supabase/schema.sql in the Supabase SQL Editor, configure Auth, create storage buckets/policies and optionally run the seed script with a local SEED_PASSWORD."),
        ("9.4 Application Setup", "Install dependencies, configure environment variables and use npm run dev. The repository also documents build, start, lint, typecheck and security commands."),
        ("9.5 Build and Execution", "The expected verification commands are npm run lint, npm run typecheck and npm run build. Their actual status should be recorded by the project team after execution."),
        ("9.6 User Demonstration Workflow", "Register a student, sign in, update the profile, browse clubs, join a club, inspect an event, register/cancel, read announcements, upload a resource and add a comment."),
        ("9.7 Admin Demonstration Workflow", "Sign in as an administrator, inspect platform statistics, create/edit/delete content, moderate resources, promote/demote a student and review event fill rates."),
        ("9.8 Deployment Limitations", "No production URL, hosting log or deployed environment was supplied. Production readiness therefore depends on external environment setup, secrets management, domain/email configuration and operational monitoring."),
    ]),
    ("Chapter 10: Conclusion and Future Scope", [
        ("10.1 Conclusion", "CampusHub demonstrates a cohesive campus portal built around a typed Next.js/Supabase architecture. Its core strength is the combination of convenient Server Actions with database-enforced authorization and integrity."),
        ("10.2 Achievements", "The implemented baseline covers student and administrator flows, eight relational tables, private resource delivery, responsive UI states, reusable validation and an editable UML asset set."),
        ("10.3 Current Limitations", "Production deployment evidence, automated UI test results, institutional SSO, notifications and advanced moderation/reporting are not established by the repository."),
        ("10.4 Future Enhancements", "Potential extensions include institutional SSO, email/push notifications, calendar integration, richer moderation/audit logs, search indexing, analytics dashboards, automated end-to-end tests, accessibility audits and managed production observability."),
    ]),
]


FUNCTIONAL_REQUIREMENTS = [
    ("FR-01", "Registration", "Create a student Auth account and profile metadata after validation.", "High"),
    ("FR-02", "Authentication", "Sign in, sign out, refresh and confirm an email session.", "High"),
    ("FR-03", "Profile", "View and update profile fields and avatar.", "High"),
    ("FR-04", "Dashboard", "Show student statistics and recent/upcoming campus content.", "High"),
    ("FR-05", "Clubs", "Browse, search, inspect, join and leave clubs.", "High"),
    ("FR-06", "Events", "Browse, inspect, register and cancel event registrations.", "High"),
    ("FR-07", "Announcements", "View categorized announcements and new indicators.", "Medium"),
    ("FR-08", "Resources", "Upload, edit, view/download and delete permitted resources.", "High"),
    ("FR-09", "Comments", "Add and delete own comments on clubs/events.", "Medium"),
    ("FR-10", "Admin content", "Create, update and delete clubs, events and announcements.", "High"),
    ("FR-11", "Admin resources", "Moderate resource metadata and files.", "High"),
    ("FR-12", "Admin students", "Search students, change roles and delete accounts.", "High"),
]

TEST_CASES = [
    ("TC-01", "Student registration", "Valid registration form", "Auth account and profile are created", "Pending", "Pending"),
    ("TC-02", "Invalid registration", "Bad email/short password", "Field-level validation error", "Pending", "Pending"),
    ("TC-03", "Student login", "Valid credentials", "Portal access is granted", "Pending", "Pending"),
    ("TC-04", "Student joins club", "Authenticated student + club", "One club_members row is created", "Pending", "Pending"),
    ("TC-05", "Duplicate event registration", "Same student/event twice", "Unique constraint prevents duplicate", "Pending", "Pending"),
    ("TC-06", "Full event", "Registration at capacity", "EVENT_FULL rejection", "Pending", "Pending"),
    ("TC-07", "Admin content CRUD", "Admin action", "Content changes persist", "Pending", "Pending"),
    ("TC-08", "Student admin action", "Student calls admin operation", "Redirect/RLS denial", "Pending", "Pending"),
    ("TC-09", "Private resource", "Signed-in resource access", "Short-lived signed URL", "Pending", "Pending"),
    ("TC-10", "Unauthenticated portal access", "Visitor opens /dashboard", "Redirect to /login", "Pending", "Pending"),
]


def shade_cell(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_text(cell, text, bold=False, color="000000", size=8):
    cell.text = ""
    p = cell.paragraphs[0]
    r = p.add_run(str(text))
    r.bold = bold
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def add_page_field(paragraph):
    begin_run = paragraph.add_run()
    fld_char1 = OxmlElement("w:fldChar")
    fld_char1.set(qn("w:fldCharType"), "begin")
    begin_run._r.append(fld_char1)
    instruction_run = paragraph.add_run()
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = "PAGE"
    instruction_run._r.append(instr_text)
    separate_run = paragraph.add_run()
    fld_separate = OxmlElement("w:fldChar")
    fld_separate.set(qn("w:fldCharType"), "separate")
    separate_run._r.append(fld_separate)
    paragraph.add_run("1")
    end_run = paragraph.add_run()
    fld_char2 = OxmlElement("w:fldChar")
    fld_char2.set(qn("w:fldCharType"), "end")
    end_run._r.append(fld_char2)


def add_pageref_field(paragraph, bookmark_name):
    begin_run = paragraph.add_run()
    fld_char1 = OxmlElement("w:fldChar")
    fld_char1.set(qn("w:fldCharType"), "begin")
    begin_run._r.append(fld_char1)
    instruction_run = paragraph.add_run()
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = f" PAGEREF {bookmark_name} \\h "
    instruction_run._r.append(instr_text)
    separate_run = paragraph.add_run()
    fld_separate = OxmlElement("w:fldChar")
    fld_separate.set(qn("w:fldCharType"), "separate")
    separate_run._r.append(fld_separate)
    paragraph.add_run("1")
    end_run = paragraph.add_run()
    fld_char2 = OxmlElement("w:fldChar")
    fld_char2.set(qn("w:fldCharType"), "end")
    end_run._r.append(fld_char2)


def add_indexed_heading(doc, key, text, level=1):
    paragraph = doc.add_heading(text, level=level)
    bookmark_name = f"CampusHub_{key}"
    bookmark_id = next(
        (index for index, item in enumerate(INDEX_ITEMS, 1) if item[0] == key),
        len(INDEX_ITEMS) + 1,
    )
    bookmark_start = OxmlElement("w:bookmarkStart")
    bookmark_start.set(qn("w:id"), str(bookmark_id))
    bookmark_start.set(qn("w:name"), bookmark_name)
    bookmark_end = OxmlElement("w:bookmarkEnd")
    bookmark_end.set(qn("w:id"), str(bookmark_id))
    paragraph._p.insert(1, bookmark_start)
    paragraph._p.append(bookmark_end)
    return paragraph


def add_docx_index(doc):
    add_indexed_heading(doc, "index", "Index")
    table = doc.add_table(rows=1, cols=3)
    table.style = "Table Grid"
    table.autofit = False
    for cell, label in zip(table.rows[0].cells, ["No.", "Particulars", "Page No."]):
        set_cell_text(cell, label, bold=True, color="FFFFFF", size=8)
        shade_cell(cell, NAVY)
    set_repeat_table_header(table.rows[0])
    for row_number, (key, title) in enumerate(INDEX_ITEMS, 1):
        cells = table.add_row().cells
        set_cell_text(cells[0], row_number, size=8)
        set_cell_text(cells[1], title, size=8)
        cells[2].text = ""
        cells[2].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_pageref_field(cells[2].paragraphs[0], f"CampusHub_{key}")
        if row_number % 2 == 0:
            for cell in cells:
                shade_cell(cell, "F2F4F7")
    for row in table.rows:
        for cell, width in zip(row.cells, [0.55, 5.7, 0.65]):
            cell.width = Inches(width)


def add_docx_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.autofit = False
    for i, header in enumerate(headers):
        set_cell_text(table.rows[0].cells[i], header, bold=True, color="FFFFFF", size=8)
        shade_cell(table.rows[0].cells[i], NAVY)
    set_repeat_table_header(table.rows[0])
    for row_index, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], value, size=7.5)
            if row_index % 2 == 0:
                shade_cell(cells[i], "F2F4F7")
    if widths:
        for row in table.rows:
            for idx, width in enumerate(widths):
                row.cells[idx].width = Inches(width)
    doc.add_paragraph()
    return table


def configure_docx(doc):
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.65)
    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(9.5)
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.line_spacing = 1.08
    for name, size, color in [("Heading 1", 16, NAVY), ("Heading 2", 12, NAVY), ("Heading 3", 10.5, GOLD)]:
        style = styles[name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(color)
        style.paragraph_format.keep_with_next = True
    if "Caption" in styles:
        styles["Caption"].font.name = "Arial"
        styles["Caption"].font.size = Pt(8)
        styles["Caption"].font.italic = True
        styles["Caption"].font.color.rgb = RGBColor.from_string(GREY)
    section.header.paragraphs[0].text = ""
    section.footer.paragraphs[0].text = ""


def configure_numbered_section(section):
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header_run = header.add_run("CampusHub | Software Engineering Lab")
    header_run.font.size = Pt(8)
    header_run.font.color.rgb = RGBColor.from_string(GREY)
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run("Techno India University, West Bengal  |  Page ")
    add_page_field(footer)
    page_numbering = OxmlElement("w:pgNumType")
    page_numbering.set(qn("w:start"), "1")
    section._sectPr.insert_element_before(page_numbering, "w:cols")


def add_docx_cover(doc):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if LOGO.exists():
        p.add_run().add_picture(str(LOGO), width=Inches(5.9))
    p.space_after = Pt(8)
    for text, size, color, bold in [
        ("TECHNO INDIA UNIVERSITY, WEST BENGAL", 16, NAVY, True),
        ("Software Engineering Lab", 14, GOLD, True),
        ("PROJECT REPORT", 12, GREY, True),
        ("CampusHub", 25, NAVY, True),
        ("Student Portal & Campus Management System", 15, GOLD, True),
    ]:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = RGBColor.from_string(color)
        p.paragraph_format.space_after = Pt(7)
    doc.add_paragraph()
    add_docx_table(
        doc,
        ["No.", "Project Team Member", "University ID"],
        [("01", "Sayantan Bal", "231001001275"), ("02", "Ankana Dasgupta", "231001001428")],
        [0.55, 3.1, 1.75],
    )
    meta = [
        ("Department", "BTech CSE"),
        ("Semester", "5th"),
        ("Academic Session", "2026-2027"),
        ("Course Name", "Software Engineering Lab"),
        ("Course Code", "Use placeholder"),
        ("Faculty Guide", "Use placeholder"),
        ("Group", "B"),
        ("Submission Date", "5 December 2026"),
    ]
    add_docx_table(doc, ["Academic Detail", "Value"], meta, [2.4, 3.0])
    doc.add_paragraph()
    note = doc.add_paragraph()
    note.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = note.add_run("Prepared as an editable academic project report from the CampusHub source repository")
    run.italic = True
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor.from_string(GREY)
    doc.add_page_break()


def add_docx_front_matter(doc):
    add_indexed_heading(doc, "certificate", "Certificate / Declaration")
    doc.add_paragraph("This page is intentionally prepared with placeholders for institutional signatories and verification details.")
    add_docx_table(
        doc,
        ["Declaration Field", "Placeholder"],
        [
            ("Student declaration", "To be completed and signed by the project team"),
            ("Faculty guide", "Use placeholder"),
            ("Department authority", "Use placeholder"),
            ("Date and place", "Use placeholder"),
        ],
        [2.2, 3.2],
    )
    doc.add_paragraph("We declare that the CampusHub project report represents the implementation inspected in the associated repository, subject to the pending verification items explicitly marked in this document.")
    doc.add_paragraph("\nStudent 1 signature: ____________________        Student 2 signature: ____________________")
    doc.add_paragraph("Faculty signature: ________________________        Department seal: ______________________")
    doc.add_page_break()

    add_indexed_heading(doc, "acknowledgment", "Acknowledgment")
    doc.add_paragraph("We acknowledge Techno India University, West Bengal, for providing the academic context for this Software Engineering Lab. We also acknowledge the open-source technologies used in CampusHub, including Next.js, React, TypeScript, Tailwind CSS, Supabase and PostgreSQL. The report was prepared from the implementation, schema, scripts and diagram sources maintained in the project repository.")
    doc.add_page_break()

    add_indexed_heading(doc, "abstract", "Abstract")
    doc.add_paragraph("CampusHub is a web-based student portal and campus management system designed to connect students and college administrators through a single authenticated platform. Students can maintain profiles, discover clubs and events, register for activities, read announcements, upload study resources and participate in discussions. Administrators can manage campus content, moderate resources and manage student roles.")
    doc.add_paragraph("The implementation uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 and Supabase. Next.js Server Components read data, Server Actions perform validated writes, and Supabase supplies Auth, PostgreSQL, Row Level Security and Storage. Database constraints and triggers prevent duplicate participation records and event over-booking. The resulting design demonstrates how application-level authorization and database-level policy enforcement can work together.")


def add_docx_figure(doc, filename, caption, width=6.0):
    path = DIAGRAMS / filename
    if not path.exists():
        doc.add_paragraph(f"[Missing diagram asset: {filename}]")
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(path), width=Inches(width))
    cap = doc.add_paragraph(caption, style="Caption")
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER


def build_docx():
    doc = Document()
    configure_docx(doc)
    update_fields = OxmlElement("w:updateFields")
    update_fields.set(qn("w:val"), "true")
    doc.settings._element.insert_element_before(
        update_fields,
        "w:hdrShapeDefaults",
        "w:footnotePr",
        "w:endnotePr",
        "w:compat",
        "w:docVars",
        "w:rsids",
        "m:mathPr",
        "w:attachedSchema",
        "w:themeFontLang",
        "w:clrSchemeMapping",
        "w:doNotIncludeSubdocsInStats",
        "w:doNotAutoCompressPictures",
        "w:forceUpgrade",
        "w:captions",
        "w:readModeInkLockDown",
        "w:smartTagType",
        "sl:schemaLibrary",
        "w:shapeDefaults",
        "w:doNotEmbedSmartTags",
        "w:decimalSymbol",
        "w:listSeparator",
    )
    add_docx_cover(doc)
    add_docx_index(doc)
    main_section = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_numbered_section(main_section)
    add_docx_front_matter(doc)

    add_indexed_heading(doc, "technology", "Technology Stack")
    add_docx_table(
        doc,
        ["Layer", "Technology", "Purpose"],
        [
            ("Framework", "Next.js 16.3.6 App Router", "Routing, rendering, Server Actions and Route Handlers"),
            ("UI", "React 19.3.0", "Server Components and interactive client leaves"),
            ("Language", "TypeScript", "Strict application and database typing"),
            ("Styling", "Tailwind CSS 4.3.3", "Design tokens and responsive styling"),
            ("Backend services", "Supabase 2.117.2 / SSR 0.12.7", "Auth, PostgreSQL access and Storage"),
            ("Validation", "Zod 4.6.5", "Server-side form and input validation"),
            ("Deployment design", "Vercel-compatible Next.js host", "Proposed hosting target; deployment not asserted"),
        ],
        [1.35, 2.15, 2.0],
    )

    for chapter, subsections in SECTIONS:
        doc.add_page_break()
        chapter_number = chapter.split(":")[0].split()[-1]
        add_indexed_heading(doc, f"chapter{chapter_number}", chapter)
        for title, body in subsections:
            if title.startswith("6.") and title != "6.1 Use Case Diagram":
                doc.add_page_break()
            doc.add_heading(title, level=2)
            doc.add_paragraph(body)
            if title == "3.3 Functional Requirements":
                add_docx_table(doc, ["ID", "Requirement", "Description", "Priority"], FUNCTIONAL_REQUIREMENTS, [0.55, 1.25, 3.45, 0.75])
            elif title == "5.3 Database Tables":
                add_docx_table(doc, ["Table", "Purpose", "Actual schema note"], [
                    ("profiles", "Identity, role and profile data", "References auth.users"),
                    ("clubs", "Club catalogue and authorship", "Admin-managed"),
                    ("club_members", "Student/club bridge", "Prompt shorthand: memberships"),
                    ("events", "Event catalogue and capacity", "Admin-managed"),
                    ("event_registrations", "Student/event bridge", "Prompt shorthand: registrations"),
                    ("announcements", "Categorized notices", "Admin-authored"),
                    ("resources", "Study-file metadata", "File bytes live in Storage"),
                    ("comments", "Club/event discussions", "Exactly one target"),
                ], [1.3, 2.5, 2.2])
                for table_name, rows in TABLES.items():
                    doc.add_heading(table_name, level=3)
                    add_docx_table(doc, ["Column / constraint", "Type", "Key", "Constraint", "Purpose"], rows, [1.45, 0.9, 0.55, 2.0, 1.2])
            elif title == "8.8 Test Cases":
                add_docx_table(doc, ["ID", "Scenario", "Input", "Expected Result", "Actual", "Status"], TEST_CASES, [0.5, 1.15, 1.3, 2.0, 0.7, 0.7])
            elif title == "6.1 Use Case Diagram":
                add_docx_figure(doc, "01-use-case.png", "Figure 1. CampusHub use-case diagram")
            elif title == "6.2 Activity Diagram":
                add_docx_figure(doc, "02-activity-diagram.png", "Figure 2. Student event registration activity diagram")
            elif title == "6.3 Sequence Diagram":
                add_docx_figure(doc, "03-sequence-diagram.png", "Figure 3. Student event registration sequence diagram")
            elif title == "6.4 Entity Relationship Diagram":
                add_docx_figure(doc, "04-er-diagram.png", "Figure 4. CampusHub entity relationship diagram", width=6.3)
            elif title == "6.5 Deployment Diagram":
                add_docx_figure(doc, "05-deployment-diagram.png", "Figure 5. CampusHub deployment diagram")
            elif title == "6.6 System Flowchart":
                add_docx_figure(doc, "06-system-flowchart.png", "Figure 6. CampusHub system flowchart")

    doc.add_page_break()
    add_indexed_heading(doc, "references", "References")
    for ref in [
        "Next.js Documentation. App Router, Server Components, Server Actions and Route Handlers. Official documentation consulted through the repository guidance.",
        "React Documentation. React Server Components and form/action APIs.",
        "Supabase Documentation. Authentication, SSR, PostgreSQL Row Level Security and Storage.",
        "PostgreSQL Documentation. Constraints, triggers, indexes and relational integrity.",
        "Tailwind CSS Documentation. Utility-first responsive styling and CSS-first configuration.",
        "CampusHub repository source, schema.sql, scripts and docs/diagrams assets.",
    ]:
        doc.add_paragraph(ref, style="List Bullet")
    doc.save(DOCX_PATH)


class PageNumberCanvas(Flowable):
    def __init__(self, number, width=0, height=0):
        super().__init__()
        self.number = number
        self.width = width
        self.height = height

    def draw(self):
        self.canv.setFont("Helvetica", 8)
        self.canv.setFillColor(colors.HexColor("#5B6472"))
        self.canv.drawCentredString(A4[0] / 2, 10 * mm, f"Techno India University, West Bengal  |  Page {self.number}")


class IndexedDocTemplate(BaseDocTemplate):
    def __init__(self, filename, **kwargs):
        self.index_pages = {}
        super().__init__(filename, **kwargs)

    def afterFlowable(self, flowable):
        index_key = getattr(flowable, "index_key", None)
        if index_key:
            self.index_pages[index_key] = max(1, self.page - 2)


def pdf_styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle("ReportTitle", parent=base["Title"], fontName="Times-Bold", fontSize=22, leading=27, alignment=TA_CENTER, textColor=colors.HexColor("#101A4C"), spaceAfter=8),
        "cover": ParagraphStyle("Cover", parent=base["Normal"], fontName="Times-Roman", fontSize=12, leading=16, alignment=TA_CENTER, textColor=colors.HexColor("#101A4C")),
        "h1": ParagraphStyle("H1", parent=base["Heading1"], fontName="Times-Bold", fontSize=15, leading=19, textColor=colors.HexColor("#101A4C"), spaceBefore=8, spaceAfter=8, keepWithNext=True),
        "h2": ParagraphStyle("H2", parent=base["Heading2"], fontName="Times-Bold", fontSize=11.5, leading=14, textColor=colors.HexColor("#101A4C"), spaceBefore=6, spaceAfter=4, keepWithNext=True),
        "h3": ParagraphStyle("H3", parent=base["Heading3"], fontName="Times-Bold", fontSize=10, leading=12, textColor=colors.HexColor("#B8943D"), spaceBefore=5, spaceAfter=3, keepWithNext=True),
        "body": ParagraphStyle("Body", parent=base["BodyText"], fontName="Helvetica", fontSize=8.8, leading=11.2, textColor=colors.HexColor("#20242B"), spaceAfter=5),
        "small": ParagraphStyle("Small", parent=base["BodyText"], fontName="Helvetica", fontSize=7.5, leading=9, textColor=colors.HexColor("#20242B")),
        "caption": ParagraphStyle("Caption", parent=base["BodyText"], fontName="Helvetica-Oblique", fontSize=7.7, leading=9, alignment=TA_CENTER, textColor=colors.HexColor("#5B6472"), spaceBefore=2, spaceAfter=7),
    }


def P(text, style):
    return Paragraph(text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"), style)


def pdf_table(headers, rows, widths, font=7):
    data = [[P(h, ParagraphStyle("th", fontName="Helvetica-Bold", fontSize=font, leading=font + 1, textColor=colors.white)) for h in headers]]
    for row in rows:
        data.append([P(str(v), ParagraphStyle("td", fontName="Helvetica", fontSize=font, leading=font + 1)) for v in row])
    table = Table(data, colWidths=[w * mm for w in widths], repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#101A4C")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#AEB5C0")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ] + [("BACKGROUND", (0, r), (-1, r), colors.HexColor("#F2F4F7")) for r in range(2, len(data), 2)]))
    return table


def pdf_header_footer(canvas, doc):
    if doc.page <= 2:
        return
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#B8943D"))
    canvas.setLineWidth(0.6)
    canvas.line(15 * mm, A4[1] - 14 * mm, A4[0] - 15 * mm, A4[1] - 14 * mm)
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(colors.HexColor("#5B6472"))
    canvas.drawRightString(A4[0] - 15 * mm, A4[1] - 11 * mm, "CampusHub | Software Engineering Lab")
    canvas.line(15 * mm, 15 * mm, A4[0] - 15 * mm, 15 * mm)
    canvas.drawCentredString(A4[0] / 2, 9 * mm, f"Techno India University, West Bengal  |  Page {doc.page - 2}")
    canvas.restoreState()


def build_pdf_once(target, index_pages=None):
    styles = pdf_styles()
    doc = IndexedDocTemplate(
        target,
        pagesize=A4,
        leftMargin=17 * mm,
        rightMargin=17 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title="CampusHub Project Report",
        author="Sayantan Bal and Ankana Dasgupta",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal")
    doc.addPageTemplates([PageTemplate(id="report", frames=frame, onPage=pdf_header_footer)])
    story = []

    if LOGO.exists():
        logo = Image(str(LOGO), width=155 * mm, height=31 * mm)
        logo.hAlign = "CENTER"
        story.append(logo)
    story += [Spacer(1, 8 * mm), P("TECHNO INDIA UNIVERSITY, WEST BENGAL", styles["h1"]), P("Software Engineering Lab", styles["cover"]), P("PROJECT REPORT", styles["cover"]), Spacer(1, 5 * mm), P("CampusHub", styles["title"]), P("Student Portal & Campus Management System", styles["cover"]), Spacer(1, 12 * mm)]
    story.append(pdf_table(["No.", "Project Team Member", "University ID"], [("01", "Sayantan Bal", "231001001275"), ("02", "Ankana Dasgupta", "231001001428")], [18, 82, 45], 8))
    story.append(Spacer(1, 7 * mm))
    story.append(pdf_table(["Academic Detail", "Value"], [("Department", "BTech CSE"), ("Semester", "5th"), ("Academic Session", "2026-2027"), ("Course Name", "Software Engineering Lab"), ("Course Code", "Use placeholder"), ("Faculty Guide", "Use placeholder"), ("Group", "B"), ("Submission Date", "5 December 2026")], [50, 95], 8))
    story.append(PageBreak())

    index_heading = P("Index", styles["h1"])
    story.append(index_heading)
    index_rows = [
        (str(number), title, str((index_pages or {}).get(key, "88")))
        for number, (key, title) in enumerate(INDEX_ITEMS, 1)
    ]
    story.append(pdf_table(["No.", "Particulars", "Page No."], index_rows, [14, 132, 22], 8))
    story.append(PageBreak())

    for key, heading, paragraphs in [
        ("certificate", "Certificate / Declaration", ["This page is intentionally prepared with placeholders for institutional signatories and verification details.", "We declare that the CampusHub project report represents the implementation inspected in the associated repository, subject to the pending verification items explicitly marked in this document.", "Student 1 signature: ____________________    Student 2 signature: ____________________", "Faculty signature: ________________________    Department seal: ______________________"]),
        ("acknowledgment", "Acknowledgment", ["We acknowledge Techno India University, West Bengal, for providing the academic context for this Software Engineering Lab. We also acknowledge the open-source technologies used in CampusHub, including Next.js, React, TypeScript, Tailwind CSS, Supabase and PostgreSQL."]),
        ("abstract", "Abstract", ["CampusHub is a web-based student portal and campus management system designed to connect students and college administrators through a single authenticated platform. Students can maintain profiles, discover clubs and events, register for activities, read announcements, upload study resources and participate in discussions. Administrators can manage campus content, moderate resources and manage student roles.", "The implementation uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 and Supabase. Next.js Server Components read data, Server Actions perform validated writes, and Supabase supplies Auth, PostgreSQL, Row Level Security and Storage."]),
    ]:
        heading_paragraph = P(heading, styles["h1"])
        heading_paragraph.index_key = key
        story.append(heading_paragraph)
        story.extend(P(p, styles["body"]) for p in paragraphs)
        story.append(PageBreak())

    technology_heading = P("Technology Stack", styles["h1"])
    technology_heading.index_key = "technology"
    story.append(technology_heading)
    story.append(pdf_table(["Layer", "Technology", "Purpose"], [
        ("Framework", "Next.js 16.3.6 App Router", "Routing, rendering, Server Actions and Route Handlers"),
        ("UI", "React 19.3.0", "Server Components and interactive client leaves"),
        ("Language", "TypeScript", "Strict application and database typing"),
        ("Styling", "Tailwind CSS 4.3.3", "Design tokens and responsive styling"),
        ("Backend", "Supabase 2.117.2 / SSR 0.12.7", "Auth, PostgreSQL and Storage"),
        ("Validation", "Zod 4.6.5", "Server-side input validation"),
    ], [28, 54, 68], 7.2))
    figure_files = {
        "6.1 Use Case Diagram": ("01-use-case.png", "Figure 1. CampusHub use-case diagram"),
        "6.2 Activity Diagram": ("02-activity-diagram.png", "Figure 2. Student event registration activity diagram"),
        "6.3 Sequence Diagram": ("03-sequence-diagram.png", "Figure 3. Student event registration sequence diagram"),
        "6.4 Entity Relationship Diagram": ("04-er-diagram.png", "Figure 4. CampusHub entity relationship diagram"),
        "6.5 Deployment Diagram": ("05-deployment-diagram.png", "Figure 5. CampusHub deployment diagram"),
        "6.6 System Flowchart": ("06-system-flowchart.png", "Figure 6. CampusHub system flowchart"),
    }
    for chapter, subsections in SECTIONS:
        story.append(PageBreak())
        chapter_number = chapter.split(":")[0].split()[-1]
        chapter_heading = P(chapter, styles["h1"])
        chapter_heading.index_key = f"chapter{chapter_number}"
        story.append(chapter_heading)
        for title, body in subsections:
            if title.startswith("6.") and title != "6.1 Use Case Diagram":
                story.append(PageBreak())
            if title == "3.3 Functional Requirements":
                story.append(P(title, styles["h2"]))
                story.append(P(body, styles["body"]))
                story.append(pdf_table(["ID", "Requirement", "Description", "Priority"], FUNCTIONAL_REQUIREMENTS, [14, 28, 105, 18], 6.7))
            elif title == "5.3 Database Tables":
                story.append(P(title, styles["h2"]))
                story.append(P(body, styles["body"]))
                story.append(pdf_table(["Table", "Purpose", "Schema note"], [
                    ("profiles", "Identity, role and profile data", "References auth.users"),
                    ("clubs", "Club catalogue and authorship", "Admin-managed"),
                    ("club_members", "Student/club bridge", "Memberships shorthand"),
                    ("events", "Event catalogue and capacity", "Admin-managed"),
                    ("event_registrations", "Student/event bridge", "Registrations shorthand"),
                    ("announcements", "Categorized notices", "Admin-authored"),
                    ("resources", "Study-file metadata", "Bytes in Storage"),
                    ("comments", "Club/event discussions", "Exactly one target"),
                ], [38, 72, 50], 7))
                for name, rows in TABLES.items():
                    story.append(P(name, styles["h3"]))
                    story.append(pdf_table(["Column / constraint", "Type", "Key", "Constraint", "Purpose"], rows, [34, 20, 14, 55, 32], 5.8))
            elif title == "8.8 Test Cases":
                story.append(P(title, styles["h2"]))
                story.append(P(body, styles["body"]))
                story.append(pdf_table(["ID", "Scenario", "Input", "Expected", "Actual", "Status"], TEST_CASES, [12, 27, 30, 55, 24, 20], 5.8))
            elif title in figure_files:
                filename, caption = figure_files[title]
                path = DIAGRAMS / filename
                if path.exists():
                    img = Image(str(path))
                    scale = min(155 * mm / img.imageWidth, 195 * mm / img.imageHeight)
                    img.drawWidth = img.imageWidth * scale
                    img.drawHeight = img.imageHeight * scale
                    img.hAlign = "CENTER"
                    story.append(KeepTogether([
                        P(title, styles["h2"]),
                        P(body, styles["body"]),
                        img,
                        P(caption, styles["caption"]),
                    ]))
                else:
                    story.append(P(f"[Missing diagram asset: {filename}]", styles["body"]))
            else:
                story.append(P(title, styles["h2"]))
                story.append(P(body, styles["body"]))
        story.append(Spacer(1, 4 * mm))

    story.append(PageBreak())
    references_heading = P("References", styles["h1"])
    references_heading.index_key = "references"
    story.append(references_heading)
    for ref in [
        "Next.js Documentation. App Router, Server Components, Server Actions and Route Handlers.",
        "React Documentation. React Server Components and form/action APIs.",
        "Supabase Documentation. Authentication, SSR, PostgreSQL Row Level Security and Storage.",
        "PostgreSQL Documentation. Constraints, triggers, indexes and relational integrity.",
        "Tailwind CSS Documentation. Utility-first responsive styling and CSS-first configuration.",
        "CampusHub repository source, schema.sql, scripts and docs/diagrams assets.",
    ]:
        story.append(P(ref, styles["body"]))
    doc.build(story)
    return doc.index_pages


def build_pdf():
    index_pages = build_pdf_once(io.BytesIO())
    build_pdf_once(str(PDF_PATH), index_pages)


def write_markdown():
    lines = [
        "# CampusHub — Student Portal & Campus Management System",
        "",
        "## Academic metadata",
        "- Institution: Techno India University, West Bengal",
        "- Course: Software Engineering Lab",
        "- Semester: 5th",
        "- Department: BTech CSE",
        "- Academic session: 2026-2027",
        "- Course code: Use placeholder",
        "- Faculty guide: Use placeholder",
        "- Group: B",
        "- Submission date: 5 December 2026",
        "- Team: Sayantan Bal (231001001275); Ankana Dasgupta (231001001428)",
        "",
        "## Abstract",
        "CampusHub is a centralized student portal and campus management system implemented with Next.js, React, TypeScript, Tailwind CSS and Supabase. It supports student participation and administrator management while using database constraints, Row Level Security and Storage policies as enforcement boundaries.",
        "",
    ]
    for chapter, subsections in SECTIONS:
        lines += [f"## {chapter}", ""]
        for title, body in subsections:
            lines += [f"### {title}", "", body, ""]
    lines += ["## Functional requirements", "", "| ID | Requirement | Description | Priority |", "|---|---|---|---|"]
    lines += [f"| {a} | {b} | {c} | {d} |" for a, b, c, d in FUNCTIONAL_REQUIREMENTS]
    lines += ["", "## Verification test cases", "", "| ID | Scenario | Input | Expected | Actual | Status |", "|---|---|---|---|---|---|"]
    lines += [f"| {' | '.join(row)} |" for row in TEST_CASES]
    lines += ["", "## References", "", "- Official Next.js, React, Supabase, PostgreSQL and Tailwind CSS documentation.", "- CampusHub repository source, database schema, scripts and diagram assets."]
    MD_PATH.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    REPORT.mkdir(parents=True, exist_ok=True)
    write_markdown()
    build_docx()
    build_pdf()
    print(f"Created {DOCX_PATH}")
    print(f"Created {PDF_PATH}")
    print(f"Created {MD_PATH}")
