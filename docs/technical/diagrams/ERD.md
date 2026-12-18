# SEIMS Entity Relationship Diagram (ERD)

> **Database:** PostgreSQL (`seims_db`, schema `public`)  
> **Source of Truth:** [`server/prisma/schema.prisma`](../../../server/prisma/schema.prisma)  
> **Scope:** All **55 implemented application tables** and **125 foreign key relationships**.

## 1. Complete System ERD (All 55 Tables)

```mermaid
erDiagram
    users ||--o| accounts : "userId"
    users ||--o| appeal_evidence_files : "studentId"
    appeal_evidence_files |o--o| appeals : "evidenceFileId"
    users |o--o| appeals : "reviewedById"
    users ||--o{ appeals : "studentId"
    placements ||--o{ attendances : "placementId"
    users ||--o{ attendances : "studentId"
    users ||--o| attendances : "supervisorId"
    users |o--o{ companies : "registeredById"
    users |o--o{ companies : "verifiedById"
    users |o--o| company_audit_logs : "actorId"
    companies ||--o| company_audit_logs : "companyId"
    users |o--o{ company_capacities : "approvedById"
    companies ||--o{ company_capacities : "companyId"
    users ||--o| company_capacities : "createdById"
    users |o--o{ company_capacities : "publishedById"
    users |o--o{ company_capacities : "reviewedById"
    company_capacities ||--o{ company_capacity_certifications : "capacityId"
    users |o--o{ company_capacity_criteria : "allocationAuthorizedById"
    company_capacities ||--o| company_capacity_criteria : "capacityId"
    users |o--o| company_capacity_criteria_histories : "actorId"
    company_capacities ||--o{ company_capacity_criteria_histories : "capacityId"
    users |o--o| company_capacity_histories : "actorId"
    company_capacities ||--o| company_capacity_histories : "capacityId"
    company_capacities ||--o{ company_capacity_prerequisite_courses : "capacityId"
    company_capacities ||--o{ company_capacity_skills : "capacityId"
    companies ||--o{ company_placement_notifications : "companyId"
    placements ||--o| company_placement_notifications : "placementId"
    users |o--o{ company_placement_notifications : "readById"
    users ||--o| company_placement_notifications : "studentId"
    users ||--o| company_rep_profiles : "userId"
    users ||--o| conversations : "participantOneId"
    users ||--o| conversations : "participantTwoId"
    placements |o--o{ conversations : "placementId"
    defense_rubric_criteria ||--o{ defense_evaluation_scores : "criterionId"
    defense_evaluations ||--o{ defense_evaluation_scores : "evaluationId"
    users ||--o| defense_evaluations : "evaluatorId"
    defense_schedules ||--o{ defense_evaluations : "scheduleId"
    defense_rooms ||--o{ defense_panel_members : "roomId"
    users ||--o| defense_panel_members : "userId"
    users ||--o| defense_rooms : "createdById"
    defense_rooms ||--o{ defense_schedules : "roomId"
    users ||--o| defense_schedules : "studentId"
    placements ||--o| departmental_grades : "placementId"
    users |o--o| departmental_grades : "publishedById"
    users ||--o{ departmental_grades : "studentId"
    conversations ||--o{ direct_messages : "conversationId"
    direct_messages |o--o{ direct_messages : "replyToId"
    users ||--o| direct_messages : "senderId"
    users |o--o{ grading_weight_configs : "updatedById"
    companies ||--o{ industry_supervisor_profiles : "companyId"
    users ||--o| industry_supervisor_profiles : "userId"
    company_capacities ||--o{ internship_applications : "capacityId"
    users |o--o| internship_applications : "reviewedById"
    users ||--o{ internship_applications : "studentId"
    users ||--o{ mentor_evaluations : "mentorId"
    placements ||--o| mentor_evaluations : "placementId"
    users ||--o| mentor_evaluations : "studentId"
    users ||--o| mentor_profiles : "userId"
    users ||--o{ notifications : "recipientId"
    users |o--o{ placement_histories : "actorId"
    companies ||--o{ placement_histories : "companyId"
    placements ||--o{ placement_histories : "placementId"
    users ||--o{ placement_runs : "createdById"
    users |o--o{ placement_runs : "finalizedById"
    users |o--o{ placement_runs : "reviewedById"
    internship_applications |o--o| placements : "applicationId"
    users ||--o{ placements : "assignedById"
    company_capacities |o--o{ placements : "capacityId"
    companies ||--o| placements : "companyId"
    users |o--o| placements : "mentorId"
    users ||--o| placements : "studentId"
    users |o--o| placements : "supervisorId"
    users ||--o| report_comments : "authorId"
    reports ||--o{ report_comments : "reportId"
    users ||--o| report_files : "studentId"
    reports ||--o| report_versions : "reportId"
    placements ||--o| reports : "placementId"
    users ||--o| reports : "studentId"
    users ||--o| sessions : "userId"
    users ||--o| student_dismissed_notifications : "recipientId"
    users ||--o| student_mentor_assignments : "assignedById"
    users ||--o{ student_mentor_assignments : "mentorId"
    users ||--o{ student_mentor_assignments : "studentId"
    users ||--o| student_profiles : "userId"
    users ||--o| student_supervisor_assignments : "assignedById"
    companies ||--o{ student_supervisor_assignments : "companyId"
    placements ||--o{ student_supervisor_assignments : "placementId"
    users ||--o{ student_supervisor_assignments : "studentId"
    users ||--o{ student_supervisor_assignments : "supervisorId"
    industry_supervisor_profiles |o--o{ student_supervisor_assignments : "supervisorProfileId"
    users ||--o{ supervision_visits : "mentorId"
    placements ||--o| supervision_visits : "placementId"
    users ||--o| supervision_visits : "studentId"
    users ||--o{ supervision_visits : "supervisorId"
    student_supervisor_assignments ||--o{ supervisor_assignment_notifications : "assignmentId"
    companies ||--o{ supervisor_assignment_notifications : "companyId"
    placements ||--o{ supervisor_assignment_notifications : "placementId"
    users ||--o{ supervisor_assignment_notifications : "studentId"
    users ||--o{ supervisor_assignment_notifications : "supervisorId"
    placements ||--o| supervisor_evaluations : "placementId"
    users ||--o| supervisor_evaluations : "studentId"
    users ||--o| supervisor_evaluations : "supervisorId"
    placements ||--o| supervisor_final_reports : "placementId"
    users ||--o{ supervisor_final_reports : "studentId"
    users ||--o| supervisor_final_reports : "supervisorId"
    placements ||--o{ supervisor_monthly_reports : "placementId"
    users ||--o{ supervisor_monthly_reports : "studentId"
    users ||--o| supervisor_monthly_reports : "supervisorId"
    users ||--o| supervisor_projects : "supervisorId"
    placements ||--o{ supervisor_tasks : "placementId"
    users ||--o{ supervisor_tasks : "studentId"
    users ||--o{ supervisor_tasks : "supervisorId"
    placements ||--o| task_evaluations : "placementId"
    users ||--o| task_evaluations : "studentId"
    users ||--o| task_evaluations : "supervisorId"
    supervisor_tasks ||--o| task_evaluations : "taskId"
    users |o--o{ task_submissions : "reviewedById"
    users ||--o| task_submissions : "studentId"
    supervisor_tasks ||--o| task_submissions : "taskId"
    users ||--o| tasks : "assignedById"
    placements ||--o{ tasks : "placementId"
    users ||--o{ tasks : "studentId"
    companies |o--o| users : "companyId"
    users |o--o{ users : "createdById"

    accounts {
        text id PK
        text accountId
        text providerId
        text userId FK
        text accessToken
        text refreshToken
        text idToken
        timestamp accessTokenExpiresAt
        timestamp refreshTokenExpiresAt
        text scope
        text password
        timestamp createdAt
        timestamp updatedAt
    }
    appeal_evidence_files {
        text id PK
        text studentId FK
        text originalName
        text mimeType
        int4 sizeBytes
        bytea content
        timestamp createdAt
    }
    appeals {
        text id PK
        text studentId FK
        text evidenceFileId FK
        AppealCategory category
        text subject
        text description
        text evidenceUrl
        text evidenceFileName
        text evidenceMimeType
        int4 evidenceSizeBytes
        AppealStatus status
        text resolutionNote
        text reviewedById FK
        timestamp resolvedAt
        timestamp createdAt
        timestamp updatedAt
    }
    attendances {
        text id PK
        text placementId FK
        text supervisorId FK
        text studentId FK
        date date
        AttendanceStatus status
        text remark
        timestamp createdAt
        timestamp updatedAt
    }
    companies {
        text id PK
        text name UK
        text industrySector
        text address
        text tinNumber UK
        text city
        text region
        text website
        text contactEmail
        text contactPhone
        PartnershipStatus partnershipStatus
        text description
        text companySize
        bool isProfileCompleted
        timestamp profileCompletedAt
        CompanyVerificationStatus verificationStatus
        text verifiedById FK
        timestamp verifiedAt
        text verificationNote
        text mouReferenceNumber
        text mouFileUrl
        timestamp mouStartDate
        timestamp mouEndDate
        text registeredById FK
        timestamp createdAt
        timestamp updatedAt
    }
    company_audit_logs {
        text id PK
        text companyId FK
        text actorId FK
        CompanyAuditAction action
        text_arr changedFields
        jsonb previousValues
        jsonb newValues
        text note
        timestamp createdAt
    }
    company_capacities {
        text id PK
        text companyId FK
        text title
        text description
        text specialization
        InternshipType internshipType
        text_arr availablePositions
        text academicYear
        Semester semester
        int4 totalSlots
        int4 remainingSlots
        int4 maleCapacity
        int4 femaleCapacity
        float8 minimumGpa
        text_arr requiredSkills
        text criteria
        timestamp applicationDeadline
        text duration
        text location
        CapacityStatus status
        text createdById FK
        timestamp submittedAt
        text publishedById FK
        text approvedById FK
        timestamp approvedAt
        text reviewedById FK
        timestamp reviewedAt
        text reviewFeedback
        timestamp createdAt
        timestamp updatedAt
    }
    company_capacity_certifications {
        text id PK
        text capacityId FK
        text certificationName
        text issuingOrganization
        CriteriaRequirementType requirementType
        timestamp createdAt
        timestamp updatedAt
    }
    company_capacity_criteria {
        text id PK
        text capacityId FK,UK
        float8 minimumCgpa
        float8 gradingScaleMax
        text academicEligibilityNote
        WorkModality workModality
        AllocationPreferenceType allocationPreferenceType
        int4 reservedSlotsCount
        text allocationPolicyCode
        text allocationPolicyJustification
        PolicyAuthorizationStatus allocationAuthorizationStatus
        text allocationAuthorizedById FK
        timestamp allocationAuthorizedAt
        text allocationAuthorizationNote
        timestamp createdAt
        timestamp updatedAt
    }
    company_capacity_criteria_histories {
        text id PK
        text capacityId FK
        text actorId FK
        CriteriaChangeSection section
        CriteriaChangeAction action
        CapacityStatus capacityStatusAtChange
        text summary
        jsonb previousValue
        jsonb newValue
        timestamp createdAt
    }
    company_capacity_histories {
        text id PK
        text capacityId FK
        text actorId FK
        CapacityHistoryAction action
        CapacityStatus fromStatus
        CapacityStatus toStatus
        int4 totalCapacitySnapshot
        text feedback
        timestamp createdAt
    }
    company_capacity_prerequisite_courses {
        text id PK
        text capacityId FK
        text courseCode
        text courseName
        CriteriaRequirementType requirementType
        timestamp createdAt
        timestamp updatedAt
    }
    company_capacity_skills {
        text id PK
        text capacityId FK
        text skillName
        text category
        CriteriaRequirementType requirementType
        timestamp createdAt
        timestamp updatedAt
    }
    company_placement_notifications {
        text id PK
        text companyId FK
        text placementId FK,UK
        text studentId FK
        text title
        text message
        text academicYear
        text assignedTechnicalArea
        bool isRead
        timestamp readAt
        text readById FK
        timestamp createdAt
    }
    company_rep_profiles {
        text id PK
        text userId FK,UK
        text firstName
        text middleName
        text lastName
        text jobTitle
        text department
        timestamp invitedAt
        timestamp activatedAt
        timestamp createdAt
        timestamp updatedAt
    }
    conversations {
        text id PK
        text placementId FK
        text participantOneId FK
        text participantTwoId FK
        timestamp lastMessageAt
        timestamp createdAt
        timestamp updatedAt
    }
    defense_evaluation_scores {
        text id PK
        text evaluationId FK
        text criterionId FK
        float8 score
    }
    defense_evaluations {
        text id PK
        text scheduleId FK
        text evaluatorId FK
        float8 totalScore
        text remarks
        bool isFinalized
        timestamp submittedAt
        timestamp createdAt
        timestamp updatedAt
    }
    defense_panel_members {
        text id PK
        text roomId FK
        text userId FK
        DefensePanelRole panelRole
        timestamp accessExpiresAt
        timestamp assignedAt
    }
    defense_rooms {
        text id PK
        text name
        text buildingLocation
        timestamp date
        text sessionWindow
        text createdById FK
        timestamp createdAt
        timestamp updatedAt
    }
    defense_rubric_criteria {
        text id PK
        text name
        text description
        float8 maxScore
        int4 displayOrder
        bool isActive
        timestamp createdAt
        timestamp updatedAt
    }
    defense_schedules {
        text id PK
        text roomId FK
        text studentId FK
        text projectTitle
        timestamp scheduledStartTime
        timestamp scheduledEndTime
        DefenseScheduleStatus status
        timestamp createdAt
        timestamp updatedAt
    }
    departmental_grades {
        text id PK
        text placementId FK,UK
        text studentId FK
        float8 supervisorScore
        float8 supervisorMaxScore
        float8 mentorScore
        float8 mentorMaxScore
        float8 defenseScore
        float8 defenseMaxScore
        float8 totalScore
        float8 totalMaxScore
        text letterGrade
        text remarks
        bool isPublished
        timestamp publishedAt
        text publishedById FK
        timestamp createdAt
        timestamp updatedAt
    }
    direct_messages {
        text id PK
        text conversationId FK
        text senderId FK
        text content
        bool isRead
        timestamp readAt
        timestamp editedAt
        timestamp deletedForAllAt
        text_arr deletedForUserIds
        text replyToId FK
        text forwardedFromId
        text attachmentName
        text attachmentUrl
        text attachmentType
        int4 attachmentSize
        timestamp createdAt
    }
    grading_weight_configs {
        text id PK
        text academicYear UK
        float8 mentorWeight
        float8 defenseWeight
        float8 supervisorWeight
        bool isActive
        text updatedById FK
        timestamp createdAt
        timestamp updatedAt
    }
    industry_supervisor_profiles {
        text id PK
        text userId FK,UK
        text companyId FK
        text fullName
        text corporateEmail
        text technicalPosition
        text department
        SupervisorServiceStatus serviceStatus
        timestamp deactivatedAt
        timestamp reactivatedAt
        timestamp createdAt
        timestamp updatedAt
    }
    internship_application_cycle_settings {
        text id PK
        bool isOpen
        text_arr eligibleBatches
        timestamp createdAt
        timestamp updatedAt
    }
    internship_applications {
        text id PK
        text studentId FK
        text capacityId FK
        int4 priority
        text preferredPosition
        text preferredLocation
        text_arr skills
        float8 cgpaSnapshot
        text resumeUrl
        text resumeFileName
        text previousExperience
        text certificateUrl
        text certificateFileName
        text coverNote
        InternshipApplicationStatus status
        text reviewedById FK
        timestamp reviewedAt
        text reviewNote
        timestamp createdAt
        timestamp updatedAt
    }
    mentor_evaluations {
        text id PK
        text placementId FK,UK
        text mentorId FK
        text studentId FK
        float8 awardedScore
        float8 maxScore
        text comment
        EvaluationStatus status
        timestamp submittedAt
        timestamp createdAt
        timestamp updatedAt
    }
    mentor_profiles {
        text id PK
        text userId FK,UK
        AcademicTitle title
        text firstName
        text middleName
        text lastName
        bool capacityEnabled
        int4 maximumStudents
        timestamp createdAt
        timestamp updatedAt
    }
    notifications {
        text id PK
        text recipientId FK
        text title
        text message
        NotificationType type
        text entityType
        text entityId
        bool isRead
        timestamp readAt
        timestamp createdAt
    }
    placement_histories {
        text id PK
        text placementId FK
        text companyId FK
        text actorId FK
        text eventType
        PlacementStatus previousStatus
        PlacementStatus newStatus
        text assignedTechnicalArea
        text note
        timestamp createdAt
    }
    placement_runs {
        text id PK
        text academicYear
        PlacementRunStatus status
        text createdById FK
        jsonb provisionalResults
        PlacementRunReviewStatus reviewStatus
        text reviewedById FK
        timestamp reviewedAt
        text reviewNote
        jsonb finalizedResults
        text finalizedById FK
        timestamp createdAt
        timestamp completedAt
        timestamp finalizedAt
        timestamp updatedAt
    }
    placements {
        text id PK
        text studentId FK
        text companyId FK
        text mentorId FK
        text supervisorId FK
        text academicYear
        timestamp startDate
        timestamp endDate
        PlacementStatus status
        text assignmentLetterUrl
        text assignedById FK
        text capacityId FK
        timestamp createdAt
        timestamp updatedAt
        text applicationId FK,UK
    }
    report_comments {
        text id PK
        text reportId FK
        text authorId FK
        text comment
        timestamp createdAt
        timestamp updatedAt
    }
    report_files {
        text id PK
        text studentId FK
        text originalName
        text mimeType
        int4 sizeBytes
        bytea content
        timestamp createdAt
    }
    report_versions {
        text id PK
        text reportId FK
        int4 versionNumber
        text title
        text summary
        text fileUrl
        text fileName
        text mimeType
        int4 sizeBytes
        timestamp weekStartDate
        timestamp weekEndDate
        text mondayActivity
        text tuesdayActivity
        text wednesdayActivity
        text thursdayActivity
        text fridayActivity
        text saturdayActivity
        text sundayActivity
        timestamp submittedAt
    }
    reports {
        text id PK
        text placementId FK
        text studentId FK
        ReportType reportType
        int4 weekNumber
        text title
        text summary
        text fileUrl
        text fileName
        text mimeType
        int4 sizeBytes
        timestamp weekStartDate
        timestamp weekEndDate
        text mondayActivity
        text tuesdayActivity
        text wednesdayActivity
        text thursdayActivity
        text fridayActivity
        text saturdayActivity
        text sundayActivity
        text acceptedByMentorName
        timestamp acceptedByMentorAt
        text mentorSignature
        text departmentComments
        ReportStatus status
        int4 currentVersion
        timestamp submittedAt
        timestamp updatedAt
    }
    sessions {
        text id PK
        timestamp expiresAt
        text token UK
        timestamp createdAt
        timestamp updatedAt
        text ipAddress
        text userAgent
        text userId FK
    }
    student_dismissed_notifications {
        text id PK
        text recipientId FK
        text entityType
        text entityId
        timestamp dismissedAt
    }
    student_mentor_assignments {
        text id PK
        text studentId FK
        text mentorId FK
        text assignedById FK
        StudentMentorAssignmentStatus status
        timestamp assignedAt
        timestamp endedAt
        timestamp createdAt
        timestamp updatedAt
    }
    student_profiles {
        text id PK
        text userId FK,UK
        text studentId UK
        text firstName
        text middleName
        text lastName
        Gender gender
        Department department
        Program program
        text batch
        EnrollmentStatus enrollmentStatus
        float8 cgpa
        timestamp createdAt
        timestamp updatedAt
    }
    student_supervisor_assignments {
        text id PK
        text placementId FK
        text studentId FK
        text supervisorId FK
        text supervisorProfileId FK
        text companyId FK
        text assignedById FK
        text academicYear
        text technicalArea
        text groupBatchKey
        StudentSupervisorAssignmentStatus status
        text reassignmentReason
        timestamp assignedAt
        timestamp endedAt
        timestamp createdAt
        timestamp updatedAt
    }
    supervision_visits {
        text id PK
        text placementId FK
        text studentId FK
        text mentorId FK
        text supervisorId FK
        timestamp scheduledAt
        text purpose
        text location
        SupervisionVisitStatus status
        text supervisorNote
        timestamp proposedRescheduleAt
        timestamp respondedAt
        text observations
        text recommendations
        timestamp createdAt
        timestamp updatedAt
    }
    supervisor_assignment_notifications {
        text id PK
        text assignmentId FK
        text placementId FK
        text companyId FK
        text supervisorId FK
        text studentId FK
        SupervisorAssignmentNotificationEvent eventType
        text title
        text message
        bool isRead
        timestamp readAt
        timestamp createdAt
    }
    supervisor_evaluations {
        text id PK
        text placementId FK
        text supervisorId FK
        text studentId FK
        float8 finalProjectWeight
        float8 dailyContributionsWeight
        float8 attendanceWeight
        float8 finalProjectScore
        float8 dailyContributionsScore
        float8 attendanceScore
        float8 totalMaxScore
        float8 totalAwardedScore
        float8 percentage
        text comment
        EvaluationStatus status
        timestamp submittedAt
        timestamp createdAt
        timestamp updatedAt
    }
    supervisor_final_reports {
        text id PK
        text placementId FK,UK
        text supervisorId FK
        text studentId FK
        text completionSummary
        text tasksOverview
        text attendanceOverview
        text strengths
        text areasForImprovement
        text recommendation
        jsonb dbuAssessment
        FinalReportStatus status
        timestamp submittedAt
        timestamp createdAt
        timestamp updatedAt
    }
    supervisor_monthly_reports {
        text id PK
        text placementId FK
        text supervisorId FK
        text studentId FK
        int4 monthNumber
        text monthLabel
        text status
        jsonb scores
        float8 generalSubtotal
        float8 personalSubtotal
        float8 professionalSubtotal
        float8 totalPercentage
        text remark
        bool submittedToHead
        jsonb digitalSignature
        jsonb attendanceSnapshot
        text pdfFileName
        bytea pdfContent
        timestamp submittedAt
        timestamp createdAt
        timestamp updatedAt
    }
    supervisor_projects {
        text id PK
        text supervisorId FK
        varchar title
        text description
        timestamp createdAt
        timestamp updatedAt
    }
    supervisor_tasks {
        text id PK
        text placementId FK
        text supervisorId FK
        text studentId FK
        SupervisorTaskType taskType
        varchar projectName
        varchar title
        text instructions
        float8 maxScore
        timestamp dueDate
        text attachmentName
        text attachmentUrl
        text attachmentMimeType
        int4 attachmentSizeBytes
        SupervisorTaskStatus status
        text cancelReason
        timestamp cancelledAt
        timestamp createdAt
        timestamp updatedAt
    }
    task_evaluations {
        text id PK
        text taskId FK,UK
        text placementId FK
        text supervisorId FK
        text studentId FK
        float8 awardedScore
        text feedback
        timestamp evaluatedAt
        timestamp updatedAt
    }
    task_submissions {
        text id PK
        text taskId FK
        text studentId FK
        int4 version
        text submissionText
        text attachmentName
        text attachmentUrl
        text attachmentMimeType
        int4 attachmentSizeBytes
        text repositoryUrl
        text liveDemoUrl
        SubmissionReviewStatus status
        text supervisorFeedback
        text reviewedById FK
        timestamp reviewedAt
        timestamp submittedAt
    }
    tasks {
        text id PK
        text placementId FK
        text studentId FK
        text assignedById FK
        TaskType taskType
        text title
        text description
        timestamp dueDate
        TaskStatus status
        bool requiresArtifact
        text studentNote
        text attachmentUrl
        timestamp startedAt
        timestamp submittedAt
        timestamp completedAt
        timestamp createdAt
        timestamp updatedAt
    }
    users {
        text id PK
        text name
        text email UK
        bool emailVerified
        text image
        timestamp createdAt
        timestamp updatedAt
        text identifier UK
        Role role
        PortalType portalType
        UserStatus status
        text phoneNumber
        text companyId FK
        timestamp accessExpiresAt
        text createdById FK
    }
    verifications {
        text id PK
        text identifier
        text value
        timestamp expiresAt
        timestamp createdAt
        timestamp updatedAt
    }
```

## 2. Foreign Key Relationship Summary

| Parent Table (Referenced) | Child Table (Referencing) | Foreign Key Column | Constraint Name | On Delete | On Update |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `users` | `accounts` | `userId` → `id` | `accounts_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `appeal_evidence_files` | `studentId` → `id` | `appeal_evidence_files_studentId_fkey` | `CASCADE` | `CASCADE` |
| `appeal_evidence_files` | `appeals` | `evidenceFileId` → `id` | `appeals_evidenceFileId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `appeals` | `reviewedById` → `id` | `appeals_reviewedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `appeals` | `studentId` → `id` | `appeals_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `attendances` | `placementId` → `id` | `attendances_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `attendances` | `studentId` → `id` | `attendances_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `attendances` | `supervisorId` → `id` | `attendances_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `companies` | `registeredById` → `id` | `companies_registeredById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `companies` | `verifiedById` → `id` | `companies_verifiedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `company_audit_logs` | `actorId` → `id` | `company_audit_logs_actorId_fkey` | `SET NULL` | `CASCADE` |
| `companies` | `company_audit_logs` | `companyId` → `id` | `company_audit_logs_companyId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_capacities` | `approvedById` → `id` | `company_capacities_approvedById_fkey` | `SET NULL` | `CASCADE` |
| `companies` | `company_capacities` | `companyId` → `id` | `company_capacities_companyId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_capacities` | `createdById` → `id` | `company_capacities_createdById_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `company_capacities` | `publishedById` → `id` | `company_capacities_publishedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `company_capacities` | `reviewedById` → `id` | `company_capacities_reviewedById_fkey` | `SET NULL` | `CASCADE` |
| `company_capacities` | `company_capacity_certifications` | `capacityId` → `id` | `company_capacity_certifications_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_criteria` | `allocationAuthorizedById` → `id` | `company_capacity_criteria_allocationAuthorizedById_fkey` | `SET NULL` | `CASCADE` |
| `company_capacities` | `company_capacity_criteria` | `capacityId` → `id` | `company_capacity_criteria_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_criteria_histories` | `actorId` → `id` | `company_capacity_criteria_histories_actorId_fkey` | `SET NULL` | `CASCADE` |
| `company_capacities` | `company_capacity_criteria_histories` | `capacityId` → `id` | `company_capacity_criteria_histories_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_histories` | `actorId` → `id` | `company_capacity_histories_actorId_fkey` | `SET NULL` | `CASCADE` |
| `company_capacities` | `company_capacity_histories` | `capacityId` → `id` | `company_capacity_histories_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `company_capacities` | `company_capacity_prerequisite_courses` | `capacityId` → `id` | `company_capacity_prerequisite_courses_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `company_capacities` | `company_capacity_skills` | `capacityId` → `id` | `company_capacity_skills_capacityId_fkey` | `CASCADE` | `CASCADE` |
| `companies` | `company_placement_notifications` | `companyId` → `id` | `company_placement_notifications_companyId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `company_placement_notifications` | `placementId` → `id` | `company_placement_notifications_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `company_placement_notifications` | `readById` → `id` | `company_placement_notifications_readById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `company_placement_notifications` | `studentId` → `id` | `company_placement_notifications_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `company_rep_profiles` | `userId` → `id` | `company_rep_profiles_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `conversations` | `participantOneId` → `id` | `conversations_participantOneId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `conversations` | `participantTwoId` → `id` | `conversations_participantTwoId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `conversations` | `placementId` → `id` | `conversations_placementId_fkey` | `SET NULL` | `CASCADE` |
| `defense_rubric_criteria` | `defense_evaluation_scores` | `criterionId` → `id` | `defense_evaluation_scores_criterionId_fkey` | `RESTRICT` | `CASCADE` |
| `defense_evaluations` | `defense_evaluation_scores` | `evaluationId` → `id` | `defense_evaluation_scores_evaluationId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `defense_evaluations` | `evaluatorId` → `id` | `defense_evaluations_evaluatorId_fkey` | `RESTRICT` | `CASCADE` |
| `defense_schedules` | `defense_evaluations` | `scheduleId` → `id` | `defense_evaluations_scheduleId_fkey` | `CASCADE` | `CASCADE` |
| `defense_rooms` | `defense_panel_members` | `roomId` → `id` | `defense_panel_members_roomId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `defense_panel_members` | `userId` → `id` | `defense_panel_members_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `defense_rooms` | `createdById` → `id` | `defense_rooms_createdById_fkey` | `RESTRICT` | `CASCADE` |
| `defense_rooms` | `defense_schedules` | `roomId` → `id` | `defense_schedules_roomId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `defense_schedules` | `studentId` → `id` | `defense_schedules_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `departmental_grades` | `placementId` → `id` | `departmental_grades_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `departmental_grades` | `publishedById` → `id` | `departmental_grades_publishedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `departmental_grades` | `studentId` → `id` | `departmental_grades_studentId_fkey` | `CASCADE` | `CASCADE` |
| `conversations` | `direct_messages` | `conversationId` → `id` | `direct_messages_conversationId_fkey` | `CASCADE` | `CASCADE` |
| `direct_messages` | `direct_messages` | `replyToId` → `id` | `direct_messages_replyToId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `direct_messages` | `senderId` → `id` | `direct_messages_senderId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `grading_weight_configs` | `updatedById` → `id` | `grading_weight_configs_updatedById_fkey` | `SET NULL` | `CASCADE` |
| `companies` | `industry_supervisor_profiles` | `companyId` → `id` | `industry_supervisor_profiles_companyId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `industry_supervisor_profiles` | `userId` → `id` | `industry_supervisor_profiles_userId_fkey` | `CASCADE` | `CASCADE` |
| `company_capacities` | `internship_applications` | `capacityId` → `id` | `internship_applications_capacityId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `internship_applications` | `reviewedById` → `id` | `internship_applications_reviewedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `internship_applications` | `studentId` → `id` | `internship_applications_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `mentor_evaluations` | `mentorId` → `id` | `mentor_evaluations_mentorId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `mentor_evaluations` | `placementId` → `id` | `mentor_evaluations_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `mentor_evaluations` | `studentId` → `id` | `mentor_evaluations_studentId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `mentor_profiles` | `userId` → `id` | `mentor_profiles_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `notifications` | `recipientId` → `id` | `notifications_recipientId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `placement_histories` | `actorId` → `id` | `placement_histories_actorId_fkey` | `SET NULL` | `CASCADE` |
| `companies` | `placement_histories` | `companyId` → `id` | `placement_histories_companyId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `placement_histories` | `placementId` → `id` | `placement_histories_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `placement_runs` | `createdById` → `id` | `placement_runs_createdById_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `placement_runs` | `finalizedById` → `id` | `placement_runs_finalizedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `placement_runs` | `reviewedById` → `id` | `placement_runs_reviewedById_fkey` | `SET NULL` | `CASCADE` |
| `internship_applications` | `placements` | `applicationId` → `id` | `placements_applicationId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `placements` | `assignedById` → `id` | `placements_assignedById_fkey` | `RESTRICT` | `CASCADE` |
| `company_capacities` | `placements` | `capacityId` → `id` | `placements_capacityId_fkey` | `RESTRICT` | `CASCADE` |
| `companies` | `placements` | `companyId` → `id` | `placements_companyId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `placements` | `mentorId` → `id` | `placements_mentorId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `placements` | `studentId` → `id` | `placements_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `placements` | `supervisorId` → `id` | `placements_supervisorId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `report_comments` | `authorId` → `id` | `report_comments_authorId_fkey` | `RESTRICT` | `CASCADE` |
| `reports` | `report_comments` | `reportId` → `id` | `report_comments_reportId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `report_files` | `studentId` → `id` | `report_files_studentId_fkey` | `CASCADE` | `CASCADE` |
| `reports` | `report_versions` | `reportId` → `id` | `report_versions_reportId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `reports` | `placementId` → `id` | `reports_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `reports` | `studentId` → `id` | `reports_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `sessions` | `userId` → `id` | `sessions_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `student_dismissed_notifications` | `recipientId` → `id` | `student_dismissed_notifications_recipientId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `student_mentor_assignments` | `assignedById` → `id` | `student_mentor_assignments_assignedById_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `student_mentor_assignments` | `mentorId` → `id` | `student_mentor_assignments_mentorId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `student_mentor_assignments` | `studentId` → `id` | `student_mentor_assignments_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `student_profiles` | `userId` → `id` | `student_profiles_userId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `assignedById` → `id` | `student_supervisor_assignments_assignedById_fkey` | `RESTRICT` | `CASCADE` |
| `companies` | `student_supervisor_assignments` | `companyId` → `id` | `student_supervisor_assignments_companyId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `student_supervisor_assignments` | `placementId` → `id` | `student_supervisor_assignments_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `studentId` → `id` | `student_supervisor_assignments_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `supervisorId` → `id` | `student_supervisor_assignments_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `industry_supervisor_profiles` | `student_supervisor_assignments` | `supervisorProfileId` → `id` | `student_supervisor_assignments_supervisorProfileId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `supervision_visits` | `mentorId` → `id` | `supervision_visits_mentorId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `supervision_visits` | `placementId` → `id` | `supervision_visits_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervision_visits` | `studentId` → `id` | `supervision_visits_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervision_visits` | `supervisorId` → `id` | `supervision_visits_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `student_supervisor_assignments` | `supervisor_assignment_notifications` | `assignmentId` → `id` | `supervisor_assignment_notifications_assignmentId_fkey` | `CASCADE` | `CASCADE` |
| `companies` | `supervisor_assignment_notifications` | `companyId` → `id` | `supervisor_assignment_notifications_companyId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `supervisor_assignment_notifications` | `placementId` → `id` | `supervisor_assignment_notifications_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_assignment_notifications` | `studentId` → `id` | `supervisor_assignment_notifications_studentId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_assignment_notifications` | `supervisorId` → `id` | `supervisor_assignment_notifications_supervisorId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `supervisor_evaluations` | `placementId` → `id` | `supervisor_evaluations_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_evaluations` | `studentId` → `id` | `supervisor_evaluations_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_evaluations` | `supervisorId` → `id` | `supervisor_evaluations_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `supervisor_final_reports` | `placementId` → `id` | `supervisor_final_reports_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_final_reports` | `studentId` → `id` | `supervisor_final_reports_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_final_reports` | `supervisorId` → `id` | `supervisor_final_reports_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `supervisor_monthly_reports` | `placementId` → `id` | `supervisor_monthly_reports_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_monthly_reports` | `studentId` → `id` | `supervisor_monthly_reports_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_monthly_reports` | `supervisorId` → `id` | `supervisor_monthly_reports_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_projects` | `supervisorId` → `id` | `supervisor_projects_supervisorId_fkey` | `CASCADE` | `CASCADE` |
| `placements` | `supervisor_tasks` | `placementId` → `id` | `supervisor_tasks_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_tasks` | `studentId` → `id` | `supervisor_tasks_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_tasks` | `supervisorId` → `id` | `supervisor_tasks_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `task_evaluations` | `placementId` → `id` | `task_evaluations_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `task_evaluations` | `studentId` → `id` | `task_evaluations_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `users` | `task_evaluations` | `supervisorId` → `id` | `task_evaluations_supervisorId_fkey` | `RESTRICT` | `CASCADE` |
| `supervisor_tasks` | `task_evaluations` | `taskId` → `id` | `task_evaluations_taskId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `task_submissions` | `reviewedById` → `id` | `task_submissions_reviewedById_fkey` | `SET NULL` | `CASCADE` |
| `users` | `task_submissions` | `studentId` → `id` | `task_submissions_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `supervisor_tasks` | `task_submissions` | `taskId` → `id` | `task_submissions_taskId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `tasks` | `assignedById` → `id` | `tasks_assignedById_fkey` | `RESTRICT` | `CASCADE` |
| `placements` | `tasks` | `placementId` → `id` | `tasks_placementId_fkey` | `CASCADE` | `CASCADE` |
| `users` | `tasks` | `studentId` → `id` | `tasks_studentId_fkey` | `RESTRICT` | `CASCADE` |
| `companies` | `users` | `companyId` → `id` | `users_companyId_fkey` | `SET NULL` | `CASCADE` |
| `users` | `users` | `createdById` → `id` | `users_createdById_fkey` | `SET NULL` | `CASCADE` |
