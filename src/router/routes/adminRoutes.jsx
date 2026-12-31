import { Navigate, lazyRouteComponent } from "@tanstack/react-router";
const Programs = lazyRouteComponent(() => import("@/pages/admin/program"));
const ProgramDetail = lazyRouteComponent(() => import("@/pages/admin/program/ProgramDetail"));
const ThesisList = lazyRouteComponent(() => import("@/pages/admin/thesis"));
const ThesisDetail = lazyRouteComponent(() => import("@/pages/admin/thesis/ThesisDetail"));
const ThesisTeachers = lazyRouteComponent(() => import("@/pages/admin/thesis/ThesisTeachers"));
const ThesisSteps = lazyRouteComponent(() => import("@/pages/admin/thesis/ThesisSteps"));
const ThesisDeadlines = lazyRouteComponent(() => import("@/pages/admin/thesis/ThesisDeadlines"));
const TrajectoryDetails = lazyRouteComponent(() => import("@/pages/admin/thesis/TrajectoryDetails"));
const TrajectoryStudentDetail = lazyRouteComponent(() => import("@/pages/admin/thesis/TrajectoryStudentDetail"));
const MasterTrajectoryDetails = lazyRouteComponent(() => import("@/pages/admin/master-thesis/MasterTrajectoryDetails"));
const MasterTrajectoryStudentDetail = lazyRouteComponent(() => import("@/pages/admin/master-thesis/MasterTrajectoryStudentDetail"));
const MarkingSchemePage = lazyRouteComponent(() => import("@/pages/admin/thesis/MarkingSchemePage"));
const Submissions = lazyRouteComponent(() => import("@/pages/admin/submission"));
const Locations = lazyRouteComponent(() => import("@/pages/admin/location"));
const ApplicationReview = lazyRouteComponent(() => import("@/pages/admin/application-review"));
const AdminManagement = lazyRouteComponent(() => import("@/pages/admin/admin-management"));
const RoleManagement = lazyRouteComponent(() => import("@/pages/admin/role-management"));
const Language = lazyRouteComponent(() => import("@/pages/admin/language"));
const SpecialExceptions = lazyRouteComponent(() => import("@/pages/admin/special-exception"));
const Intakes = lazyRouteComponent(() => import("@/pages/admin/intake"));
import ProtectedRoute from "@/components/ProtectedRoute";
import { getRequiredPermissions } from "@/utils/permissionUtils";
const AdminDashboard = lazyRouteComponent(() => import("@/pages/admin/dashboard/AdminDashboard"));
const IntakeDetails = lazyRouteComponent(() => import("@/pages/admin/intake/IntakeDetails"));
const BatchDetails = lazyRouteComponent(() => import("@/pages/admin/batch/BatchDetails"));
const StudentDetails = lazyRouteComponent(() => import("@/pages/admin/intake/StudentDetails"));
const EnrolledStudentDetails = lazyRouteComponent(() => import("@/pages/admin/intake/EnrolledStudentDetails"));
const Academics = lazyRouteComponent(() => import("@/pages/admin/academics"));
const TeacherQualification = lazyRouteComponent(() => import("@/pages/admin/teacher-qualification"));
const Teachers = lazyRouteComponent(() => import("@/pages/admin/teacher"));
const TeacherDetails = lazyRouteComponent(() => import("@/pages/admin/teacher/TeacherDetails"));
const Planning = lazyRouteComponent(() => import("@/pages/admin/planning"));
const SkillDaysList = lazyRouteComponent(() => import("@/pages/admin/skill-days"));
const SkillDayDetail = lazyRouteComponent(() => import("@/pages/admin/skill-days/SkillDayDetail"));
const SkillDayGroupStudents = lazyRouteComponent(() => import("@/pages/admin/skill-days/SkillDayGroupStudents"));
const AllStudents = lazyRouteComponent(() => import("@/pages/admin/student"));
const StudentView = lazyRouteComponent(() => import("@/pages/admin/student/StudentView"));
const LocationChanges = lazyRouteComponent(() => import("@/pages/admin/student/LocationChanges"));
const StudentIdAdminPage = lazyRouteComponent(() => import("@/pages/admin/student-id"));
const TeacherIdAdminPage = lazyRouteComponent(() => import("@/pages/admin/teacher-id"));
const ProofOfEnrollmentAdminPage = lazyRouteComponent(() => import("@/pages/admin/proof-of-enrollment"));
const ConfirmationOfAttendanceAdminPage = lazyRouteComponent(() => import("@/pages/admin/confirmation-of-attendance"));
// const CertificateOfParticipationAdminPage = lazyRouteComponent(() => import("@/pages/admin/certificate-of-participation"));
const AllReports = lazyRouteComponent(() => import("@/pages/admin/finance-management/AllReports"));
const CityReports = lazyRouteComponent(() => import("@/pages/admin/finance-management/CityReports"));
const ProgramReports = lazyRouteComponent(() => import("@/pages/admin/finance-management/ProgramReports"));
const BatchReports = lazyRouteComponent(() => import("@/pages/admin/finance-management/BatchReports"));
const ModuleReports = lazyRouteComponent(() => import("@/pages/admin/finance-management/ModuleReports"));
const UnpaidModulesReport = lazyRouteComponent(() => import("@/pages/admin/finance-management/UnpaidModulesReport"));
const FinanceManagement = lazyRouteComponent(() => import("@/pages/admin/finance-management"));
const StudentwiseReport = lazyRouteComponent(() => import("@/pages/admin/finance-management/StudentwiseReport"));
const TransactionLogs = lazyRouteComponent(() => import("@/pages/admin/finance-management/TransactionLogs"));
const KmoManagement = lazyRouteComponent(() => import("@/pages/admin/finance-management/KmoManagement"));
const ThirdPartyPaymentManagement = lazyRouteComponent(() => import("@/pages/admin/finance-management/ThirdPartyPaymentManagement"));
const FkfManagement = lazyRouteComponent(() => import("@/pages/admin/finance-management/FkfManagement"));
const QuestionBanks = lazyRouteComponent(() => import("@/pages/admin/question-bank"));
const QuestionBankDetail = lazyRouteComponent(() => import("@/pages/admin/question-bank/QuestionBankDetail"));
const Exams = lazyRouteComponent(() => import("@/pages/admin/exam"));
const ExamDetail = lazyRouteComponent(() => import("@/pages/admin/exam/ExamDetail"));
const EvaluationTemplatesPage = lazyRouteComponent(() =>
  import("@/pages/admin/evaluation/EvaluationTemplatesPage")
);
const EvaluationTemplateBuilderPage = lazyRouteComponent(() =>
  import("@/pages/admin/evaluation/EvaluationTemplateBuilderPage")
);
const EvaluationTemplatePreviewPage = lazyRouteComponent(() =>
  import("@/pages/admin/evaluation/EvaluationTemplatePreviewPage")
);
const ResitPlanningPage = lazyRouteComponent(() => import("@/pages/admin/exam/ResitPlanning"));
const ResitPlanningDetailPage = lazyRouteComponent(() => import("@/pages/admin/exam/ResitPlanningDetail"));
const AttendenceView = lazyRouteComponent(() => import("@/pages/admin/student/AttendenceView"));
const AllContracts = lazyRouteComponent(() => import("@/pages/admin/contract/AllContracts"));
const StudentContracts = lazyRouteComponent(() => import("@/pages/admin/contract/StudentContracts"));
const Notifications = lazyRouteComponent(() => import("@/pages/admin/notification"));
const NotificationDetail = lazyRouteComponent(() => import("@/pages/admin/notification/NotificationDetail"));
const LtiManagement = lazyRouteComponent(() => import("@/pages/admin/lti"));
const IntegrationsPage = lazyRouteComponent(() => import("@/pages/admin/integrations"));
const QueueManagementPage = lazyRouteComponent(() => import("@/pages/admin/queue-management"));
const CustomInvoices = lazyRouteComponent(() => import("@/pages/admin/finance-management/CustomInvoices"));
const StudentCornerCMS = lazyRouteComponent(() => import("@/pages/admin/student-corner"));
const ArchiveStudents = lazyRouteComponent(() => import("@/pages/admin/archive/students"));
const ArchiveStudentView = lazyRouteComponent(() => import("@/pages/admin/archive/students/ArchiveStudentView"));
const ArchiveProgrammes = lazyRouteComponent(() => import("@/pages/admin/archive/programmes"));
const ArchiveProgrammeDetail = lazyRouteComponent(() => import("@/pages/admin/archive/programmes/ProgrammeDetail"));
const ArchiveCohorts = lazyRouteComponent(() => import("@/pages/admin/archive/cohorts"));
const ArchiveCohortDetail = lazyRouteComponent(() => import("@/pages/admin/archive/cohorts/CohortDetail"));
const ArchiveInvoices = lazyRouteComponent(() => import("@/pages/admin/archive/invoices"));
const ArchiveInvoiceDetail = lazyRouteComponent(() => import("@/pages/admin/archive/invoices/InvoiceDetail"));
const ArchiveEntities = lazyRouteComponent(() => import("@/pages/admin/archive/entities"));
const ArchiveEntityBrowser = lazyRouteComponent(() => import("@/pages/admin/archive/entities/EntityBrowser"));
const Results = lazyRouteComponent(() => import("@/pages/admin/results"));
const PracticalResultDetailsPage = lazyRouteComponent(() => import("@/pages/admin/results/PracticalResultDetailsPage"));
const ContractTypes = lazyRouteComponent(() => import("@/pages/admin/contract-type"));
const Departments = lazyRouteComponent(() => import("@/pages/admin/department"));
const Regions = lazyRouteComponent(() => import("@/pages/admin/region"));
const TeachingRegions = lazyRouteComponent(() => import("@/pages/admin/teaching-region"));
const AccountingMappings = lazyRouteComponent(() => import("@/pages/admin/accounting-mapping"));
const ProformaAdminManagement = lazyRouteComponent(() => import("@/components/admin/ProformaAdminManagement"));
const ProformaSettingsConfig = lazyRouteComponent(() => import("@/components/admin/ProformaSettingsConfig"));
const ProformaInvoiceDetailPage = lazyRouteComponent(() => import("@/pages/admin/finance-management/ProformaInvoiceDetailPage"));
const ProformaInvoicePrintPage = lazyRouteComponent(() => import("@/pages/admin/finance-management/ProformaInvoicePrintPage"));
const KmoInvoicePrintPage = lazyRouteComponent(() => import("@/pages/admin/finance-management/KmoInvoicePrintPage"));
// Temporarily disabled — bulk credit note creation & official documents
// const BulkCreditNotes = lazyRouteComponent(() => import("@/pages/admin/finance-management/BulkCreditNotes"));
// const OfficialDocuments = lazyRouteComponent(() => import("@/pages/admin/finance-management/OfficialDocuments"));

const withPermissionProtection = (Component, path, { adminOnly = false } = {}) => {
  const requiredPermissions = getRequiredPermissions(path);
  return () => (
    <ProtectedRoute requiredPermissions={requiredPermissions} adminOnly={adminOnly}>
      <Component />
    </ProtectedRoute>
  );
};

export const adminRoutes = [
  {
    path: "/admin",
    component: () => <Navigate to="/admin/dashboard" replace />,
  },
  {
    path: "/admin/dashboard",
    component: withPermissionProtection(AdminDashboard, "/admin/dashboard"),
  },
  {
    path: "/admin/program",
    component: withPermissionProtection(Programs, "/admin/program"),
  },
  {
    path: "/admin/program/$id",
    component: withPermissionProtection(ProgramDetail, "/admin/program"),
  },
  {
    path: "/admin/thesis",
    component: withPermissionProtection(ThesisList, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id",
    component: withPermissionProtection(ThesisDetail, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/teachers",
    component: withPermissionProtection(ThesisTeachers, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/steps",
    component: withPermissionProtection(ThesisSteps, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/deadlines",
    component: withPermissionProtection(ThesisDeadlines, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/marking-scheme",
    component: withPermissionProtection(MarkingSchemePage, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/trajectories/$trajectoryId",
    component: withPermissionProtection(TrajectoryDetails, "/admin/thesis"),
  },
  {
    path: "/admin/thesis/$id/trajectories/$trajectoryId/students/$userId",
    component: withPermissionProtection(TrajectoryStudentDetail, "/admin/thesis"),
  },
  {
    path: "/admin/master-thesis",
    component: withPermissionProtection(ThesisList, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id",
    component: withPermissionProtection(ThesisDetail, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id/teachers",
    component: withPermissionProtection(ThesisTeachers, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id/steps",
    component: withPermissionProtection(ThesisSteps, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id/deadlines",
    component: withPermissionProtection(ThesisDeadlines, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id/marking-scheme",
    component: withPermissionProtection(MarkingSchemePage, "/admin/master-thesis"),
  },
  {
    path: "/admin/master-thesis/$id/trajectories/$trajectoryId",
    component: withPermissionProtection(
      MasterTrajectoryDetails,
      "/admin/master-thesis"
    ),
  },
  {
    path: "/admin/master-thesis/$id/trajectories/$trajectoryId/students/$userId",
    component: withPermissionProtection(
      MasterTrajectoryStudentDetail,
      "/admin/master-thesis"
    ),
  },
  {
    path: "/admin/planning",
    component: withPermissionProtection(Planning, "/admin/planning"),
  },
  {
    path: "/admin/standalone-modules",
    component: withPermissionProtection(SkillDaysList, "/admin/standalone-modules"),
  },
  {
    path: "/admin/standalone-modules/$id",
    component: withPermissionProtection(SkillDayDetail, "/admin/standalone-modules"),
  },
  {
    path: "/admin/standalone-modules/$id/attachment/$attachmentId",
    component: withPermissionProtection(SkillDayGroupStudents, "/admin/standalone-modules"),
  },
  {
    path: "/admin/locations",
    component: withPermissionProtection(Locations, "/admin/locations"),
  },
  {
    path: "/admin/languages",
    component: withPermissionProtection(Language, "/admin/languages"),
  },
  {
    path: "/admin/contract-types",
    component: withPermissionProtection(ContractTypes, "/admin/contract-types"),
  },
  {
    path: "/admin/departments",
    component: withPermissionProtection(Departments, "/admin/departments"),
  },
  {
    path: "/admin/regions",
    component: withPermissionProtection(Regions, "/admin/regions"),
  },
  {
    path: "/admin/teaching-regions",
    component: withPermissionProtection(TeachingRegions, "/admin/teaching-regions"),
  },
  {
    path: "/admin/accounting-mappings",
    component: withPermissionProtection(
      AccountingMappings,
      "/admin/accounting-mappings",
    ),
  },
  {
    path: "/admin/special-exceptions",
    component: withPermissionProtection(
      SpecialExceptions,
      "/admin/special-exceptions",
    ),
  },
  {
    path: "/admin/lecturer-data",
    component: withPermissionProtection(
      TeacherQualification,
      "/admin/lecturer-data",
    ),
  },
  {
    path: "/admin/teacher-management",
    component: withPermissionProtection(Teachers, "/admin/teacher-management"),
  },
  {
    path: "/admin/teacher-management/$id",
    component: withPermissionProtection(
      TeacherDetails,
      "/admin/teacher-management",
    ),
  },
   {
    path: "/admin/student-management",
    component: withPermissionProtection(AllStudents, "/admin/student-management"),
  },
  {
    path: "/admin/student-id",
    component: withPermissionProtection(StudentIdAdminPage, "/admin/student-id"),
  },
  {
    path: "/admin/proof-of-enrollment",
    component: withPermissionProtection(
      ProofOfEnrollmentAdminPage,
      "/admin/proof-of-enrollment",
    ),
  },
  {
    path: "/admin/confirmation-of-attendance",
    component: withPermissionProtection(
      ConfirmationOfAttendanceAdminPage,
      "/admin/confirmation-of-attendance",
    ),
  },
  // {
  //   path: "/admin/certificate-of-participation",
  //   component: withPermissionProtection(
  //     CertificateOfParticipationAdminPage,
  //     "/admin/certificate-of-participation",
  //   ),
  // },
  {
    path: "/admin/teacher-id",
    component: withPermissionProtection(TeacherIdAdminPage, "/admin/teacher-id"),
  },
  {
    path: "/admin/location-changes",
    component: withPermissionProtection(LocationChanges, "/admin/student-management"),
  },
  {
    path: "/admin/student-management/$id",
    component: withPermissionProtection(
      StudentDetails,
      "/admin/student-management",
    ),
  },
  {path:"/admin/student-management/$id/attendence",
  component:withPermissionProtection(
    AttendenceView,
    "/admin/student-management",
  )},
  {
    path: "/admin/submission",
    component: withPermissionProtection(Submissions, "/admin/submission"),
  },
  {
    path: "/admin/submission/$id",
    component: withPermissionProtection(Submissions, "/admin/submission"),
  },
  {
    path: "/admin/finance-reports",
    component: withPermissionProtection(
      FinanceManagement,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/finance-reports/all",
    component: withPermissionProtection(
      AllReports,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/custom-invoices",
    component: withPermissionProtection(
      CustomInvoices,
      "/admin/custom-invoices",
    ),
  },
  {
    path: "/admin/proforma-invoices",
    component: withPermissionProtection(
      ProformaAdminManagement,
      "/admin/proforma-invoices",
    ),
  },
  {
    path: "/admin/proforma-invoices/$id",
    component: withPermissionProtection(
      ProformaInvoiceDetailPage,
      "/admin/proforma-invoices",
    ),
  },
  {
    path: "/admin/kmo-applications/invoice/$id/print",
    component: withPermissionProtection(
      KmoInvoicePrintPage,
      "/admin/kmo-applications",
    ),
  },
  {
    path: "/admin/proforma-invoices/$id/print",
    component: withPermissionProtection(
      ProformaInvoicePrintPage,
      "/admin/proforma-invoices",
    ),
  },
  {
    path: "/admin/proforma-settings",
    component: withPermissionProtection(
      ProformaSettingsConfig,
      "/admin/proforma-settings",
    ),
  },
  {
    path: "/admin/finance-reports/city",
    component: withPermissionProtection(
      CityReports,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/finance-reports/student",
    component: withPermissionProtection(
      StudentwiseReport,
      "/admin/student-reports",
    ),
  },
  {
    path: "/admin/finance-reports/program",
    component: withPermissionProtection(
      ProgramReports,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/finance-reports/batch",
    component: withPermissionProtection(
      BatchReports,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/finance-reports/module",
    component: withPermissionProtection(
      ModuleReports,
      "/admin/finance-reports",
    ),
  },
  {
    path: "/admin/finance-reports/unpaid-modules",
    component: withPermissionProtection(
      UnpaidModulesReport,
      "/admin/finance-reports",
      { adminOnly: true },
    ),
  },
  {
    path: "/admin/finance-reports/transactions",
    component: withPermissionProtection(
      TransactionLogs,
      "/admin/finance-reports",
    ),
  },
  // Temporarily disabled — bulk credit note creation & official documents
  // {
  //   path: "/admin/finance-reports/bulk-credit-notes",
  //   component: withPermissionProtection(
  //     BulkCreditNotes,
  //     "/admin/finance-reports",
  //     { adminOnly: true },
  //   ),
  // },
  // {
  //   path: "/admin/official-documents",
  //   component: withPermissionProtection(
  //     OfficialDocuments,
  //     "/admin/finance-reports",
  //     { adminOnly: true },
  //   ),
  // },
  {
    path: "/admin/kmo-applications",
    component: withPermissionProtection(
      KmoManagement,
      "/admin/kmo-applications",
    ),
  },
  {
    path: "/admin/third-party-payments",
    component: withPermissionProtection(
      ThirdPartyPaymentManagement,
      "/admin/third-party-payments",
    ),
  },
  {
    path: "/admin/fkf",
    component: withPermissionProtection(FkfManagement, "/admin/fkf"),
  },
  {
    path: "/admin/admission-administration/application-review",
    component: withPermissionProtection(
      ApplicationReview,
      "/admin/admission-administration/application-review",
    ),
  },
  {
    path: "/admin/submissions",
    component: withPermissionProtection(
      Submissions,
      "/admin/submissions",
    ),
  },
  {
    path: "/admin/admission-administration/academics",
    component: withPermissionProtection(
      Academics,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admission-administration/academics/$id",
    component: withPermissionProtection(
      Intakes,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admission-administration/academics/intakes/$id",
    component: withPermissionProtection(
      IntakeDetails,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admission-administration/academics/intakes/student/$id",
    component: withPermissionProtection(
      EnrolledStudentDetails,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admission-administration/academics/intakes/batch/$id",
    component: withPermissionProtection(
      BatchDetails,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admission-administration/academics/intakes/batch/student/$id",
    component: withPermissionProtection(
      StudentDetails,
      "/admin/admission-administration/academics",
    ),
  },
  {
    path: "/admin/admin-management",
    component: withPermissionProtection(
      AdminManagement,
      "/admin/admin-management",
    ),
  },
  {
    path: "/admin/role-management",
    component: withPermissionProtection(
      RoleManagement,
      "/admin/role-management",
    ),
  },
  {
    path: "/admin/examination/question-banks",
    component: withPermissionProtection(
      QuestionBanks,
      "/admin/examination/question-banks",
    ),
  },
  {
    path: "/admin/examination/question-banks/$id",
    component: withPermissionProtection(
      QuestionBankDetail,
      "/admin/examination/question-banks",
    ),
  },
  {
    path: "/admin/examination/exams",
    component: withPermissionProtection(Exams, "/admin/examination/exams"),
  },
  {
    path: "/admin/examination/exams/$id",
    component: withPermissionProtection(
      ExamDetail,
      "/admin/examination/exams",
    ),
  },
  {
    path: "/admin/examination/evaluation-templates",
    component: withPermissionProtection(
      EvaluationTemplatesPage,
      "/admin/examination/evaluation-templates",
    ),
  },
  {
    path: "/admin/examination/evaluation-templates/$id",
    component: withPermissionProtection(
      EvaluationTemplateBuilderPage,
      "/admin/examination/evaluation-templates",
    ),
  },
  {
    path: "/admin/examination/evaluation-templates/$id/preview",
    component: withPermissionProtection(
      EvaluationTemplatePreviewPage,
      "/admin/examination/evaluation-templates",
    ),
  },
  {
    path: "/admin/examination/resit-planning",
    component: withPermissionProtection(
      ResitPlanningPage,
      "/admin/examination/resit-planning",
    ),
  },
  {
    path: "/admin/examination/resit-planning/$id",
    component: withPermissionProtection(
      ResitPlanningDetailPage,
      "/admin/examination/resit-planning",
    ),
  },
  {
    path: "/admin/examination/resit-planning/:id",
    component: withPermissionProtection(
      ResitPlanningDetailPage,
      "/admin/examination/resit-planning",
    ),
  },
  {
    path: "/admin/results",
    component: withPermissionProtection(Results, "/admin/results"),
  },
  {
    path: "/admin/results/practical/$plannedId/student/$applicationId",
    component: withPermissionProtection(
      PracticalResultDetailsPage,
      "/admin/results",
    ),
  },
  {
    path: "/admin/contracts",
    component: withPermissionProtection(AllContracts, "/admin/contracts"),
  },
  {
    path: "/admin/student-contracts",
    component: withPermissionProtection(StudentContracts, "/admin/contracts"),
  },
  {
    path: "/admin/notification-management",
    component: withPermissionProtection(Notifications, "/admin/notification-management"),
  },
  {
    path: "/admin/notification-management/$id",
    component: withPermissionProtection(NotificationDetail, "/admin/notification-management"),
  },
  {
    path: "/admin/lti-management",
    component: withPermissionProtection(LtiManagement, "/admin/lti-management"),
  },
  {
    path: "/admin/integrations",
    component: withPermissionProtection(IntegrationsPage, "/admin/integrations"),
  },
  {
    path: "/admin/queue-management",
    component: withPermissionProtection(
      QueueManagementPage,
      "/admin/queue-management",
    ),
  },
  {
    path: "/admin/student-corner",
    component: withPermissionProtection(StudentCornerCMS, "/admin/student-corner"),
  },
  // CoachView Archive — read-only historical data portal (see backend
  // docs/COACHVIEW_MIGRATION.md). Every page here is read-only by construction.
  {
    path: "/admin/archive",
    component: () => <Navigate to="/admin/archive/students" replace />,
  },
  {
    path: "/admin/archive/students",
    component: withPermissionProtection(ArchiveStudents, "/admin/archive/students"),
  },
  {
    path: "/admin/archive/students/$id",
    component: withPermissionProtection(ArchiveStudentView, "/admin/archive/students"),
  },
  {
    path: "/admin/archive/programmes",
    component: withPermissionProtection(ArchiveProgrammes, "/admin/archive/programmes"),
  },
  {
    path: "/admin/archive/programmes/$id",
    component: withPermissionProtection(ArchiveProgrammeDetail, "/admin/archive/programmes"),
  },
  {
    path: "/admin/archive/cohorts",
    component: withPermissionProtection(ArchiveCohorts, "/admin/archive/cohorts"),
  },
  {
    path: "/admin/archive/cohorts/$id",
    component: withPermissionProtection(ArchiveCohortDetail, "/admin/archive/cohorts"),
  },
  {
    path: "/admin/archive/invoices",
    component: withPermissionProtection(ArchiveInvoices, "/admin/archive/invoices"),
  },
  {
    path: "/admin/archive/invoices/$id",
    component: withPermissionProtection(ArchiveInvoiceDetail, "/admin/archive/invoices"),
  },
  {
    path: "/admin/archive/entities",
    component: withPermissionProtection(ArchiveEntities, "/admin/archive/entities"),
  },
  {
    path: "/admin/archive/entities/$entity",
    component: withPermissionProtection(ArchiveEntityBrowser, "/admin/archive/entities"),
  },
];
