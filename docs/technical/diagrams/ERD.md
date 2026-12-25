# SEIMS Entity Relationship Diagram (ERD)

> **Database:** PostgreSQL (`seims_db`, schema `public`)  
> **Source of Truth:** [`server/prisma/schema.prisma`](../../../server/prisma/schema.prisma)  
> **Scope:** All **58 implemented application tables** and **131 foreign key relationships**.

## 1. Complete System ERD (All 58 Tables)

```mermaid
erDiagram
    companies |o--o{ users : "companyId"
    users |o--o{ users : "createdById"
    users ||--o{ sessions : "userId"
    users ||--o{ accounts : "userId"
    users ||--o| student_profiles : "userId"
    users ||--o| mentor_profiles : "userId"
    users ||--o| company_rep_profiles : "userId"
    users ||--o{ student_mentor_assignments : "studentId"
    users ||--o{ student_mentor_assignments : "mentorId"
    users ||--o{ student_mentor_assignments : "assignedById"
    users |o--o{ companies : "verifiedById"
    users |o--o{ companies : "registeredById"
    companies ||--o{ company_capacities : "companyId"
    users ||--o{ company_capacities : "createdById"
    users |o--o{ company_capacities : "publishedById"
    users |o--o{ company_capacities : "approvedById"
    users |o--o{ company_capacities : "reviewedById"
    companies ||--o{ company_audit_logs : "companyId"
    users |o--o{ company_audit_logs : "actorId"
    company_capacities ||--o{ company_capacity_histories : "capacityId"
    users |o--o{ company_capacity_histories : "actorId"
    company_capacities ||--o| company_capacity_criteria : "capacityId"
    users |o--o{ company_capacity_criteria : "allocationAuthorizedById"
    company_capacities ||--o{ company_capacity_skills : "capacityId"
    company_capacities ||--o{ company_capacity_certifications : "capacityId"
    company_capacities ||--o{ company_capacity_prerequisite_courses : "capacityId"
    company_capacities ||--o{ company_capacity_criteria_histories : "capacityId"
    users |o--o{ company_capacity_criteria_histories : "actorId"
    users ||--o{ placements : "studentId"
    companies ||--o{ placements : "companyId"
    users |o--o{ placements : "mentorId"
    users |o--o{ placements : "supervisorId"
    users ||--o{ placements : "assignedById"
    company_capacities |o--o{ placements : "capacityId"
    internship_applications |o--o| placements : "applicationId"
    users ||--o{ internship_applications : "studentId"
    company_capacities ||--o{ internship_applications : "capacityId"
    users |o--o{ internship_applications : "reviewedById"
    users ||--o{ placement_runs : "createdById"
    users |o--o{ placement_runs : "reviewedById"
    users |o--o{ placement_runs : "finalizedById"
    users ||--o{ supervisor_projects : "supervisorId"
    placements ||--o{ supervisor_tasks : "placementId"
    users ||--o{ supervisor_tasks : "supervisorId"
    users ||--o{ supervisor_tasks : "studentId"
    supervisor_tasks ||--o{ task_submissions : "taskId"
    users ||--o{ task_submissions : "studentId"
    users |o--o{ task_submissions : "reviewedById"
    supervisor_tasks ||--o| task_evaluations : "taskId"
    placements ||--o{ task_evaluations : "placementId"
    users ||--o{ task_evaluations : "supervisorId"
    users ||--o{ task_evaluations : "studentId"
    placements ||--o{ attendances : "placementId"
    users ||--o{ attendances : "supervisorId"
    users ||--o{ attendances : "studentId"
    placements ||--o{ supervisor_evaluations : "placementId"
    users ||--o{ supervisor_evaluations : "supervisorId"
    users ||--o{ supervisor_evaluations : "studentId"
    placements ||--o| supervisor_final_reports : "placementId"
    users ||--o{ supervisor_final_reports : "supervisorId"
    users ||--o{ supervisor_final_reports : "studentId"
    placements ||--o{ supervisor_monthly_reports : "placementId"
    users ||--o{ supervisor_monthly_reports : "supervisorId"
    users ||--o{ supervisor_monthly_reports : "studentId"
    placements ||--o{ supervision_visits : "placementId"
    users ||--o{ supervision_visits : "studentId"
    users ||--o{ supervision_visits : "mentorId"
    users ||--o{ supervision_visits : "supervisorId"
    placements |o--o{ conversations : "placementId"
    users ||--o{ conversations : "participantOneId"
    users ||--o{ conversations : "participantTwoId"
    conversations ||--o{ direct_messages : "conversationId"
    users ||--o{ direct_messages : "senderId"
    direct_messages |o--o{ direct_messages : "replyToId"
    users ||--o{ defense_rooms : "createdById"
    defense_rooms ||--o{ defense_panel_members : "roomId"
    users ||--o{ defense_panel_members : "userId"
    defense_rooms ||--o{ defense_schedules : "roomId"
    users ||--o{ defense_schedules : "studentId"
    defense_schedules ||--o{ defense_evaluations : "scheduleId"
    users ||--o{ defense_evaluations : "evaluatorId"
    defense_evaluations ||--o{ defense_evaluation_scores : "evaluationId"
    defense_rubric_criteria ||--o{ defense_evaluation_scores : "criterionId"
    placements ||--o{ placement_histories : "placementId"
    companies ||--o{ placement_histories : "companyId"
    users |o--o{ placement_histories : "actorId"
    companies ||--o{ company_placement_notifications : "companyId"
    placements ||--o| company_placement_notifications : "placementId"
    users ||--o{ company_placement_notifications : "studentId"
    users |o--o{ company_placement_notifications : "readById"
    users ||--o| industry_supervisor_profiles : "userId"
    companies ||--o{ industry_supervisor_profiles : "companyId"
    placements ||--o{ student_supervisor_assignments : "placementId"
    users ||--o{ student_supervisor_assignments : "studentId"
    users ||--o{ student_supervisor_assignments : "supervisorId"
    industry_supervisor_profiles |o--o{ student_supervisor_assignments : "supervisorProfileId"
    companies ||--o{ student_supervisor_assignments : "companyId"
    users ||--o{ student_supervisor_assignments : "assignedById"
    student_supervisor_assignments ||--o{ supervisor_assignment_notifications : "assignmentId"
    placements ||--o{ supervisor_assignment_notifications : "placementId"
    companies ||--o{ supervisor_assignment_notifications : "companyId"
    users ||--o{ supervisor_assignment_notifications : "supervisorId"
    users ||--o{ supervisor_assignment_notifications : "studentId"
    placements ||--o{ reports : "placementId"
    users ||--o{ reports : "studentId"
    reports ||--o{ report_versions : "reportId"
    reports ||--o{ report_comments : "reportId"
    users ||--o{ report_comments : "authorId"
    users ||--o{ report_files : "studentId"
    placements ||--o{ tasks : "placementId"
    users ||--o{ tasks : "studentId"
    users ||--o{ tasks : "assignedById"
    users ||--o{ appeals : "studentId"
    users |o--o{ appeals : "reviewedById"
    appeal_evidence_files |o--o{ appeals : "evidenceFileId"
    users ||--o{ appeal_evidence_files : "studentId"
    placements ||--o| departmental_grades : "placementId"
    users ||--o{ departmental_grades : "studentId"
    users |o--o{ departmental_grades : "publishedById"
    users |o--o{ grading_weight_configs : "updatedById"
    placements ||--o| mentor_evaluations : "placementId"
    users ||--o{ mentor_evaluations : "mentorId"
    users ||--o{ mentor_evaluations : "studentId"
    users ||--o{ notifications : "recipientId"
    users ||--o{ student_dismissed_notifications : "recipientId"
    companies ||--o| company_recommendation_templates : "companyId"
    users |o--o{ company_recommendation_templates : "updatedById"
    placements ||--o| issued_recommendation_letters : "placementId"
    companies ||--o{ issued_recommendation_letters : "companyId"
    users ||--o{ issued_recommendation_letters : "studentId"
    users ||--o{ issued_recommendation_letters : "issuedById"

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
    verifications {
        text id PK
        text identifier
        text value
        timestamp expiresAt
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
    company_capacity_skills {
        text id PK
        text capacityId FK
        text skillName
        text category
        CriteriaRequirementType requirementType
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
    company_capacity_prerequisite_courses {
        text id PK
        text capacityId FK
        text courseCode
        text courseName
        CriteriaRequirementType requirementType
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
    internship_applications {
        text id PK
        text studentId FK
        text capacityId FK
        int4 priority
        text preferredPosition
        float8 cgpaSnapshot
        InternshipApplicationStatus status
        text reviewedById FK
        timestamp reviewedAt
        text reviewNote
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
    supervisor_projects {
        text id PK
        text supervisorId FK
        text title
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
        text projectName
        text title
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
    attendances {
        text id PK
        text placementId FK
        text supervisorId FK
        text studentId FK
        timestamp date
        AttendanceStatus status
        text remark
        timestamp createdAt
        timestamp updatedAt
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
        text pdfFileName
        bytes pdfContent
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
        bytes pdfContent
        timestamp submittedAt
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
        text externalVisitorName
        text externalVisitorEmail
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
    defense_panel_members {
        text id PK
        text roomId FK
        text userId FK
        DefensePanelRole panelRole
        timestamp accessExpiresAt
        timestamp assignedAt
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
    defense_evaluation_scores {
        text id PK
        text evaluationId FK
        text criterionId FK
        float8 score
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
        bytes content
        timestamp createdAt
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
    appeal_evidence_files {
        text id PK
        text studentId FK
        text originalName
        text mimeType
        int4 sizeBytes
        bytes content
        timestamp createdAt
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
    student_dismissed_notifications {
        text id PK
        text recipientId FK
        text entityType
        text entityId
        timestamp dismissedAt
    }
    company_recommendation_templates {
        text id PK
        text companyId FK,UK
        text templateFilePath
        text templateFileName
        text templateMimeType
        text logoFilePath
        text logoFileName
        text logoMimeType
        text signatureFilePath
        text signatureFileName
        text signatureMimeType
        text signerName
        text signerTitle
        text defaultRecommendation
        jsonb fieldLayout
        text updatedById FK
        timestamp createdAt
        timestamp updatedAt
    }
    issued_recommendation_letters {
        text id PK
        text placementId FK,UK
        text companyId FK
        text studentId FK
        text issuedById FK
        text studentName
        text studentIdentifier
        text companyName
        text internshipDetails
        text performanceSummary
        text recommendationStatement
        text issueDateText
        text signerName
        text signerTitle
        text templateFilePath
        text templateFileName
        text templateMimeType
        text logoFilePath
        text logoMimeType
        text signatureFilePath
        text signatureMimeType
        text renderedPdfFilePath
        jsonb fieldLayout
        timestamp issuedAt
        timestamp updatedAt
    }
    system_audit_logs {
        text id PK
        text action
        text outcome
        text actorId
        text targetUserId
        text ipAddress
        text userAgent
        jsonb metadata
        timestamp createdAt
    }
```

## 2. Foreign Key Relationship Summary

| Parent Table (Referenced) | Child Table (Referencing) | Foreign Key Column | On Delete | On Update |
| :--- | :--- | :--- | :--- | :--- |
| `companies` | `users` | `companyId` → `id` | `SET NULL` | `CASCADE` |
| `users` | `users` | `createdById` → `id` | `SET NULL` | `CASCADE` |
| `users` | `sessions` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `accounts` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `student_profiles` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `mentor_profiles` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_rep_profiles` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `student_mentor_assignments` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `student_mentor_assignments` | `mentorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `student_mentor_assignments` | `assignedById` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `companies` | `verifiedById` → `id` | `SET NULL` | `CASCADE` |
| `users` | `companies` | `registeredById` → `id` | `SET NULL` | `CASCADE` |
| `companies` | `company_capacities` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_capacities` | `createdById` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `company_capacities` | `publishedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `company_capacities` | `approvedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `company_capacities` | `reviewedById` → `id` | `SETNULL` | `CASCADE` |
| `companies` | `company_audit_logs` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_audit_logs` | `actorId` → `id` | `SETNULL` | `CASCADE` |
| `company_capacities` | `company_capacity_histories` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_histories` | `actorId` → `id` | `SETNULL` | `CASCADE` |
| `company_capacities` | `company_capacity_criteria` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_criteria` | `allocationAuthorizedById` → `id` | `SETNULL` | `CASCADE` |
| `company_capacities` | `company_capacity_skills` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `company_capacities` | `company_capacity_certifications` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `company_capacities` | `company_capacity_prerequisite_courses` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `company_capacities` | `company_capacity_criteria_histories` | `capacityId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_capacity_criteria_histories` | `actorId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `placements` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `companies` | `placements` | `companyId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `placements` | `mentorId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `placements` | `supervisorId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `placements` | `assignedById` → `id` | `RESTRICT` | `CASCADE` |
| `company_capacities` | `placements` | `capacityId` → `id` | `RESTRICT` | `CASCADE` |
| `internship_applications` | `placements` | `applicationId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `internship_applications` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `company_capacities` | `internship_applications` | `capacityId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `internship_applications` | `reviewedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `placement_runs` | `createdById` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `placement_runs` | `reviewedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `placement_runs` | `finalizedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `supervisor_projects` | `supervisorId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `supervisor_tasks` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_tasks` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_tasks` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `supervisor_tasks` | `task_submissions` | `taskId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `task_submissions` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `task_submissions` | `reviewedById` → `id` | `SETNULL` | `CASCADE` |
| `supervisor_tasks` | `task_evaluations` | `taskId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `task_evaluations` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `task_evaluations` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `task_evaluations` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `attendances` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `attendances` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `attendances` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `supervisor_evaluations` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_evaluations` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_evaluations` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `supervisor_final_reports` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_final_reports` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_final_reports` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `supervisor_monthly_reports` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_monthly_reports` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervisor_monthly_reports` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `supervision_visits` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervision_visits` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervision_visits` | `mentorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `supervision_visits` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `conversations` | `placementId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `conversations` | `participantOneId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `conversations` | `participantTwoId` → `id` | `CASCADE` | `CASCADE` |
| `conversations` | `direct_messages` | `conversationId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `direct_messages` | `senderId` → `id` | `CASCADE` | `CASCADE` |
| `direct_messages` | `direct_messages` | `replyToId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `defense_rooms` | `createdById` → `id` | `RESTRICT` | `CASCADE` |
| `defense_rooms` | `defense_panel_members` | `roomId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `defense_panel_members` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `defense_rooms` | `defense_schedules` | `roomId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `defense_schedules` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `defense_schedules` | `defense_evaluations` | `scheduleId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `defense_evaluations` | `evaluatorId` → `id` | `RESTRICT` | `CASCADE` |
| `defense_evaluations` | `defense_evaluation_scores` | `evaluationId` → `id` | `CASCADE` | `CASCADE` |
| `defense_rubric_criteria` | `defense_evaluation_scores` | `criterionId` → `id` | `RESTRICT` | `CASCADE` |
| `placements` | `placement_histories` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `companies` | `placement_histories` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `placement_histories` | `actorId` → `id` | `SETNULL` | `CASCADE` |
| `companies` | `company_placement_notifications` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `company_placement_notifications` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_placement_notifications` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `company_placement_notifications` | `readById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `industry_supervisor_profiles` | `userId` → `id` | `CASCADE` | `CASCADE` |
| `companies` | `industry_supervisor_profiles` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `student_supervisor_assignments` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `supervisorId` → `id` | `RESTRICT` | `CASCADE` |
| `industry_supervisor_profiles` | `student_supervisor_assignments` | `supervisorProfileId` → `id` | `SETNULL` | `CASCADE` |
| `companies` | `student_supervisor_assignments` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `student_supervisor_assignments` | `assignedById` → `id` | `RESTRICT` | `CASCADE` |
| `student_supervisor_assignments` | `supervisor_assignment_notifications` | `assignmentId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `supervisor_assignment_notifications` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `companies` | `supervisor_assignment_notifications` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_assignment_notifications` | `supervisorId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `supervisor_assignment_notifications` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `reports` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `reports` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `reports` | `report_versions` | `reportId` → `id` | `CASCADE` | `CASCADE` |
| `reports` | `report_comments` | `reportId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `report_comments` | `authorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `report_files` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `tasks` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `tasks` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `tasks` | `assignedById` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `appeals` | `studentId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `appeals` | `reviewedById` → `id` | `SETNULL` | `CASCADE` |
| `appeal_evidence_files` | `appeals` | `evidenceFileId` → `id` | `SETNULL` | `CASCADE` |
| `users` | `appeal_evidence_files` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `placements` | `departmental_grades` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `departmental_grades` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `departmental_grades` | `publishedById` → `id` | `SETNULL` | `CASCADE` |
| `users` | `grading_weight_configs` | `updatedById` → `id` | `SETNULL` | `CASCADE` |
| `placements` | `mentor_evaluations` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `mentor_evaluations` | `mentorId` → `id` | `RESTRICT` | `CASCADE` |
| `users` | `mentor_evaluations` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `notifications` | `recipientId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `student_dismissed_notifications` | `recipientId` → `id` | `CASCADE` | `CASCADE` |
| `companies` | `company_recommendation_templates` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `company_recommendation_templates` | `updatedById` → `id` | `SETNULL` | `CASCADE` |
| `placements` | `issued_recommendation_letters` | `placementId` → `id` | `CASCADE` | `CASCADE` |
| `companies` | `issued_recommendation_letters` | `companyId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `issued_recommendation_letters` | `studentId` → `id` | `CASCADE` | `CASCADE` |
| `users` | `issued_recommendation_letters` | `issuedById` → `id` | `RESTRICT` | `CASCADE` |
