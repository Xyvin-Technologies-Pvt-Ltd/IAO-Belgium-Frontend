import { useEffect, useState } from "react";
import { useParams } from "@tanstack/react-router";
import {
  PlayCircle,
  StopCircle,
  HelpCircle,
  GraduationCap,
  Timer,
  AlertCircle,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import {
  useGetTeacherExamById,
  useStartExamSession,
  useEndExamSession,
  useGetExamResults,
} from "@/store/useExamStore";
import { useUpdateOnlineExamTeacherStatus } from "@/store/usePlanningStore";
import { useUpdateResitTeacherStatus } from "@/store/useResitStore";
import { LoadingState, ErrorMessage } from "@/components/common";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import AnswerSheetModal from "@/components/teacher/exam/AnswerSheetModal";
import ExamStatusBadge from "@/components/admin/exam/ExamStatusBadge";
import StatusBadge from "@/components/StatusBadge";
import DashboardCard from "@/components/admin/dashboard/DashboardCard";
import { toast } from "sonner";
import { getMoment, getNow, formatInstant, formatTZ } from "@/utils/dateUtils";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/table/Pagination";
import { useDebounce } from "@/hooks/useDebounce";

const ExamDetail = () => {
  const { t } = useTranslation();
  const params = useParams({ strict: false });
  const exam_id = params.exam_id;
  const planning_id = params.planning_id;
  const { updateBreadcrumbs } = useBreadcrumb();

  const [examStarted, setExamStarted] = useState(false);
  const [examEnded, setExamEnded] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [canStart, setCanStart] = useState(false);

  // Pagination and Search states
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [answerSheetAttemptId, setAnswerSheetAttemptId] = useState(null);

  // Reset page when search changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const {
    data: examData,
    isLoading,
    error,
    refetch,
  } = useGetTeacherExamById(exam_id, planning_id);

  // exam_id is also available directly from params now

  const {
    data: resultsData,
    isLoading: resultsLoading,
    error: resultsError,
  } = useGetExamResults(exam_id, planning_id, {
    page,
    limit: rowsPerPage,
    search: debouncedSearch,
  });

  const startSessionMutation = useStartExamSession();
  const endSessionMutation = useEndExamSession();
  const updateStatusMutation = useUpdateOnlineExamTeacherStatus();
  const updateResitStatusMutation = useUpdateResitTeacherStatus();

  useEffect(() => {
    if (examData?.data) {
      updateBreadcrumbs([
        {
          label: t("sidebar.teacher.exams", { defaultValue: "Exams" }),
          path: "/teacher/exams",
          navigable: true,
        },
        {
          label: examData.data.name,
          path: `/teacher/exams/${exam_id}/${planning_id}`,
          navigable: false,
        },
      ]);

      if (examData.data.exam_session_status === "started") {
        setExamStarted(true);
        setExamEnded(false);
        if (examData.data.exam_session_id) {
          setActiveSessionId(examData.data.exam_session_id);
        }
      } else if (examData.data.exam_session_status === "ended") {
        setExamStarted(false);
        setExamEnded(true);
        setActiveSessionId(null);
      }
    }
    return () => updateBreadcrumbs([]);
  }, [
    examData?.data?.name,
    examData?.data?.exam_session_status,
    examData?.data?.exam_session_id,
    planning_id,
    t,
  ]);

  useEffect(() => {
    if (!examData?.data?.first_session) return;

    const checkSessionDate = () => {
      const today = getNow().format("YYYY-MM-DD");
      const { first_session, last_session } = examData.data;
      const firstDate = getMoment(first_session.session_date).format("YYYY-MM-DD");
      const lastDate = getMoment(
        (last_session || first_session).session_date,
      ).format("YYYY-MM-DD");
      setCanStart(
        today >= firstDate &&
          today <= lastDate &&
          examData.data.exam_session_status !== "started",
      );
    };

    checkSessionDate();
    const interval = setInterval(checkSessionDate, 60000);

    return () => clearInterval(interval);
  }, [examData]);

  const handleStartExam = () => {
    if (!examData?.data?.first_session?.planning_id) {
      toast.error(t("exam.messages.missingPlanningSession", "Missing planning session data to start the exam."));
      return;
    }
    const payload = {
      planning: examData.data.first_session.planning_id,
      exam: exam_id,
    };

    startSessionMutation.mutate(payload);
  };

  const handleEndExam = () => {
    if (!activeSessionId) {
      toast.error(t("exam.messages.noActiveSession", "No active session to end."));
      return;
    }
    endSessionMutation.mutate(activeSessionId);
  };

  if (isLoading) {
    return <LoadingState text={t("exam.loading")} fullHeight />;
  }

  if (error || !examData?.data) {
    return (
      <div className="p-6">
        <ErrorMessage
          message={error?.message || t("exam.messages.loadFailed")}
          onRetry={refetch}
          variant="card"
        />
      </div>
    );
  }

  const exam = examData.data;

  const isNonSessionExam = exam.type === "assignment" || exam.type === "practical" || Boolean(exam.is_non_session);
  const teacherStatus = exam.teacher_status || "pending";
  const isAccepted = teacherStatus === "accepted";
  const canRespondToAssignment = teacherStatus === "pending";

  const handleStatusUpdate = async (status) => {
    try {
      if (exam.is_resit) {
        await updateResitStatusMutation.mutateAsync({
          id: exam.planned_exam_id,
          data: { status },
        });
      } else {
        await updateStatusMutation.mutateAsync({
          id: exam.planned_exam_id,
          data: { status },
        });
      }
      refetch();
    } catch (err) {
      console.error("Failed to update status:", err);
      toast.error(err?.message || "Failed to update assignment status");
    }
  };

  return (
    <div className="space-y-6 mt-4">
      {canRespondToAssignment && (
        <div className="p-4 border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 rounded-xl flex flex-wrap items-center justify-between gap-4 text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
            <div className="text-sm">
              <p className="font-semibold">{t("planningManagement.teacher.assignment", "Teacher Assignment")}</p>
              <p className="text-xs opacity-90">
                {t("planningManagement.teacher.acceptOrRejectPrompt", "Please accept or reject your assignment for this exam.")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              className="bg-[#49BA6C] hover:bg-[#3ea15d] text-white border-none"
              onClick={() => handleStatusUpdate("accepted")}
              disabled={updateStatusMutation.isPending || updateResitStatusMutation.isPending}
            >
              <Check className="h-4 w-4 mr-1" />
              {t("planningManagement.teacher.accept", "Accept Assignment")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-[#E7000B] border-red-200 hover:bg-red-50 dark:hover:bg-red-950"
              onClick={() => handleStatusUpdate("rejected")}
              disabled={updateStatusMutation.isPending || updateResitStatusMutation.isPending}
            >
              <X className="h-4 w-4 mr-1" />
              {t("planningManagement.teacher.reject", "Reject")}
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-semibold text-dashboard-text dark:text-white">
                {exam.name}
              </h2>
              {exam.is_resit && (
                <Badge variant="outline">{t("exam.resit", "Resit")}</Badge>
              )}
              <ExamStatusBadge status={exam.status} />
            </div>
            <div className="mt-2 flex flex-col gap-1.5">
              <div>
                <span className="inline-block px-3 py-1 bg-muted rounded-full text-xs font-medium text-muted-foreground">
                  {exam.uid}
                </span>
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
                {exam.batch_name && (
                  <span>
                    <span className="font-semibold">
                      {t("exam.table.batch", { defaultValue: "Batch" })}:
                    </span>{" "}
                    {exam.batch_name}
                  </span>
                )}
                {exam.location && (
                  <span>
                    <span className="font-semibold">
                      {t("exam.table.location", { defaultValue: "Location" })}:
                    </span>{" "}
                    {exam.location}
                  </span>
                )}
                {exam.first_session && (
                  <span className="flex items-center gap-1.5">
                    <span className="font-semibold">
                      {exam.is_resit
                        ? t("exam.scheduledDate", "Scheduled date")
                        : t("exam.scheduledTime", "Scheduled Start")}
                      :
                    </span>
                    <span>
                      {exam.is_resit
                        ? formatTZ(exam.first_session.session_date, "DD-MM-YYYY")
                        : formatTZ(
                            exam.first_session.start_time || exam.first_session.session_date,
                            "DD-MM-YYYY, HH:mm",
                          )}
                    </span>
                    {!exam.is_resit && exam.first_session.end_time && (
                      <>
                        <span>–</span>
                        <span>{formatTZ(exam.first_session.end_time, "HH:mm")}</span>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {exam.type === "practical" && (
            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
              {t("exam.type.practical", { defaultValue: "Practical/Clinical" })}
            </Badge>
          )}
          {!isNonSessionExam && !examStarted && !examEnded && (
            <Button
              onClick={handleStartExam}
              disabled={!canStart || !isAccepted || startSessionMutation.isPending}
            >
              <PlayCircle className="h-4 w-4" />
              {startSessionMutation.isPending
                ? t("exam.starting", "Starting...")
                : t("exam.startExam", { defaultValue: "Start Exam" })}
            </Button>
          )}
          {!isNonSessionExam && examStarted && !examEnded && (
            <Button
              onClick={handleEndExam}
              disabled={endSessionMutation.isPending}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <StopCircle className="h-4 w-4" />
              {endSessionMutation.isPending
                ? t("exam.ending", "Ending...")
                : t("exam.endExam", { defaultValue: "End Exam" })}
            </Button>
          )}
          {!isNonSessionExam && examEnded && (
            <div className="text-sm font-medium text-green-600 dark:text-green-500 px-4 py-2 bg-green-50 dark:bg-green-900/20 rounded-md">
              {t("exam.examCompleted", { defaultValue: "Exam Completed" })}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard
          title={t("exam.detail.totalQuestions", {
            defaultValue: "Total Questions",
          })}
          value={exam.total_questions?.toString()}
          icon={HelpCircle}
        />
        <DashboardCard
          title={t("exam.detail.totalMarks", { defaultValue: "Total Marks" })}
          value={exam.total_marks?.toString()}
          icon={GraduationCap}
        />
        <DashboardCard
          title={exam.passing_type === "percentage" ? t("exam.detail.passingPercentage", { defaultValue: "Passing Percentage" }) : t("exam.detail.passingMarks", { defaultValue: "Pass Mark" })}
          value={`${exam.passing_type === "percentage" ? (exam.passing_percentage ?? exam.passing_marks ?? 0) : (exam.passing_marks ?? exam.passing_percentage ?? 0)} ${exam.passing_type === "percentage" ? "%" : ""}`}
        />
        <DashboardCard
          title={t("exam.detail.duration", { defaultValue: "Duration" })}
          value={`${exam.duration || 0} ${t("exam.mins", "mins")}`}
          icon={Timer}
        />
      </div>

      {exam.description && (
        <div className="p-5 border rounded-lg bg-card text-card-foreground shadow-sm">
          <p className="text-sm font-bold mb-2">{t("exam.detail.description", "Description:")}</p>
          <p className="text-sm text-card-foreground/80">{exam.description}</p>
        </div>
      )}

      {exam.instructions && (
        <div className="p-5 border rounded-lg bg-card text-card-foreground shadow-sm">
          <p className="text-sm font-bold mb-2">{t("exam.detail.instructions", "Instructions:")}</p>
          <div className="text-sm text-card-foreground/80 whitespace-pre-wrap">
            {exam.instructions}
          </div>
        </div>
      )}

      {exam.question_sources && exam.question_sources.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-dashboard-text dark:text-white mb-4">
            {t("exam.detail.questionSources", "Question Sources")}
          </h3>
          <div className="border rounded-lg overflow-hidden bg-white dark:bg-card text-card-foreground shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f4f4f5] dark:bg-muted text-muted-foreground text-xs font-semibold">
                <tr>
                  <th className="px-6 py-4 border-b">{t("exam.detail.questionSource", "Source")}</th>
                  <th className="px-6 py-4 border-b">{t("exam.detail.numberOfQuestions", "Number of Questions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {exam.question_sources.map((source, index) => (
                  <tr key={index} className="transition-colors">
                    <td className="px-6 py-4">
                      {source.question_bank?.name ||
                        source.question_bank ||
                        "Osteopathic principles"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {t("exam.detail.questionsCount", { count: source.count, defaultValue: "{{count}} questions" })}{" "}
                      {source.question_bank?.total_questions
                        ? t("exam.detail.questionsAvailable", { total: source.question_bank.total_questions, defaultValue: "({{total}} questions available)" })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(isNonSessionExam ||
        exam.exam_session_status === "ended" ||
        resultsData?.data?.length > 0) && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-dashboard-text dark:text-white">
              {t("exam.detail.studentResults", "Student Results")}
            </h3>
            <Input
              placeholder={t("exam.searchStudents", { defaultValue: "Search students..." })}
              className="max-w-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-6">{t("exam.detail.student", "Student")}</TableHead>
                <TableHead className="text-center">{t("exam.detail.score", "Score")}</TableHead>
                <TableHead className="text-center">{t("exam.detail.percentage", "Percentage")}</TableHead>
                <TableHead className="text-center">{t("exam.detail.result", "Result")}</TableHead>
                <TableHead className="text-center">
                  {t("exam.detail.warnings", { defaultValue: "Warnings" })}
                </TableHead>
                <TableHead className="text-center px-6">{t("exam.detail.submittedAt", "Submitted At")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resultsLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {t("exam.loadingResults", "Loading results...")}
                  </TableCell>
                </TableRow>
              ) : resultsData?.data?.length > 0 ? (
                resultsData.data.map((result) => (
                  <TableRow
                    key={result._id}
                    className="transition-colors hover:bg-muted/50 cursor-pointer"
                    onClick={() => setAnswerSheetAttemptId(result._id)}
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium capitalize">
                          {result.student?.last_name}{" "}
                          {result.student?.first_name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {result.student?.uid}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                      {result.score}
                    </TableCell>
                    <TableCell className="text-center">
                      {result.percentage !== null && result.percentage !== undefined ? `${result.percentage.toFixed(2)}%` : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={result.result} />
                    </TableCell>
                    <TableCell className="text-center">
                      {(result.integrity_violation_count || 0) > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-full bg-orange-100 text-orange-700 text-sm font-semibold">
                          {result.integrity_violation_count}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground px-6 py-4">
                      {result.submitted_at ? formatInstant(result.submitted_at) : "—"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {t("exam.noResultsFound", "No results found for this exam session.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {resultsData?.total_count > 0 && (
            <Pagination
              page={page}
              setPage={setPage}
              rowsPerPage={rowsPerPage}
              setRowsPerPage={setRowsPerPage}
              totalRows={resultsData?.total_count || 0}
            />
          )}
        </div>
      )}

      <AnswerSheetModal
        open={!!answerSheetAttemptId}
        attemptId={answerSheetAttemptId}
        onClose={() => setAnswerSheetAttemptId(null)}
      />
    </div>
  );
};

export default ExamDetail;
