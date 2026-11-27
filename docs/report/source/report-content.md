# CampusHub — Student Portal & Campus Management System

## Academic metadata
- Institution: Techno India University, West Bengal
- Course: Software Engineering Lab
- Semester: 5th
- Department: BTech CSE
- Academic session: 2026-2027
- Course code: Use placeholder
- Faculty guide: Use placeholder
- Group: B
- Submission date: 5 December 2026
- Team: Sayantan Bal (231001001275); Ankana Dasgupta (231001001428)

## Abstract
CampusHub is a centralized student portal and campus management system implemented with Next.js, React, TypeScript, Tailwind CSS and Supabase. It supports student participation and administrator management while using database constraints, Row Level Security and Storage policies as enforcement boundaries.

## Chapter 1: Introduction

### 1.1 Introduction to the Project

CampusHub is a centralized student portal and campus management system. It brings student profiles, clubs, events, announcements, study resources and discussions into one authenticated web application.

### 1.2 Background and Motivation

Campus activities are often distributed across notices, messaging groups and informal spreadsheets. CampusHub provides a consistent digital location for discovery, participation and administration while keeping authorization close to the data.

### 1.3 Problem Statement

Students need a reliable way to discover campus opportunities and manage participation. Administrators need controlled tools for publishing and moderating the same information. The project addresses fragmentation, duplicate registrations, weak role separation and manual resource sharing.

### 1.4 Objectives

The objectives are to provide role-aware authentication, responsive student and administrator workflows, relational data integrity, private resource delivery, server-side validation and a maintainable full-stack architecture.

### 1.5 Scope of the Project

The implemented scope includes registration and login, profile management, clubs and memberships, events and registrations, announcements, resource metadata and file delivery, comments, and administrator CRUD and student-role management.

### 1.6 Intended Users

The two implemented user classes are students and administrators. Visitors can access the landing/authentication surfaces and selected public content, while portal operations require a signed-in session.

### 1.7 Limitations

The repository documents local development and a deployment design, but does not provide evidence of a production deployment or completed execution results for every test scenario. Email provider configuration, institutional SSO, analytics and notification delivery are outside the implemented scope.

## Chapter 2: Software Requirement Specification

### 2.1 Purpose

This SRS defines the observable behavior, constraints, security expectations and operating assumptions for CampusHub.

### 2.2 Product Perspective

CampusHub is a Next.js 16 App Router application. Server Components read data, Server Actions perform validated writes, Route Handlers provide confirmation and signed-download flows, and Supabase supplies authentication, PostgreSQL and Storage.

### 2.3 Product Functions

The system supports student onboarding, dashboard aggregation, profile updates, club discovery and membership, event discovery and registration, announcements, resource upload/download, comments, and administrator management.

### 2.4 User Classes and Characteristics

Students require ordinary web literacy and receive student permissions by default. Administrators are trusted campus operators and receive additional management permissions only through the profiles role field and corresponding policies.

### 2.5 Operating Environment

The documented development environment requires Node.js 22 or newer, a current browser, a Supabase project and environment variables from .env.local. The application is designed for local execution and can be hosted on a Next.js-compatible platform such as Vercel.

### 2.6 Hardware and Software Requirements

A developer workstation with at least 4 GB RAM, network access and a modern browser is sufficient for ordinary development. Production sizing is deployment-dependent; no production capacity claim is made.

### 2.7 Assumptions and Constraints

Supabase Auth owns credentials, PostgreSQL enforces constraints and RLS, files are uploaded to Storage, and server code never trusts browser validation alone. The project uses current Next.js proxy conventions and pinned package versions.

## Chapter 3: Requirement Analysis

### 3.1 Business Requirements

BR-01 centralize campus information; BR-02 reduce duplicate/manual participation records; BR-03 give administrators controlled publishing tools; BR-04 protect student and private-resource data; BR-05 provide a responsive and maintainable web experience.

### 3.2 User Requirements

Students must be able to authenticate, maintain their profile, discover and participate in clubs/events, read announcements, share resources and comment. Administrators must be able to manage platform content and student roles.

### 3.3 Functional Requirements

The following table summarizes the implemented functional baseline.

### 3.4 Non-Functional Requirements

Performance is supported by server rendering and indexed foreign-key/filter columns. Security is layered through claims verification, data-access guards, Zod validation, database grants, RLS, constraints and storage policies. Reliability comes from database triggers and error-shaped action results. Usability is supported by responsive layouts, skeletons, empty states, dialogs and accessible controls. Maintainability is supported by typed database definitions, shared actions and reusable UI components.

### 3.5 Interface Requirements

The browser is the primary interface. The application exposes page routes, Server Action form submissions and Route Handlers. Supabase is accessed through server and browser clients using the project URL and publishable key; secret keys are restricted to scripts/server-only code.

### 3.6 Performance Requirements

The implementation avoids a separate API server, uses Server Components for reads, revalidates affected paths after writes, indexes common relationship/filter columns and uploads files directly to Storage to avoid Server Action body limits.

### 3.7 Security Requirements

Unauthenticated users are redirected from portal routes. Admin actions use requireAdmin. Postgres RLS protects rows even when a client request is forged. Role updates are not accepted from user metadata, and private resources are delivered through short-lived signed URLs.

### 3.8 System Constraints

The application depends on Supabase service configuration, browser support for modern React/Next.js behavior, correctly configured environment variables, and the existing schema/policies. Test execution requiring a live project remains environment-dependent.

## Chapter 4: System Design and Architecture

### 4.1 System Architecture Overview

CampusHub uses a full-stack web architecture in which Next.js is both the UI host and application runtime. Browser requests pass through proxy.ts for session refresh, portal pages use Server Components, writes use Server Actions, and Supabase provides the managed backend services.

### 4.2 Architectural Design

The architecture separates presentation, application actions, authentication/data access, persistence and storage. The same user session is carried through Supabase SSR cookies so database queries run with the authenticated context.

### 4.3 Frontend Architecture

The app directory defines route segments and layouts. Client Components are limited to interactive leaves such as forms, dialogs, file pickers, action buttons, mobile navigation and toast behavior. Shared components live in components/ui.

### 4.4 Backend/Application Logic

lib/actions contains domain-specific Server Actions. Each action checks authorization, validates FormData or identifiers, performs a Supabase operation, maps errors to ActionState and revalidates affected paths.

### 4.5 Database Design

The schema contains eight public tables, foreign keys, unique constraints, indexes, update timestamp triggers, a profile creation trigger and an event-capacity trigger. Database protection is treated as a second authorization boundary.

### 4.6 Authentication and Authorization

Supabase Auth provides email/password sessions. getCurrentUser verifies claims and reads the profiles row; requireUser and requireAdmin provide reusable guards for pages and actions.

### 4.7 Data Flow

A read flows from browser to Next.js Server Component to the server Supabase client and PostgreSQL. A write flows from an interactive component to a Server Action, through validation and authorization, to PostgreSQL/Storage, followed by path revalidation and an ActionState response.

### 4.8 Storage Architecture

Avatars and cover images use public storage paths. Resources use a private bucket and uploader-folder constraint; a Route Handler creates a signed URL after checking the requesting user.

## Chapter 5: Database Design

### 5.1 Database Overview

Supabase PostgreSQL stores identity-linked profiles, campus content, participation records, resource metadata and comments. The actual table names are documented below; the prompt shorthand memberships/registrations corresponds to club_members/event_registrations.

### 5.2 Entity Relationship Description

profiles is the central identity table. Clubs and events are authored by profiles and connect to students through bridge tables. Announcements are authored by profiles, resources belong to uploaders, and comments target exactly one club or event.

### 5.3 Database Tables

The following tables are extracted from supabase/schema.sql.

### 5.4 Entity Relationships

Foreign keys use cascade deletion for dependent memberships, registrations and comments where appropriate, and set-null deletion for historical author references on clubs, events and announcements.

### 5.5 Referential Integrity

Unique constraints prevent duplicate membership and event registration. Check constraints validate roles, categories, capacities, text lengths, profile years and the single-target comment rule.

### 5.6 Row Level Security

RLS policies distinguish public reads, authenticated student operations, owner-only edits and administrator operations. Grants first restrict which operations are possible; policies then restrict which rows are visible or mutable.

### 5.7 Storage Design

The schema creates public buckets for avatars/images and a private resources bucket. Storage policies constrain upload paths, ownership and signed access.

## Chapter 6: UML and System Diagrams

### 6.1 Use Case Diagram

The use-case diagram distinguishes Student and Administrator actors. Administration extends student capabilities and includes club, event, announcement, resource and user management. Authentication, validation and policy enforcement are shown as shared system concerns.

### 6.2 Activity Diagram

The activity diagram traces student event registration from session verification through event validation, capacity/duplicate checks, database insertion, revalidation and updated UI state.

### 6.3 Sequence Diagram

The sequence diagram shows Browser, Server Action, Supabase Authentication and PostgreSQL interactions for event registration, including unauthenticated, invalid, duplicate, full and successful branches.

### 6.4 Entity Relationship Diagram

The ER diagram represents the eight schema tables, bridge relationships, foreign keys, unique constraints and the event-capacity trigger.

### 6.5 Deployment Diagram

The deployment diagram presents browser clients, a Next.js hosting layer and Supabase Auth/Postgres/Storage. It explicitly notes that there is no separate Express, Java or Python backend.

### 6.6 System Flowchart

The system flowchart combines authentication, authorization, read and write paths, file upload handling, error outcomes and path revalidation.

## Chapter 7: Implementation

### 7.1 Development Environment

The repository pins Next.js 16.3.6, React 19.3.0, Tailwind CSS 4.3.3, Supabase clients, Zod 4.6.5 and Node.js >=22. Scripts provide development, build, lint, typecheck, seed and security-check commands.

### 7.2 Project Structure

app contains routes and layouts; components contains reusable UI and domain pieces; lib contains actions, authentication, validation, Supabase clients and types; supabase contains schema; scripts contains controlled seed/security utilities; docs/diagrams contains editable and rendered diagrams.

### 7.3 Frontend Implementation

Pages are predominantly Server Components. Search/filter, modal forms, file selection, confirmation and toast components are client-side where interaction requires browser state.

### 7.4 Authentication Implementation

Registration validates identity/profile fields and sends metadata to Supabase Auth. A database trigger creates the profiles row. Login uses signInWithPassword; session refresh and confirmation are handled by the proxy and confirmation route.

### 7.5 Student Portal Implementation

Dashboard queries aggregate clubs, registrations, upcoming events, announcements and resources. Club and event detail pages expose membership, registration and discussion workflows.

### 7.6 Admin Portal Implementation

Admin pages provide overview statistics and create/edit/delete workflows for clubs, events, announcements and resources, as well as role changes and student deletion.

### 7.7 Database Integration

The typed database definitions and server/browser Supabase clients centralize database access. Actions return a shared ActionState shape so forms can display messages and field errors.

### 7.8 Server Actions and Data Handling

Actions use requireUser/requireAdmin, Zod schemas and safe identifier parsing before writing. revalidatePath keeps dashboard, landing, portal and admin views consistent.

### 7.9 File Upload and Storage

The browser uploads directly to Storage. The action stores validated metadata and the resource route creates a 60-second signed URL for private files.

### 7.10 Error Handling and Validation

Validation errors are returned as field-level errors. Database uniqueness and capacity errors are mapped to user-facing messages. Destructive actions use confirmation UI and server-side authorization.

## Chapter 8: Testing

### 8.1 Testing Strategy

The repository provides linting, typechecking, build execution and a live Supabase security-check script. This report does not claim that these commands were executed successfully unless evidence is present.

### 8.2 Unit Testing

No dedicated unit-test suite is present in the inspected repository; therefore unit-test results are not claimed.

### 8.3 Integration Testing

The security script exercises anonymous, student and admin clients against live Supabase policies and temporary records. Its result remains pending for this report unless run against configured credentials.

### 8.4 Functional Testing

Functional scenarios are listed as a verification matrix below. Actual result and status remain pending where no execution evidence was supplied.

### 8.5 Authentication Testing

Planned scenarios cover registration, confirmation, login, logout, session refresh and redirect behavior.

### 8.6 Authorization and Security Testing

Planned scenarios cover student/admin separation, RLS reads/writes, private resource signed URLs, role immutability and duplicate/capacity protections.

### 8.7 Database Testing

Schema-level checks include foreign keys, check constraints, unique constraints, timestamp triggers, profile creation and event-capacity triggers.

### 8.8 Test Cases

The test-case table records expected outcomes without fabricating actual outcomes.

## Chapter 9: Deployment and Demonstration

### 9.1 Deployment Architecture

The documented deployment target is a Next.js-compatible host such as Vercel connected to Supabase. This is an architecture/design statement, not proof of a completed production deployment.

### 9.2 Environment Configuration

Local execution uses .env.local derived from .env.example. Public Supabase URL/key values are used by clients; secret keys are reserved for server-only seed/admin utilities.

### 9.3 Database Setup

Run supabase/schema.sql in the Supabase SQL Editor, configure Auth, create storage buckets/policies and optionally run the seed script with a local SEED_PASSWORD.

### 9.4 Application Setup

Install dependencies, configure environment variables and use npm run dev. The repository also documents build, start, lint, typecheck and security commands.

### 9.5 Build and Execution

The expected verification commands are npm run lint, npm run typecheck and npm run build. Their actual status should be recorded by the project team after execution.

### 9.6 User Demonstration Workflow

Register a student, sign in, update the profile, browse clubs, join a club, inspect an event, register/cancel, read announcements, upload a resource and add a comment.

### 9.7 Admin Demonstration Workflow

Sign in as an administrator, inspect platform statistics, create/edit/delete content, moderate resources, promote/demote a student and review event fill rates.

### 9.8 Deployment Limitations

No production URL, hosting log or deployed environment was supplied. Production readiness therefore depends on external environment setup, secrets management, domain/email configuration and operational monitoring.

## Chapter 10: Conclusion and Future Scope

### 10.1 Conclusion

CampusHub demonstrates a cohesive campus portal built around a typed Next.js/Supabase architecture. Its core strength is the combination of convenient Server Actions with database-enforced authorization and integrity.

### 10.2 Achievements

The implemented baseline covers student and administrator flows, eight relational tables, private resource delivery, responsive UI states, reusable validation and an editable UML asset set.

### 10.3 Current Limitations

Production deployment evidence, automated UI test results, institutional SSO, notifications and advanced moderation/reporting are not established by the repository.

### 10.4 Future Enhancements

Potential extensions include institutional SSO, email/push notifications, calendar integration, richer moderation/audit logs, search indexing, analytics dashboards, automated end-to-end tests, accessibility audits and managed production observability.

## Functional requirements

| ID | Requirement | Description | Priority |
|---|---|---|---|
| FR-01 | Registration | Create a student Auth account and profile metadata after validation. | High |
| FR-02 | Authentication | Sign in, sign out, refresh and confirm an email session. | High |
| FR-03 | Profile | View and update profile fields and avatar. | High |
| FR-04 | Dashboard | Show student statistics and recent/upcoming campus content. | High |
| FR-05 | Clubs | Browse, search, inspect, join and leave clubs. | High |
| FR-06 | Events | Browse, inspect, register and cancel event registrations. | High |
| FR-07 | Announcements | View categorized announcements and new indicators. | Medium |
| FR-08 | Resources | Upload, edit, view/download and delete permitted resources. | High |
| FR-09 | Comments | Add and delete own comments on clubs/events. | Medium |
| FR-10 | Admin content | Create, update and delete clubs, events and announcements. | High |
| FR-11 | Admin resources | Moderate resource metadata and files. | High |
| FR-12 | Admin students | Search students, change roles and delete accounts. | High |

## Verification test cases

| ID | Scenario | Input | Expected | Actual | Status |
|---|---|---|---|---|---|
| TC-01 | Student registration | Valid registration form | Auth account and profile are created | Pending | Pending |
| TC-02 | Invalid registration | Bad email/short password | Field-level validation error | Pending | Pending |
| TC-03 | Student login | Valid credentials | Portal access is granted | Pending | Pending |
| TC-04 | Student joins club | Authenticated student + club | One club_members row is created | Pending | Pending |
| TC-05 | Duplicate event registration | Same student/event twice | Unique constraint prevents duplicate | Pending | Pending |
| TC-06 | Full event | Registration at capacity | EVENT_FULL rejection | Pending | Pending |
| TC-07 | Admin content CRUD | Admin action | Content changes persist | Pending | Pending |
| TC-08 | Student admin action | Student calls admin operation | Redirect/RLS denial | Pending | Pending |
| TC-09 | Private resource | Signed-in resource access | Short-lived signed URL | Pending | Pending |
| TC-10 | Unauthenticated portal access | Visitor opens /dashboard | Redirect to /login | Pending | Pending |

## References

- Official Next.js, React, Supabase, PostgreSQL and Tailwind CSS documentation.
- CampusHub repository source, database schema, scripts and diagram assets.