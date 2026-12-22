# SEIMS – Functional Requirements for the Company Representative Module

## 1. Introduction

The Company Representative module enables authorized representatives of partner software companies to manage their company profiles, declare internship capacity, define student eligibility criteria, receive officially assigned students, manage industry supervisors, and monitor internship activities.

Only companies with a verified, pre-existing partnership agreement with Debre Berhan University are permitted to access and use this module.

## 2. Functional Requirements

The following functional requirements describe the operations that the SEIMS system shall provide to the Company Representative.

### FR-01: Company Representative Account Provisioning and Profile Management

- The system shall allow the Department Head to register a Company Representative by providing their name, official email address, contact information, and associated company.
- The system shall allow the Department Head to associate the registered representative with an existing, verified university–company partnership record.
- The system shall generate or send an account activation invitation to the registered Company Representative through their official email address.
- The system shall allow the Company Representative to activate their account and securely set up their login credentials.
- The system shall require the Company Representative to complete their company profile, including company name, Commercial Registration/TIN, industry sector, office address, official website, and representative contact information.
- The system shall allow the Company Representative to view and update their company profile information.
- The system shall restrict access to internship management functionalities until the required company and partnership information has been verified.

### FR-02: Internship Capacity Management

- The system shall allow the Company Representative to create an internship capacity announcement for each academic year or semester.
- The system shall allow the Company Representative to specify the total number of students the company can accommodate during an internship cycle.
- The system shall allow the Company Representative to save capacity announcements as drafts before publication.
- Publishing a capacity announcement from a verified, active company shall make it `APPROVED` immediately, based on the partnership's prior manual approval; a second Department Head approval is not required.
- The system shall allow the Company Representative to manage selection criteria on draft, approved, and revision-requested announcements.
- The system shall allow the Company Representative to view announcement statuses, including:
  - `DRAFT`
  - `APPROVED`
  - `REVISION_REQUESTED`

### FR-03: Student Selection Criteria Management

- The system shall allow the Company Representative to define the minimum CGPA requirement for internship applicants.
- The system shall allow the Company Representative to specify the required technical skills, programming languages, frameworks, and development tools.
- The system shall allow the Company Representative to define gender-related allocation preferences or reserved slots in accordance with university policies.
- The system shall allow the Company Representative to specify required certifications and prerequisite courses.
- The system shall allow the Company Representative to define the internship work modality as On-site, Hybrid, or Remote.
- The system shall allow the Company Representative to update selection criteria while the announcement is still in draft or has been returned for revision.

### FR-04: Student Placement and Assignment Information Management

- The system shall allow the Company Representative to view the finalized list of students officially assigned to their company by the Department Head.
- The system shall display relevant student information, including student name, student ID, assigned technical area, and placement status.
- The system shall allow the Company Representative to access official university placement letters for assigned students.
- The system shall notify the Company Representative when new students are assigned to their company.
- The system shall prevent the Company Representative from independently adding, removing, or changing official student placements.

### FR-05: Industry Supervisor Management

- The system shall allow the Company Representative to register industry supervisors by providing their full name, corporate email, technical position, and department or team.
- The system shall allow the Company Representative to view the list of registered industry supervisors within their company.
- The system shall allow the Company Representative to update industry supervisor information.
- The system shall allow the Company Representative to deactivate or remove a supervisor from active service when necessary, while preserving historical assignment records.
- The system shall provide authorized account access to registered Industry Supervisors.

### FR-06: Student–Supervisor Assignment Management

- The system shall allow the Company Representative to assign officially placed students to registered Industry Supervisors.
- The system shall allow the Company Representative to assign students individually or in groups to appropriate supervisors based on their technical areas.
- The system shall allow the Company Representative to view the current student–supervisor assignments.
- The system shall allow the Company Representative to reassign students to another Industry Supervisor when necessary.
- The system shall maintain the history of previous supervisor assignments.
- The system shall notify the newly assigned Industry Supervisor and update the student's dashboard with the supervisor's information.

### FR-07: Internship Monitoring and Coordination

- The system shall allow the Company Representative to view an overview of students assigned to their company and their respective supervisors.
- The system shall allow the Company Representative to monitor the status of weekly logbook reviews and industry evaluations conducted by supervisors.
- The system shall display pending and overdue supervisor activities requiring attention.
- The system shall allow the Company Representative to communicate with the Department Head regarding internship-related matters.
- The system shall notify the Company Representative about important internship updates, requests, and coordination activities.