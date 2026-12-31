import { Navigate, lazyRouteComponent } from "@tanstack/react-router";
const TeacherDashboard = lazyRouteComponent(() => import("@/pages/teacher/TeacherDashboard"));
const Plannings = lazyRouteComponent(() => import("@/pages/teacher/planning"));
const SessionAttendence = lazyRouteComponent(() => import("@/pages/teacher/session/SessionAttendence"));
const ModuleScheduleList = lazyRouteComponent(() => import("@/pages/teacher/schedule/ModuleScheduleList"));
const SessionScheduleList = lazyRouteComponent(() => import("@/pages/teacher/schedule/SessionScheduleList"));
const ModuleView = lazyRouteComponent(() => import("@/pages/teacher/schedule/ModuleView"));
const Evaluations = lazyRouteComponent(() => import("@/pages/teacher/evaluvations"));
const ViewSubmission = lazyRouteComponent(() => import("@/pages/teacher/evaluvations/ViewSubmission"));
const ExamList = lazyRouteComponent(() => import("@/pages/teacher/exam"));
const OtherExamList = lazyRouteComponent(() => import("@/pages/teacher/exam/OtherExamList"));
const OtherExamDetail = lazyRouteComponent(() => import("@/pages/teacher/exam/OtherExamDetail"));
const PracticalExamList = lazyRouteComponent(() => import("@/pages/teacher/exam/PracticalExamList"));
const PracticalExamDetail = lazyRouteComponent(() => import("@/pages/teacher/exam/PracticalExamDetail"));
const PracticalExamEvaluationPage = lazyRouteComponent(() => import("@/pages/teacher/exam/PracticalExamEvaluationPage"));
const ExamDetail = lazyRouteComponent(() => import("@/pages/teacher/exam/ExamDetail"));
const TeacherNotifications = lazyRouteComponent(() => import("@/pages/teacher/notification"));
const TeacherNotificationDetail = lazyRouteComponent(() => import("@/pages/teacher/notification/NotificationDetail"));
const TeacherProformaListPage = lazyRouteComponent(() => import("@/pages/teacher/invoices/TeacherProformaListPage"));
const TeacherProformaDetailPage = lazyRouteComponent(() => import("@/pages/teacher/invoices/TeacherProformaDetailPage"));
const TeacherThesis = lazyRouteComponent(() => import("@/pages/teacher/thesis"));
const TeacherStudentDetail = lazyRouteComponent(() => import("@/pages/teacher/thesis/TeacherStudentDetail"));
const TeacherIdCardPage = lazyRouteComponent(() => import("@/pages/teacher/id-card"));

export const teacherRoutes = [
  {
    path: "/teacher",
    component: () => <Navigate to="/teacher/dashboard" replace />,
  },
  { path: "/teacher/dashboard", component: TeacherDashboard },
  { path: "/teacher/id-card", component: TeacherIdCardPage },
  { path: "/teacher/mark-attendance/$id", component: SessionAttendence },
  { path: "/teacher/planning", component: Plannings },
  { path: "/teacher/schedules/module/$id", component: SessionScheduleList },
  { path: "/teacher/schedules", component: ModuleScheduleList },
  { path: "/teacher/schedules/$id", component: ModuleView },
  { path: "/teacher/evaluations", component: Evaluations },
  { path: "/teacher/evaluations/$id", component: ViewSubmission },
  { path: "/teacher/thesis", component: TeacherThesis },
  {
    path: "/teacher/thesis/$thesisId/trajectories/$trajectoryId/students/$userId",
    component: TeacherStudentDetail,
  },
  { path: "/teacher/master-thesis", component: TeacherThesis },
  {
    path: "/teacher/master-thesis/$thesisId/trajectories/$trajectoryId/students/$userId",
    component: TeacherStudentDetail,
  },
  { path: "/teacher/exams", component: ExamList },
  { path: "/teacher/practical-exams", component: PracticalExamList },
  { path: "/teacher/practical-exams/$id", component: PracticalExamDetail },
  {
    path: "/teacher/practical-exams/$id/evaluate/$applicationId",
    component: PracticalExamEvaluationPage,
  },
  { path: "/teacher/other-exams", component: OtherExamList },
  { path: "/teacher/other-exams/$exam_id", component: OtherExamDetail },
  { path: "/teacher/exams/$exam_id/$planning_id", component: ExamDetail },
  { path: "/teacher/notifications", component: TeacherNotifications },
  { path: "/teacher/notifications/$id", component: TeacherNotificationDetail },
  { path: "/teacher/proforma-invoices", component: TeacherProformaListPage },
  { path: "/teacher/proforma-invoices/$id", component: TeacherProformaDetailPage },
];
