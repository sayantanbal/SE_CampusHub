# CampusHub Diagram Descriptions

## Diagram 1: UML Use Case Diagram – CampusHub Student and Administrator Functions

The objective of this use case diagram is to represent the functional scope of the CampusHub system from an external user perspective. The diagram uses two actors, namely Student and Administrator, and a system boundary labelled CampusHub System to separate external entities from internal application behavior. Standard UML notations are used: stick-figure actors, oval use cases, association lines, and <<include>> / <<extend>> dependencies. The Administrator actor is modeled as a specialization of Student because administrative users inherit normal portal capabilities while also receiving elevated permissions.

The major student use cases include account registration and login, profile management, club participation (join and leave), event participation (register and cancel), announcement viewing, resource upload/download, and content commenting. Administrative use cases include managing clubs, events, announcements, resources, and user accounts. Included use cases such as authentication checks, input validation, and policy enforcement represent common internal behaviors repeatedly invoked by higher-level operations. Extend relations are applied where an optional action continues a broader viewing flow.

This diagram directly corresponds to implemented server actions, protected route logic, and role-checked operations in CampusHub. In conclusion, the use case view establishes a precise and implementation-aligned functional contract for both user roles.

## Diagram 2: UML Activity Diagram – Student Event Registration Workflow with Swimlanes

The objective of this activity diagram is to describe the operational control flow for student event registration in CampusHub using swimlanes for responsibility separation. Three lanes are used: Student, CampusHub System, and Supabase Database. The notation follows UML activity standards: initial node, action states, decision diamonds, guarded branches, and final nodes. This representation combines process logic and execution ownership in a single diagram suitable for system analysis.

The workflow begins when a student opens the application. The system immediately performs a session check; unauthenticated users are redirected to login. Authenticated students navigate to events, choose an event, and trigger registration. The system validates the identifier and queries the event record. A decision verifies that the event exists and has not already passed. Database insertion into event_registrations is then attempted. Alternative decision paths model duplicate registration (unique constraint), full-capacity rejection (EVENT_FULL trigger), and generic validation/database failures. On success, page revalidation occurs and the user interface reflects registered status and updated seat availability.

The process aligns with the implemented registerForEvent server action and database constraints in CampusHub. In conclusion, this diagram captures both normal and exceptional runtime paths with clear responsibility demarcation.

## Diagram 3: UML Sequence Diagram – Student Event Registration Interaction Flow

The objective of this sequence diagram is to show time-ordered interactions among participating runtime components during student event registration. UML sequence notation is used through lifelines, activation bars, synchronous messages, return messages, and alt/else fragments for conditional behavior. The five interacting participants are Student, Browser/Next.js Frontend, Next.js Server Action, Supabase Authentication, and Supabase PostgreSQL.

The sequence starts when the student clicks the registration control on the event details page. The browser invokes the registerForEvent server action. The server action performs user verification via requireUser/getCurrentUser, which internally uses auth claim verification. If authentication fails, a redirect response is generated. For authenticated requests, the server action queries the events table to verify existence and date validity. If valid, insertion into event_registrations is attempted. Alternative branches represent duplicate registrations, full-capacity rejection, and other database errors. In the successful branch, cache revalidation is executed and a positive action result is returned to the frontend, which updates the user interface to show registration state.

This sequence is directly derived from implemented server action logic, Supabase integration, and event page behavior in CampusHub. In conclusion, it explains dynamic collaboration among layers during a critical transaction path.

## Diagram 4: ER Diagram – CampusHub Supabase Relational Data Model

The objective of this ER diagram is to document the persistent data model of CampusHub exactly as implemented in the Supabase schema. The notation uses entities (tables), typed attributes, primary keys, foreign keys, and cardinality connectors to depict structural relationships. Key relational constraints, including uniqueness and check constraints, are also represented where they materially affect behavior.

Core entities include profiles, clubs, club_members, events, event_registrations, announcements, resources, and comments. The profiles table acts as the principal user identity table and relates one-to-many with authored or owned records (clubs, events, announcements, resources, comments). Two bridge entities, club_members and event_registrations, implement many-to-many relationships between users and clubs/events respectively, each protected by composite uniqueness to prevent duplicates. Comments reference exactly one context (club or event), modeled through nullable foreign keys plus a mutual-exclusion check constraint. Resource metadata links uploaded files to owners, while file binaries are stored in Supabase Storage. Event registration capacity control is enforced through a database trigger connected to event_registrations insertion logic.

This ER model corresponds directly to the SQL schema used by CampusHub. In conclusion, the diagram provides a precise relational blueprint for understanding integrity, ownership, and participation structures.

## Diagram 5: UML Deployment Diagram – CampusHub Runtime and Service Topology

The objective of this deployment diagram is to represent the physical/runtime architecture of CampusHub across client, application, and backend service layers. Standard UML deployment notation is used through nodes, devices, deployed components, and communication paths. The model distinguishes execution contexts clearly so that browser-side behavior, server-side processing, and managed backend services are not conflated.

At the client layer, separate student and administrator browsers execute React client components for interactive operations. At the application layer, the Next.js application is hosted on Vercel and contains server-side rendering, server actions, route handlers, proxy-based session refresh logic, and role-aware authentication checks. At the backend services layer, Supabase provides authentication, PostgreSQL data storage with RLS and constraints, and object storage for files. HTTPS links connect browsers to Vercel, while application components communicate with Supabase services for identity verification, relational queries/writes, signed download URL generation, and storage operations. Direct browser-to-storage upload paths are also represented for file transfer flows implemented in the project.

This deployment view matches the implemented architecture, including the absence of any separate standalone backend server. In conclusion, it offers a clear infrastructure-level understanding of how CampusHub is executed and secured in production.

## Diagram 6: System Flowchart – End-to-End CampusHub Request and Processing Flow

The objective of this system flowchart is to provide an end-to-end procedural view of how CampusHub handles user requests from entry to final response. Unlike the deployment diagram, which emphasizes infrastructure placement, this flowchart focuses on operational progression and decision logic. Standard flowchart notation is used: terminal symbols for start/end, process blocks for application operations, decision diamonds for conditional branches, and directed arrows to indicate control flow.

The flow begins when a student or administrator opens the portal. The request is first intercepted by the Next.js proxy layer, where session validation and refresh are performed through Supabase authentication integration. If no valid session exists, the user is directed to login or registration, where authentication actions are executed and profile initialization occurs for new accounts through database-triggered logic. After successful authentication, the route is loaded and role authorization checks are applied. Authorized requests proceed to server-side data retrieval under Row Level Security constraints. When write operations are triggered, server actions perform role checks and schema validation, then execute PostgreSQL updates or storage-linked file workflows. Finally, the system revalidates affected routes and returns success or error states to the user interface.

This flowchart directly represents implemented control behavior in CampusHub. In conclusion, it offers a clear and examiner-friendly explanation of runtime request handling and security-governed processing.
