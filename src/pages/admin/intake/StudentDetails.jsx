import EditStudentDialog from "@/components/admin/student/EditStudentDialog";
import { Pencil, Download, MoreVertical, Eye } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// Temporarily disabled — credit note creation
// import CreateCreditNoteDialog from "@/pages/admin/finance-management/components/CreateCreditNoteDialog";
import CreditNoteDetailsDialog from "@/pages/admin/finance-management/components/CreditNoteDetailsDialog";
import StudentCreditNoteDocumentsTab from "./StudentCreditNoteDocumentsTab";
// import StudentPriceAdjustmentsTab from "./StudentPriceAdjustmentsTab";
import UserCard from "@/components/admin/UserCard";
import StudentCompaniesCard from "@/components/admin/student/StudentCompaniesCard";
import { useCanModify } from "@/hooks/useCanModify";
import StudentAttendanceTable from "@/components/admin/StudentAttendanceTable";
import ModuleSelectionCard from "@/components/admin/manual-therapy/ModuleSelectionCard";
import PreMigrationHistory from "@/components/admin/student/PreMigrationHistory";
import AssignedModulesSection from "@/components/admin/student/AssignedModulesSection";
import PreviousExamResultsSection from "@/components/admin/student/PreviousExamResultsSection";
import AnswerSheetModal from "@/components/teacher/exam/AnswerSheetModal";
import { useMigratedYearHistory } from "@/store/useArchiveStore";
import { ErrorMessage, LoadingState } from "@/components/common";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import { useGetStudentByApplication, useGetStudentExamsByApplication } from "@/store/useIntakeStore";
import {
  useGetSpecialExceptions,
  useGetStudentAttendance,
  useGetStudentPayments,
  useGetStudentInvoices,
  useGetStudentReceipts,
  useUpdateStudentSpecialExceptions,
  useGetStudentProfileLogs,
} from "@/store/useStudentStore";
import { resolvePreviousEducationLabel } from "@/utils/previousEducation";
import { getInvoiceHtml, getInvoicePrintHtml } from "@/api/paymentApi";
import { useParams, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatTZ } from "@/utils/dateUtils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import { Pagination } from "@/components/ui/table/Pagination";
import StatusBadge from "@/components/StatusBadge";
import moment from "moment";
import StudentAttachments from "./StudentAttachments";
import StudentThesisTab from "@/components/admin/student/StudentThesisTab";
import StudentEnrollmentsPanel from "@/components/admin/student/StudentEnrollmentsPanel";
import IdCardDocumentTab from "@/components/id-card/IdCardDocumentTab";
import ProofOfEnrollmentDocumentTab from "@/components/proof-of-enrollment/ProofOfEnrollmentDocumentTab";
import ConfirmationOfAttendanceDocumentTab from "@/components/confirmation-of-attendance/ConfirmationOfAttendanceDocumentTab";
// import CertificateOfParticipationDocumentTab from "@/components/certificate-of-participation/CertificateOfParticipationDocumentTab";
import ModuleReattemptDialog from "@/components/admin/batch/ModuleReattemptDialog";
import { Button } from "@/components/ui/button";


const formatSubmissionType = (type) =>
  type
    ? type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
    : "-";

const getDurationUnitLabel = (durationUnit, t) => {
  if (!durationUnit) return t("common.year", "Year");
  const unit = durationUnit.toLowerCase();
  if (unit.startsWith("year")) {
    const trans = t("common.durationUnits.year", "Year");
    return trans.charAt(0).toUpperCase() + trans.slice(1);
  }
  if (unit.startsWith("month")) {
    const trans = t("common.durationUnits.month", "Month");
    return trans.charAt(0).toUpperCase() + trans.slice(1);
  }
  if (unit.startsWith("week")) {
    const trans = t("common.durationUnits.week", "Week");
    return trans.charAt(0).toUpperCase() + trans.slice(1);
  }
  if (unit.startsWith("day")) {
    const trans = t("common.durationUnits.day", "Day");
    return trans.charAt(0).toUpperCase() + trans.slice(1);
  }
  return t("common.year", "Year");
};

const StudentDetails = () => {
  const { t, i18n } = useTranslation();
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const id = params.id;
  const { updateBreadcrumbs } = useBreadcrumb();

  const [activeTab, setActiveTab] = useState("progress");
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [filter, setFilter] = useState({ year: 1 });
  const [reattemptModule, setReattemptModule] = useState(null);
  // Temporarily disabled — credit note creation
  // const [creditNoteInvoiceId, setCreditNoteInvoiceId] = useState(null);
  const [selectedCreditNote, setSelectedCreditNote] = useState(null);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [paymentsRowsPerPage, setPaymentsRowsPerPage] = useState(10);
  const [transactionsPage, setTransactionsPage] = useState(1);
  const [transactionsRowsPerPage, setTransactionsRowsPerPage] = useState(10);
  const [receiptsPage, setReceiptsPage] = useState(1);
  const [receiptsRowsPerPage, setReceiptsRowsPerPage] = useState(10);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStudentEditOpen, setIsStudentEditOpen] = useState(false);
  const [selectedExceptions, setSelectedExceptions] = useState([]);

  const { data: allExceptionsData, isLoading: isExceptionsLoading } =
    useGetSpecialExceptions({
      enabled: isEditModalOpen,
    });
  const allExceptions = allExceptionsData?.data || [];
  const updateExceptionsMutation = useUpdateStudentSpecialExceptions();

  const {
    data: student,
    isLoading,
    isFetching,
    isPlaceholderData,
    error,
    refetch,
  } = useGetStudentByApplication(
    id,
    activeTab === "progress" ? { year: filter.year } : {},
  );

  const {
    data: examsResponse,
    isLoading: isExamsLoading,
    isFetching: isExamsFetching,
  } = useGetStudentExamsByApplication(
    id,
    {},
    { enabled: !!id && activeTab === "exams" },
  );

  const studentData = student?.data;
  const canEditCompanies = useCanModify("finance");
  const { data: auditLogsRes, isLoading: isLogsLoading } = useGetStudentProfileLogs(studentData?._id);
  const auditLogs = auditLogsRes?.data || [];

  //* Must run before the isLoading/error early returns below (Rules of
  //* Hooks) — safe with undefined values via optional chaining.
  const yearHistory = useMigratedYearHistory(
    student?.data?.application_id,
    student?.data?.migration_ref,
    filter.year,
    student?.data?.current_year,
    {
      hasCoachViewCompletions: (student?.data?.assigned_modules || []).some(
        (m) => m.completion_source === "coachview",
      ),
    },
  );

  const studentUserId = student?.data?._id;
  const applicationId = student?.data?.application_id || id;
  const {
    data: attendanceResponse,
    isLoading: attendanceLoading,
    error: attendanceError,
    refetch: refetchAttendance,
    isFetching: attendanceFetching,
  } = useGetStudentAttendance(
    studentUserId,
    {
      ...filter,
      application_id: applicationId,
    },
    {
      enabled: !!studentUserId && !student?.data?.is_online,
    },
  );

  const {
    data: invoicesResponse,
    isLoading: invoicesLoading,
    error: invoicesError,
    refetch: refetchInvoices,
  } = useGetStudentInvoices(
    studentUserId,
    {
      page: paymentsPage,
      limit: paymentsRowsPerPage,
      application_id: applicationId,
    },
    {
      enabled: !!studentUserId && activeTab === "payments",
    },
  );

  const {
    data: transactionsResponse,
    isLoading: transactionsLoading,
    error: transactionsError,
    refetch: refetchTransactions,
  } = useGetStudentPayments(
    studentUserId,
    {
      page: transactionsPage,
      limit: transactionsRowsPerPage,
      application_id: applicationId,
    },
    {
      enabled: !!studentUserId && activeTab === "transactions",
    },
  );

  const {
    data: receiptsResponse,
    isLoading: receiptsLoading,
    error: receiptsError,
    refetch: refetchReceipts,
  } = useGetStudentReceipts(
    studentUserId,
    {
      page: receiptsPage,
      limit: receiptsRowsPerPage,
      application_id: applicationId,
    },
    {
      enabled: !!studentUserId && activeTab === "receipts",
    },
  );

  useEffect(() => {
    if (student?.data) {
      const isStudentManagement = window.location.pathname.startsWith(
        "/admin/student-management",
      );

      if (isStudentManagement) {
        updateBreadcrumbs([
          {
            label: t("sidebar.admin.studentManagement", "Student Management"),
            path: "/admin/student-management",
            navigable: true,
          },
          {
            label: t("common.studentDetails", "Student Details"),
            path: `/admin/student-management/${id}`,
            navigable: false,
          },
        ]);
      } else {
        updateBreadcrumbs([
          {
            label: t("common.admissionAdministration"),
            path: "/admin/admission-administration",
            navigable: false,
          },
          {
            label: t("common.academics"),
            path: "/admin/admission-administration/academics",
            navigable: true,
          },
          {
            label: t("common.intakes"),
            path: `/admin/admission-administration/academics/${student?.data?.academic}`,
            navigable: true,
          },
          {
            label: t("common.intakeDetails"),
            path: `/admin/admission-administration/academics/intakes/${student?.data?.intake_id}`,
            navigable: true,
          },
          {
            label: t("common.batchDetails"),
            path: `/admin/admission-administration/academics/intakes/batch/${student?.data?.batch_id}`,
            navigable: true,
          },
          {
            label: t("common.studentDetails"),
            path: `/admin/admission-administration/academics/intakes/batch/student/${id}`,
            navigable: false,
          },
        ]);
      }
    }
    return () => {
      updateBreadcrumbs([]);
    };
  }, [student?.data, id]);

  const formatPurpose = (item) => {
    const purpose = typeof item === "string" ? item : (item?.purpose || item?.payment?.purpose);
    if (item?.is_kmo || purpose === "kmo") return "KMO-Portefeuille";
    if (!purpose) return t("common.notAvailable");
    switch (purpose) {
      case "kmo":
        return "KMO-Portefeuille";
      case "admission-fee":
        return t("finance.purposes.admissionFee");
      case "module-purchase":
        return t("finance.purposes.modulePurchase");
      case "custom-invoice":
        return t("finance.purposes.customInvoice");
      case "location-switch":
        return t("finance.purposes.locationSwitch", "Location Switch");
      case "resit-purchase":
        return t("finance.purposes.resitPurchase", "Resit Exam");
      case "thesis-purchase":
        return t("finance.purposes.thesisPurchase", "Thesis Purchase");
      default:
        return purpose
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
    }
  };

  const formatBillingMethod = (item) => {
    if (item?.billing_method === "third_party" || item?.is_third_party) {
      return t("studentManagement.billing.thirdParty", "Third Party");
    }
    if (item?.billing_method === "company") {
      return t("studentManagement.billing.company", "Company");
    }
    return t("studentManagement.billing.personal", "Personal");
  };

  const formatDocType = (docType) => {
    switch (docType) {
      case "invoice":
        return t("common.invoice");
      case "credit_note":
        return t("common.creditNote", "Credit Note");
      case "refund":
        return t("common.refund", "Refund");
      case "payment":
      default:
        return t("common.payment", "Payment");
    }
  };

  const getDocTypeBadgeClass = (docType) => {
    switch (docType) {
      case "invoice":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900/50";
      case "credit_note":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900/50";
      case "refund":
        return "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-900/50";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700";
    }
  };

  const getAmountClass = (item) => {
    if (item.doc_type === "refund") {
      return "text-red-600 dark:text-red-400 font-medium";
    }
    if (item.doc_type === "credit_note" || item.amount < 0) {
      return "text-amber-700 dark:text-amber-400 font-medium";
    }
    if (item.doc_type === "invoice") {
      return "text-blue-700 dark:text-blue-400";
    }
    return undefined;
  };

  const canViewDocument = (item) => {
    if (item.doc_type === "credit_note") return true;
    if (item.doc_type === "refund") return false;
    if (item.doc_type === "invoice") {
      return ["issued", "paid", "credited"].includes(item.status);
    }
    return item.status === "paid";
  };

  const handleDownloadDocument = async (item) => {
    try {
      const html =
        item.doc_type === "invoice" ||
          item.doc_type === "credit_note" ||
          item.doc_type === "refund" ||
          item.doc_type === "receipt"
          ? await getInvoicePrintHtml(
            item.doc_type === "refund" ? item.invoice_id : item._id,
          )
          : await getInvoiceHtml(item._id);
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "none";
      document.body.appendChild(iframe);
      iframe.contentDocument.open();
      iframe.contentDocument.write(html);
      iframe.contentDocument.close();
      iframe.contentWindow.focus();
      iframe.contentWindow.onafterprint = () => document.body.removeChild(iframe);
      setTimeout(() => iframe.contentWindow.print(), 500);
    } catch (err) {
      console.error("Failed to download document:", err);
    }
  };

  if (isLoading) {
    return (
      <LoadingState text={t("intakeManagement.details.loading")} fullHeight />
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorMessage
          message={error?.message || t("intakeManagement.details.loadFailed")}
          onRetry={refetch}
          variant="card"
        />
      </div>
    );
  }

  if (!studentData) return null;


  const totalYears = studentData?.year || 1;
  const years = Array.from({ length: totalYears }, (_, i) => i + 1);

  const modules = studentData?.assigned_modules || [];
  const exams = examsResponse?.data?.exams || [];
  const previousExamResults = examsResponse?.data?.previous_exam_results || [];
  const apps = studentData?.assigned_apps || [];
  const invoices = invoicesResponse?.data || [];
  const invoicesTotal = invoicesResponse?.total_count || 0;
  const transactions = transactionsResponse?.data || [];
  const transactionsTotal = transactionsResponse?.total_count || 0;
  const receipts = receiptsResponse?.data || [];
  const receiptsTotal = receiptsResponse?.total_count || 0;
  const attendanceModules = attendanceResponse?.data || [];

  const getAppStatus = (app) => app.review_status || app.status;

  return (
    <div className="space-y-6 mt-4 bg-sidebar rounded-xl p-5 border border-sidebar-border">
      <UserCard student={studentData} onEdit={() => setIsStudentEditOpen(true)} />
      <StudentCompaniesCard userId={studentData?._id} canEdit={canEditCompanies} />
      <StudentEnrollmentsPanel
        applications={studentData?.applications || []}
        currentApplicationId={studentData?.application_id || id}
      />

      {(() => {
        const financeSubTabs = [
          { key: "payments", label: t("studentManagement.tabs.payments", "Payments") },
          { key: "transactions", label: t("studentManagement.tabs.transactions", "Transactions") },
          { key: "receipts", label: t("studentManagement.tabs.receipts", "Receipts") },
          // { key: "price_adjustments", label: t("studentManagement.tabs.priceAdjustments", "Pricing Adjustments") },
        ];
        const documentSubTabs = [
          { key: "documents", label: t("studentManagement.tabs.officialDocuments", "Official") },
          { key: "attachments", label: t("studentManagement.tabs.notesAndAttachments", "Notes & Attachments") },
        ];
        const isFinanceActive = financeSubTabs.some((tab) => tab.key === activeTab);
        const isDocumentsActive = documentSubTabs.some((tab) => tab.key === activeTab);
        const tabBtnClass = (active) =>
          `py-2.5 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors cursor-pointer ${
            active
              ? "border-[#ff8904] text-[#ff8904]"
              : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
          }`;
        const pillClass = (active) =>
          `py-1.5 px-1 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            active
              ? "border-[#ff8904] text-[#ff8904]"
              : "border-transparent text-gray-400 dark:text-white/50 hover:text-gray-600 dark:hover:text-white hover:border-gray-200"
          }`;

        return (
          <div className="space-y-3">
            <div className="border-b border-gray-200 dark:border-white/20">
              <nav className="-mb-px flex gap-6 overflow-x-auto">
                <button onClick={() => setActiveTab("progress")} className={tabBtnClass(activeTab === "progress")}>
                  {t("studentManagement.tabs.progressShort", "Progress")}
                </button>
                <button onClick={() => setActiveTab("exams")} className={tabBtnClass(activeTab === "exams")}>
                  {t("studentManagement.tabs.exams", "Exams")}
                </button>
                {studentData.program_type === "Manual Therapie" && (
                  <button onClick={() => setActiveTab("general")} className={tabBtnClass(activeTab === "general")}>
                    {t("studentManagement.tabs.modulesShort", "Modules")}
                  </button>
                )}
                <button onClick={() => setActiveTab("thesis")} className={tabBtnClass(activeTab === "thesis")}>
                  {t("studentManagement.tabs.thesis", "Thesis")}
                </button>
                <button onClick={() => setActiveTab("payments")} className={tabBtnClass(isFinanceActive)}>
                  {t("studentManagement.tabs.finance", "Finance")}
                </button>
                <button onClick={() => setActiveTab("documents")} className={tabBtnClass(isDocumentsActive)}>
                  {t("studentManagement.tabs.documents", "Documents")}
                </button>
              </nav>
            </div>

            {isFinanceActive && (
              <div className="border-b border-gray-150 dark:border-white/10">
                <nav className="-mb-px flex space-x-6 overflow-x-auto">
                  {financeSubTabs.map((sub) => (
                    <button key={sub.key} onClick={() => setActiveTab(sub.key)} className={pillClass(activeTab === sub.key)}>
                      {sub.label}
                    </button>
                  ))}
                </nav>
              </div>
            )}

            {isDocumentsActive && (
              <div className="border-b border-gray-150 dark:border-white/10">
                <nav className="-mb-px flex space-x-6 overflow-x-auto">
                  {documentSubTabs.map((sub) => (
                    <button key={sub.key} onClick={() => setActiveTab(sub.key)} className={pillClass(activeTab === sub.key)}>
                      {sub.label}
                    </button>
                  ))}
                </nav>
              </div>
            )}
          </div>
        );
      })()}

      {activeTab === "progress" && (
        <div className="space-y-6">
          <div className="border-b border-gray-150 dark:border-white/10 pb-2">
            <nav className="flex space-x-6">
              {years.map((y) => (
                <button
                  key={y}
                  onClick={() => setFilter({ ...filter, year: y })}
                  className={`py-1.5 px-1 border-b-2 font-semibold text-xs transition-colors cursor-pointer ${filter.year === y
                    ? "border-[#ff8904] text-[#ff8904]"
                    : "border-transparent text-gray-400 dark:text-white/50 hover:text-gray-600 dark:hover:text-white hover:border-gray-200"
                    }`}
                >
                  {`${getDurationUnitLabel(studentData?.duration_unit, t)} ${y}`}
                </button>
              ))}
            </nav>
          </div>

          <div className="grid grid-cols-12 gap-6">
            {yearHistory.isLoading || (isFetching && isPlaceholderData) ? (
              <div className="col-span-12 py-10">
                <LoadingState
                  size="sm"
                  text={t("common.loading", "Loading...")}
                />
              </div>
            ) : yearHistory.hasHistory ? (
              <div className="col-span-12">
                <PreMigrationHistory
                  cvId={yearHistory.cvId}
                  yearBucket={yearHistory.yearBucket}
                  year={filter.year}
                />
              </div>
            ) : (
              <>
                <AssignedModulesSection
                  modules={modules}
                  applicationId={studentData?.application_id}
                  studentId={studentData?._id}
                  totalYears={totalYears}
                  currentYear={studentData?.current_year || filter?.year || 1}
                  selectedYear={filter.year}
                  durationUnit={studentData?.duration_unit || "years"}
                  onReattempt={setReattemptModule}
                  onDone={() => {
                    refetch();
                    refetchAttendance();
                  }}
                />

                <div className="col-span-12">
                  <h3 className="font-semibold mb-4">
                    {t("studentManagement.details.assignedApps", "Assigned APPs")}
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          {t("studentManagement.details.app", "APP")}
                        </TableHead>
                        <TableHead>
                          {t("studentManagement.details.type", "Type")}
                        </TableHead>
                        <TableHead>
                          {t("studentManagement.details.scores", "Scores")}
                        </TableHead>
                        <TableHead>
                          {t("studentManagement.table.status", "Status")}
                        </TableHead>
                        <TableHead>
                          {t(
                            "studentManagement.details.submittedDate",
                            "Submitted Date",
                          )}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {apps.length > 0 ? (
                        apps.map((app) => (
                          <TableRow key={app._id}>
                            <TableCell>{app.name}</TableCell>
                            <TableCell>
                              {formatSubmissionType(app.submission_type)}
                            </TableCell>
                            <TableCell>{app.score ?? "-"}</TableCell>
                            <TableCell>
                              <StatusBadge status={getAppStatus(app)} />
                            </TableCell>
                            <TableCell>
                              {formatTZ(app.submitted_at, "DD MMM YYYY") || "-"}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="text-center text-muted-foreground"
                          >
                            {t(
                              "studentManagement.details.noAssignedApps",
                              "No APPs assigned",
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {!studentData?.is_online && (
                  <div className="col-span-12">
                    <h3 className="font-semibold mb-4">
                      {t("studentManagement.details.attendance", "Attendance")}
                    </h3>
                    <div className="border border-sidebar-border rounded-lg overflow-hidden">
                      <StudentAttendanceTable
                        modules={attendanceModules}
                        isLoading={attendanceLoading}
                        error={attendanceError}
                        refetch={refetchAttendance}
                        isFetching={attendanceFetching}
                      />
                    </div>
                  </div>
                )}
                {yearHistory.showArchivePanel && (
                  <div className="col-span-12">
                    <PreMigrationHistory
                      cvId={yearHistory.cvId}
                      yearBucket={yearHistory.yearBucket}
                      year={filter.year}
                    />
                  </div>
                )}
              </>
            )}

            <div className="col-span-12">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {t(
                    "studentManagement.details.specialExceptions",
                    "Special Exceptions",
                  )}
                </h3>
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="text-[#ff8904] hover:text-[#e07b03] font-medium text-sm transition-colors cursor-pointer"
                >
                  {t(
                    "studentManagement.details.configureExceptions",
                    "Configure",
                  )}
                </button>
              </div>
              <div className="border border-sidebar-border rounded-lg p-5 bg-card text-card-foreground shadow-sm">
                {studentData.special_exceptions &&
                  studentData.special_exceptions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {studentData.special_exceptions.map((ex) => (
                      <span
                        key={ex._id}
                        className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 border border-orange-200 dark:border-orange-900/50"
                      >
                        {ex.name} (+{ex.extra_time_min} min)
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-2">
                    {t(
                      "studentManagement.details.noExceptions",
                      "No exceptions configured. Default exam settings apply.",
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Profile Change Audit History Section */}
            <div className="col-span-12 mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white">Profile Audit & Change History</h3>
              </div>
              <div className="border border-sidebar-border rounded-lg p-5 bg-card text-card-foreground shadow-sm">
                {isLogsLoading ? (
                  <p className="text-sm text-muted-foreground py-2">Loading audit logs...</p>
                ) : auditLogs && auditLogs.length > 0 ? (
                  <div className="space-y-4">
                    {auditLogs.map((log) => {
                      const performer = log.changed_by
                        ? `${log.changed_by.first_name || ""} ${log.changed_by.last_name || ""}`.trim() || log.changed_by.email
                        : log.changed_by_role === "admin" ? "Admin" : "Student";
                      return (
                        <div key={log._id} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-900/50 space-y-2">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">
                              Updated by <span className="capitalize">{performer}</span> ({log.changed_by_role || "user"})
                            </span>
                            <span>{moment(log.createdAt).format("DD MMM YYYY, HH:mm")}</span>
                          </div>
                          <div className="space-y-1">
                            {log.changes?.map((ch, idx) => {
                              let oldLabel = ch.old_value || "-";
                              let newLabel = ch.new_value || "-";
                              if (ch.field === "previous_education") {
                                oldLabel = resolvePreviousEducationLabel(ch.old_value, studentData?.previous_education_options || [], i18n.language) || ch.old_value || "-";
                                newLabel = resolvePreviousEducationLabel(ch.new_value, studentData?.previous_education_options || [], i18n.language) || ch.new_value || "-";
                              }
                              return (
                                <div key={idx} className="text-xs flex items-center gap-2">
                                  <span className="font-mono capitalize text-gray-700 dark:text-gray-300 w-36">
                                    {ch.field.replace(/_/g, " ")}:
                                  </span>
                                  <span className="line-through text-red-500">{oldLabel}</span>
                                  <span>➔</span>
                                  <span className="font-semibold text-green-600 dark:text-green-400">{newLabel}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-2">
                    No profile changes logged yet.
                  </p>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {activeTab === "exams" && (
        <div className="space-y-6">
          {isExamsLoading || isExamsFetching ? (
            <LoadingState
              size="sm"
              text={t("common.loading", "Loading...")}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.exam", "Exam")}</TableHead>
                  <TableHead>{t("common.type", "Type")}</TableHead>
                  <TableHead>
                    {t("studentManagement.details.moduleName", "Module")}
                  </TableHead>
                  <TableHead>
                    {t("common.year", "Year")}
                  </TableHead>
                  <TableHead>
                    {t("studentManagement.details.scores", "Scores")}
                  </TableHead>
                  <TableHead>
                    {t("studentManagement.table.status", "Result")}
                  </TableHead>
                  <TableHead>
                    {t("studentManagement.details.completion", "Completion")}
                  </TableHead>
                  <TableHead>
                    {t("studentManagement.details.paymentStatus", "Payment Status")}
                  </TableHead>
                  <TableHead>{t("common.date", "Date")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.length > 0 ? (
                  exams.map((exam) => {
                    const isPracticalClickable =
                      exam.type === "practical" && Boolean(exam.planned_practical_exam_id);
                    const isAttemptClickable =
                      exam.type !== "practical" && Boolean(exam.attempt_id);
                    const isClickable = isPracticalClickable || isAttemptClickable;

                    return (
                    <TableRow
                      key={String(exam._id)}
                      className={isClickable ? "hover:bg-muted/50 cursor-pointer" : ""}
                      onClick={() => {
                        if (isPracticalClickable) {
                          navigate({
                            to: "/admin/results/practical/$plannedId/student/$applicationId",
                            params: {
                              plannedId: exam.planned_practical_exam_id,
                              applicationId,
                            },
                          });
                        } else if (isAttemptClickable) {
                          setSelectedAttemptId(exam.attempt_id);
                        }
                      }}
                    >
                      <TableCell>{exam.exam_name}</TableCell>
                      <TableCell className="capitalize">
                        {exam.type || "-"}
                      </TableCell>
                      <TableCell>{exam.module_name || "-"}</TableCell>
                      <TableCell>{exam.year ?? "-"}</TableCell>
                      <TableCell>
                        {exam.percentage != null
                          ? `${Number(exam.percentage).toFixed(2)}/100`
                          : exam.score != null
                            ? exam.score
                            : "—"}
                      </TableCell>
                      <TableCell>
                        {exam.result ? (
                          <StatusBadge status={exam.result} />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            exam.is_completed
                              ? "completed"
                              : exam.lock_reason || "not_completed"
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {exam.is_resit || exam.payment_status ? (
                          <StatusBadge
                            status={
                              exam.payment_status === "paid"
                                ? "paid"
                                : exam.payment_status === "free" || exam.is_free
                                  ? "free"
                                  : exam.payment_status === "waiting_third_party"
                                    ? "waiting_third_party"
                                    : "unpaid"
                            }
                          />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        {exam.submitted_at
                          ? formatTZ(exam.submitted_at, "DD MMM YYYY")
                          : exam.exam_date
                            ? formatTZ(exam.exam_date, "DD MMM YYYY")
                            : "—"}
                      </TableCell>
                    </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center text-muted-foreground"
                    >
                      {t(
                        "studentManagement.details.noExams",
                        "No exams found",
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {!isExamsLoading && !isExamsFetching && (
            <PreviousExamResultsSection
              results={previousExamResults}
              student={
                studentData
                  ? {
                      first_name: studentData.first_name,
                      last_name: studentData.last_name,
                      email: studentData.email,
                      uid: studentData.uid,
                    }
                  : null
              }
            />
          )}
          <AnswerSheetModal
            open={!!selectedAttemptId}
            attemptId={selectedAttemptId}
            onClose={() => setSelectedAttemptId(null)}
          />
        </div>
      )}

      {activeTab === "payments" && (
        <div className="space-y-4">
          {invoicesLoading ? (
            <LoadingState text={t("common.loading", "Loading...")} />
          ) : invoicesError ? (
            <ErrorMessage
              message={
                invoicesError?.message ||
                t("intakeManagement.details.loadFailed")
              }
              onRetry={refetchInvoices}
              variant="card"
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.type", "Type")}</TableHead>
                    <TableHead>
                      {t("common.transactionId", "Transaction ID")}
                    </TableHead>
                    <TableHead>
                      {t("common.expenseNoteId", "Expense note ID")}
                    </TableHead>
                    <TableHead>{t("common.purpose", "Purpose")}</TableHead>
                    <TableHead>{t("common.component", "Component")}</TableHead>
                    <TableHead>{t("common.amount", "Amount")}</TableHead>
                    <TableHead>
                      {t("studentManagement.details.billingMethod", "Billing")}
                    </TableHead>
                    <TableHead>
                      {t("studentManagement.table.status", "Status")}
                    </TableHead>
                    <TableHead>{t("common.date", "Date")}</TableHead>
                    <TableHead className="text-right w-[90px]">{t("common.actions", "Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length > 0 ? (
                    invoices.map((item) => (
                      <TableRow key={`${item.doc_type}-${item._id}`}>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${getDocTypeBadgeClass(item.doc_type)}`}
                          >
                            {formatDocType(item.doc_type)}
                          </span>
                        </TableCell>
                        <TableCell>{item.transaction_id || "—"}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {item.doc_type === "credit_note" ? (
                            <div className="flex flex-col items-start">
                              <span>{item.uid || item.invoice_ref || "-"}</span>
                              {item.original_invoice_uid && (
                                <span className="text-[11px] text-muted-foreground">
                                  Orig: {item.original_invoice_uid}
                                </span>
                              )}
                            </div>
                          ) : (
                            item.invoice_ref || "-"
                          )}
                        </TableCell>
                        <TableCell>{formatPurpose(item)}</TableCell>
                        <TableCell>
                          {item.component_name || t("common.notAvailable")}
                        </TableCell>
                        <TableCell className={getAmountClass(item)}>
                          {item.currency || "EUR"}{" "}
                          {Number(item.amount || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {formatBillingMethod(item)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={item.display_status} />
                            {item.doc_type === "credit_note" && (() => {
                              const issuerName =
                                item.reason === "manual" && item.created_by
                                  ? `${item.created_by.first_name || ""} ${item.created_by.last_name || ""}`.trim() ||
                                    item.created_by.email
                                  : "";
                              return (
                                <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                                  {t("creditNote.issuedBy", "Issued by")}:{" "}
                                  {issuerName || t("common.system", "System")}
                                </span>
                              );
                            })()}
                            {item.doc_type === "invoice" &&
                              item.status === "paid" &&
                              item.has_credit_note &&
                              Number(item.credited_amount || 0) > 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200">
                                  Partially credited ({item.currency || "EUR"}{" "}
                                  {Number(item.credited_amount).toFixed(2)})
                                </span>
                              )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {moment(item.sort_date || item.createdAt).format(
                            "DD-MM-YYYY",
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {(() => {
                            const canView = canViewDocument(item);
                            const isCn = item.doc_type === "credit_note";
                            // Temporarily disabled — credit note creation
                            // const canCreateCn =
                            //   item.doc_type === "invoice" &&
                            //   item.status === "paid" &&
                            //   !item.has_credit_note;
                            if (!canView && !isCn) return null;
                            return (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    className="p-1.5 rounded-md text-sidebar-foreground/70 hover:bg-muted transition-colors cursor-pointer"
                                    aria-label={t("common.actions", "Actions")}
                                  >
                                    <MoreVertical size={16} />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {isCn && (
                                    <DropdownMenuItem
                                      onClick={() => setSelectedCreditNote(item)}
                                      className="cursor-pointer"
                                    >
                                      <Eye size={14} className="mr-2 text-sidebar-foreground/70" />
                                      {t("creditNote.viewDetails", "View details")}
                                    </DropdownMenuItem>
                                  )}
                                  {canView && (
                                    <DropdownMenuItem
                                      onClick={() => handleDownloadDocument(item)}
                                      className="cursor-pointer"
                                    >
                                      <Download size={14} className="mr-2 text-blue-600" />
                                      {isCn
                                        ? t("studentManagement.details.viewCreditNote", "View credit note")
                                        : t("studentManagement.details.viewInvoice", "View expense note")}
                                    </DropdownMenuItem>
                                  )}
                                  {/* Temporarily disabled — credit note creation
                                  {canCreateCn && (
                                    <DropdownMenuItem
                                      onClick={() => setCreditNoteInvoiceId(item._id)}
                                      className="cursor-pointer"
                                    >
                                      <FileMinus size={14} className="mr-2 text-amber-600" />
                                      {t("creditNote.createTitle", "Create Credit Note")}
                                    </DropdownMenuItem>
                                  )}
                                  */}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            );
                          })()}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className="text-center text-muted-foreground"
                      >
                        {t("studentManagement.details.noInvoices")}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={paymentsPage}
                setPage={setPaymentsPage}
                rowsPerPage={paymentsRowsPerPage}
                setRowsPerPage={setPaymentsRowsPerPage}
                totalRows={invoicesTotal}
              />
            </>
          )}
        </div>
      )}

      {activeTab === "transactions" && (
        <div className="space-y-4">
          {transactionsLoading ? (
            <LoadingState text={t("common.loading", "Loading...")} />
          ) : transactionsError ? (
            <ErrorMessage
              message={
                transactionsError?.message ||
                t("intakeManagement.details.loadFailed")
              }
              onRetry={refetchTransactions}
              variant="card"
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      {t("common.transactionId", "Transaction ID")}
                    </TableHead>
                    <TableHead>
                      {t("common.expenseNoteId", "Expense note ID")}
                    </TableHead>
                    <TableHead>{t("common.purpose", "Purpose")}</TableHead>
                    <TableHead>{t("common.component", "Component")}</TableHead>
                    <TableHead>{t("common.amount", "Amount")}</TableHead>
                    <TableHead>
                      {t("studentManagement.details.billingMethod", "Billing")}
                    </TableHead>
                    <TableHead>
                      {t("studentManagement.table.status", "Status")}
                    </TableHead>
                    <TableHead>{t("common.date", "Date")}</TableHead>
                    <TableHead>{t("common.actions", "Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.length > 0 ? (
                    transactions.map((payment) => (
                      <TableRow key={payment._id}>
                        <TableCell>{payment.transaction_id || "—"}</TableCell>
                        <TableCell>{payment.invoice_ref || "-"}</TableCell>
                        <TableCell>{formatPurpose(payment.purpose)}</TableCell>
                        <TableCell>
                          {payment.component_name || t("common.notAvailable")}
                        </TableCell>
                        <TableCell>
                          {payment.currency || "EUR"}{" "}
                          {Number(payment.amount || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {formatBillingMethod(payment)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={payment.display_status} />
                        </TableCell>
                        <TableCell>
                          {payment.paid_at
                            ? moment(payment.paid_at).format("DD-MM-YYYY")
                            : moment(payment.createdAt).format("DD-MM-YYYY")}
                        </TableCell>
                        <TableCell>
                          {payment.status === "paid" ? (
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(payment)}
                              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                              title={t("studentManagement.details.downloadInvoice")}
                            >
                              <Download size={14} />
                              {t("studentManagement.details.viewInvoice")}
                            </button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="text-center text-muted-foreground"
                      >
                        {t(
                          "studentManagement.details.noPayments",
                          "No payments found",
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={transactionsPage}
                setPage={setTransactionsPage}
                rowsPerPage={transactionsRowsPerPage}
                setRowsPerPage={setTransactionsRowsPerPage}
                totalRows={transactionsTotal}
              />
            </>
          )}
        </div>
      )}

      {activeTab === "receipts" && (
        <div className="space-y-4">
          {receiptsLoading ? (
            <LoadingState text={t("common.loading", "Loading...")} />
          ) : receiptsError ? (
            <ErrorMessage
              message={
                receiptsError?.message ||
                t("intakeManagement.details.loadFailed")
              }
              onRetry={refetchReceipts}
              variant="card"
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.receiptId", "Receipt ID")}</TableHead>
                    <TableHead>{t("common.purpose", "Purpose")}</TableHead>
                    <TableHead>{t("common.component", "Component")}</TableHead>
                    <TableHead>{t("common.amount", "Amount")}</TableHead>
                    <TableHead>
                      {t("studentManagement.details.billingMethod", "Billing")}
                    </TableHead>
                    <TableHead>
                      {t("studentManagement.table.status", "Status")}
                    </TableHead>
                    <TableHead>{t("common.date", "Date")}</TableHead>
                    <TableHead>{t("common.actions", "Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {receipts.length > 0 ? (
                    receipts.map((receipt) => (
                      <TableRow key={receipt._id}>
                        <TableCell>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50">
                            {receipt.uid || "-"}
                          </span>
                        </TableCell>
                        <TableCell>{formatPurpose(receipt.purpose)}</TableCell>
                        <TableCell>
                          {receipt.component_name || t("common.notAvailable")}
                        </TableCell>
                        <TableCell className="text-emerald-700 dark:text-emerald-400">
                          {receipt.currency || "EUR"}{" "}
                          {Number(receipt.amount || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {formatBillingMethod(receipt)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={receipt.display_status} />
                        </TableCell>
                        <TableCell>
                          {moment(receipt.sort_date || receipt.createdAt).format(
                            "DD-MM-YYYY",
                          )}
                        </TableCell>
                        <TableCell>
                          {receipt._id ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadDocument({
                                  ...receipt,
                                  doc_type: "receipt",
                                })
                              }
                              className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-800 transition-colors cursor-pointer"
                              title={t(
                                "studentManagement.details.viewReceipt",
                                "View receipt",
                              )}
                            >
                              <Download size={14} />
                              {t(
                                "studentManagement.details.viewReceipt",
                                "View receipt",
                              )}
                            </button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="text-center text-muted-foreground"
                      >
                        {t(
                          "studentManagement.details.noReceipts",
                          "No receipts found",
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={receiptsPage}
                setPage={setReceiptsPage}
                rowsPerPage={receiptsRowsPerPage}
                setRowsPerPage={setReceiptsRowsPerPage}
                totalRows={receiptsTotal}
              />
            </>
          )}
        </div>
      )}

      {activeTab === "general" &&
        studentData.program_type === "Manual Therapie" && (
          <ModuleSelectionCard applicationId={studentData.application_id} />
        )}

      {activeTab === "thesis" && (
        <StudentThesisTab
          userId={studentUserId}
          applicationId={studentData.application_id || id}
        />
      )}

      {activeTab === "documents" && (
        <div className="space-y-6">
          <IdCardDocumentTab
            type="student"
            id={studentData.application_id || id}
            userName={`${studentData.first_name || ""} ${studentData.last_name || ""}`.trim()}
          />
          <ProofOfEnrollmentDocumentTab
            applicationId={studentData.application_id || id}
          />
          <ConfirmationOfAttendanceDocumentTab
            applicationId={studentData.application_id || id}
          />
          {/* <CertificateOfParticipationDocumentTab
            applicationId={studentData.application_id || id}
          /> */}
        </div>
      )}

      {activeTab === "attachments" && (
        <>
          <StudentAttachments
            studentId={studentData._id}
            attachments={studentData.attachments || []}
          />
          <StudentCreditNoteDocumentsTab userId={studentData._id} />
        </>
      )}

      {/* Temporarily disabled — individual module pricing
      {activeTab === "price_adjustments" && (
        <StudentPriceAdjustmentsTab
          applicationId={studentData.application_id || id}
          durationUnit={getDurationUnitLabel(studentData?.duration_unit, t)}
        />
      )}
      */}

      {/* Temporarily disabled — credit note creation
      <CreateCreditNoteDialog
        open={Boolean(creditNoteInvoiceId)}
        onOpenChange={(open) => !open && setCreditNoteInvoiceId(null)}
        invoiceId={creditNoteInvoiceId}
        onSuccess={() => refetchInvoices()}
      />
      */}

      <CreditNoteDetailsDialog
        open={Boolean(selectedCreditNote)}
        onClose={() => setSelectedCreditNote(null)}
        creditNote={selectedCreditNote}
      />

      {isEditModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
          <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-md flex flex-col p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {t(
                "studentManagement.details.configureExceptionsTitle",
                "Configure Special Exceptions",
              )}
            </h3>

            <p className="text-xs text-gray-500 dark:text-white/60">
              {t(
                "studentManagement.details.configureExceptionsHint",
                "Select all special medical conditions or learning difficulties that apply to this student. The system will automatically apply the maximum extra minutes to their exams.",
              )}
            </p>

            {isExceptionsLoading ? (
              <p className="text-sm">{t("common.loading", "Loading...")}</p>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                {allExceptions.map((ex) => {
                  const isChecked = selectedExceptions.includes(ex._id);
                  return (
                    <label
                      key={ex._id}
                      className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedExceptions(
                              selectedExceptions.filter(
                                (exid) => exid !== ex._id,
                              ),
                            );
                          } else {
                            setSelectedExceptions([
                              ...selectedExceptions,
                              ex._id,
                            ]);
                          }
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {ex.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-white/60">
                          +{ex.extra_time_min} {t("common.mins", "mins")}{" "}
                          {t("common.extraTime", "extra time")}
                        </p>
                      </div>
                    </label>
                  );
                })}
                {allExceptions.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {t(
                      "studentManagement.details.noExceptions",
                      "No exceptions configured. Default exam settings apply.",
                    )}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-white bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateExceptionsMutation.mutate(
                    {
                      id: studentData._id,
                      specialExceptions: selectedExceptions,
                    },
                    {
                      onSuccess: () => {
                        setIsEditModalOpen(false);
                        refetch();
                      },
                    },
                  );
                }}
                disabled={updateExceptionsMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-[#ff8904] rounded-lg hover:bg-[#e07b03] disabled:opacity-50 cursor-pointer"
              >
                {updateExceptionsMutation.isPending
                  ? t("common.saving", "Saving...")
                  : t("common.saveChanges", "Save Changes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Profile Dialog */}
      {isStudentEditOpen && (
        <EditStudentDialog
          open={isStudentEditOpen}
          onClose={() => setIsStudentEditOpen(false)}
          studentData={studentData}
        />
      )}

      <ModuleReattemptDialog
        open={!!reattemptModule}
        onOpenChange={(open) => !open && setReattemptModule(null)}
        studentId={studentData?._id}
        applicationId={studentData?.application_id}
        componentId={reattemptModule?.componentId}
        systemId={reattemptModule?.systemId}
        moduleName={reattemptModule?.name}
        onDone={() => {
          refetch();
          refetchAttendance();
        }}
      />

      {(() => {
        if (
          isEditModalOpen &&
          selectedExceptions.length === 0 &&
          studentData.special_exceptions?.length > 0
        ) {
          setSelectedExceptions(
            studentData.special_exceptions.map((ex) => ex._id || ex),
          );
        }
      })()}
    </div>
  );
};

export default StudentDetails;

