import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorMessage from "@/components/common/ErrorMessage";
import StatusBadge from "@/components/StatusBadge";
import {
  useGetStudentPracticalDetailAdmin,
  useSetStudentPracticalScoreAdmin,
} from "@/store/useExamStore";
import { formatInstant } from "@/utils/dateUtils";

const isValidScore = (score) => {
  if (score === "" || score === null || score === undefined) return false;
  const n = Number(score);
  return Number.isFinite(n) && n >= 0;
};

const formatPassingRule = (exam, t) => {
  if (!exam) return null;
  const type = exam.passing_type || "percentage";
  if (type === "marks") {
    return t(
      "exam.results.passingRuleMarks",
      "Passing type: marks · Threshold: {{value}}",
      { value: exam.passing_marks ?? "—" },
    );
  }
  return t(
    "exam.results.passingRulePercentage",
    "Passing type: percentage · Threshold: {{value}}%",
    { value: exam.passing_percentage ?? 50 },
  );
};

const formatTeachers = (teachers = []) =>
  (teachers || [])
    .map((teacher) =>
      typeof teacher === "object"
        ? `${teacher.first_name || ""} ${teacher.last_name || ""}`.trim()
        : String(teacher || "").trim(),
    )
    .filter(Boolean)
    .join(", ");

const PreviousResultDetailDialog = ({
  row,
  student = null,
  canModify = false,
  onClose,
}) => {
  const { t } = useTranslation();

  const resolvedStudent = row?.student || student;
  const studentName = `${resolvedStudent?.first_name || ""} ${resolvedStudent?.last_name || ""}`.trim();
  const teacherNames = formatTeachers(row?.teachers);
  const location = row?.exam_location || row?.location || "";
  const topic = row?.topic || row?.module_name || "";

  const resitPlannedId = row?.resit_assigned ? row?.resit_planning?._id : null;
  const applicationId = row?.resit_assigned ? resolvedStudent?._id : null;
  const hasResitPlanning = Boolean(row && resitPlannedId && applicationId);

  const {
    data: resitDetailData,
    isLoading: resitLoading,
    error: resitError,
    refetch: refetchResit,
  } = useGetStudentPracticalDetailAdmin(resitPlannedId, applicationId, {
    enabled: hasResitPlanning,
  });

  const saveMutation = useSetStudentPracticalScoreAdmin();
  const [draft, setDraft] = useState(null);

  const resitDetail = resitDetailData?.data;
  const draftKey = hasResitPlanning ? `${resitPlannedId}_${applicationId}` : null;
  const activeDraft = draft?.key === draftKey ? draft : null;

  const resitScore = activeDraft
    ? activeDraft.score
    : (resitDetail?.admin_result?.score ?? "");
  const resitFeedback = activeDraft
    ? activeDraft.feedback
    : (resitDetail?.admin_result?.feedback || "");
  const resitResult = activeDraft
    ? activeDraft.result
    : (resitDetail?.admin_result?.result || "");

  const updateDraft = (patch) => {
    setDraft({
      key: draftKey,
      score: resitScore,
      feedback: resitFeedback,
      result: resitResult,
      ...patch,
    });
  };

  const resitScoreValid = isValidScore(resitScore);
  const resitScoreError =
    resitScore !== "" && !resitScoreValid
      ? t(
          "exam.results.scoreNonNegativeError",
          "Final grade must be a number greater than or equal to 0",
        )
      : null;
  const canSaveResit =
    resitScoreValid &&
    ["pass", "fail"].includes(resitResult) &&
    !saveMutation.isPending;

  const handleSaveResit = () => {
    if (!canSaveResit || !resitPlannedId || !applicationId) return;
    saveMutation.mutate(
      {
        plannedId: resitPlannedId,
        applicationId,
        score: Number(resitScore),
        feedback: resitFeedback,
        result: resitResult,
      },
      {
        onSuccess: () => {
          setDraft(null);
          onClose?.();
        },
      },
    );
  };

  const resitExam = resitDetail?.exam || row?.resit_exam;
  const resitInstructions = resitExam?.feedback_instructions || "";
  const hasResitInstructions =
    resitInstructions &&
    resitInstructions !== "<p></p>" &&
    resitInstructions.replace(/<[^>]*>/g, "").trim() !== "";
  const resitPassingRule = formatPassingRule(resitDetail?.exam, t);

  return (
    <Dialog
      open={!!row}
      onOpenChange={(open) => {
        if (!open) {
          setDraft(null);
          onClose?.();
        }
      }}
    >
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        {row && (
          <>
            <DialogHeader>
              <DialogTitle>
                {row.exam_name ||
                  topic ||
                  t("resultsManagement.tabs.previous", "Previous Exam Results")}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-sidebar-border p-4 bg-muted/20">
                {resolvedStudent && (studentName || resolvedStudent.email || resolvedStudent.uid) && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.student")}
                    </p>
                    <p className="font-medium">{studentName || "—"}</p>
                    {resolvedStudent.email && (
                      <p className="text-xs text-muted-foreground">
                        {resolvedStudent.email}
                      </p>
                    )}
                    {resolvedStudent.uid && (
                      <p className="text-xs text-muted-foreground">
                        {resolvedStudent.uid}
                      </p>
                    )}
                  </div>
                )}

                {row.result && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.status")}
                    </p>
                    <StatusBadge status={row.result} />
                  </div>
                )}

                {row.score !== null && row.score !== undefined && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.grade", "Grade")}
                    </p>
                    <p className="font-semibold">{row.score}</p>
                  </div>
                )}

                {topic && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.topic", "Topic")}
                    </p>
                    <p className="font-medium">{topic}</p>
                  </div>
                )}

                {row.attempt?.trim() && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.attempt", "Attempt")}
                    </p>
                    <p className="font-medium">{row.attempt}</p>
                  </div>
                )}

                {row.academic_year && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.academic")}
                    </p>
                    <p className="font-medium">{row.academic_year}</p>
                  </div>
                )}

                {row.year != null && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("common.year", "Year")}
                    </p>
                    <p className="font-medium">
                      {t("common.yearNumber", "Year {{year}}", { year: row.year })}
                    </p>
                  </div>
                )}

                {location && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("common.location", "Location")}
                    </p>
                    <p className="font-medium">{location}</p>
                  </div>
                )}

                {row.exam_date && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("common.examDate", "Exam Date")}
                    </p>
                    <p className="font-medium">
                      {formatInstant(row.exam_date, "DD-MM-YYYY")}
                    </p>
                  </div>
                )}

                {teacherNames && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">
                      {t("resultsManagement.table.examiners", "Examiner(s)")}
                    </p>
                    <p className="font-medium">{teacherNames}</p>
                  </div>
                )}
              </div>

              {row.strengths && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("resultsManagement.detail.strengths", "Strengths")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar">
                    {row.strengths}
                  </p>
                </div>
              )}

              {row.areas_for_improvement && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("resultsManagement.detail.areasForImprovement", "Areas for Improvement")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar">
                    {row.areas_for_improvement}
                  </p>
                </div>
              )}

              {row.feedup && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("resultsManagement.detail.feedup", "Feedup")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar">
                    {row.feedup}
                  </p>
                </div>
              )}

              {row.feedback && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("exam.results.feedback", "Feedback")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar">
                    {row.feedback}
                  </p>
                </div>
              )}

              {row.opmerkingen && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {t("resultsManagement.detail.opmerkingen", "Internal Notes (Opmerkingen)")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/30 p-3">
                    {row.opmerkingen}
                  </p>
                </div>
              )}

              {row.resit_assigned && (
                <div className="space-y-4 pt-4 border-t border-sidebar-border">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("exam.results.resitOfficialResult", "Resit official result")}
                      {resitExam?.name ? ` · ${resitExam.name}` : ""}
                    </h3>
                    {(resitDetail?.admin_result?.result || row.resit_result) && (
                      <StatusBadge
                        status={resitDetail?.admin_result?.result || row.resit_result}
                      />
                    )}
                  </div>

                  {(row.resit_planning?.exam_date || row.resit_planning?.location) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-sidebar-border p-4 bg-muted/20">
                      {row.resit_planning?.exam_date && (
                        <div>
                          <p className="text-xs text-muted-foreground">
                            {t("common.examDate", "Exam Date")}
                          </p>
                          <p className="font-medium">
                            {formatInstant(row.resit_planning.exam_date, "DD-MM-YYYY")}
                          </p>
                        </div>
                      )}
                      {row.resit_planning?.location && (
                        <div>
                          <p className="text-xs text-muted-foreground">
                            {t("common.location", "Location")}
                          </p>
                          <p className="font-medium">{row.resit_planning.location}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {hasResitPlanning && resitLoading ? (
                    <div className="flex justify-center py-4">
                      <LoadingSpinner />
                    </div>
                  ) : hasResitPlanning && resitError ? (
                    <ErrorMessage
                      message={resitError?.message || t("exam.messages.loadFailed")}
                      onRetry={refetchResit}
                      variant="inline"
                    />
                  ) : (
                    <div className="space-y-4">
                      {resitPassingRule && (
                        <div className="p-3 bg-muted/20 rounded-lg border border-sidebar-border">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                            {t("exam.results.passingRule", "Passing rule")}
                          </p>
                          <p className="font-medium text-dashboard-text dark:text-white">
                            {resitPassingRule}
                          </p>
                        </div>
                      )}

                      {hasResitInstructions && (
                        <div className="p-3 bg-muted/10 rounded-lg border border-sidebar-border space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            {t("exam.feedback.instructionsTitle", "Feedback instructions")}
                          </p>
                          <div
                            className="prose prose-sm dark:prose-invert max-w-none text-sm [&_a]:text-[#ff8904] [&_a]:underline"
                            dangerouslySetInnerHTML={{ __html: resitInstructions }}
                            onClick={(e) => {
                              const anchor = e.target.closest("a");
                              if (anchor?.href) {
                                e.preventDefault();
                                window.open(anchor.href, "_blank", "noopener,noreferrer");
                              }
                            }}
                          />
                        </div>
                      )}

                      {canModify && hasResitPlanning ? (
                        <div className="space-y-4 rounded-lg border border-sidebar-border p-4 bg-sidebar">
                          <div className="space-y-2">
                            <Label htmlFor="legacy-resit-score" className="text-sm font-medium">
                              {t("exam.results.finalGrade", "Final grade")}
                            </Label>
                            <Input
                              id="legacy-resit-score"
                              type="number"
                              min={0}
                              disabled={saveMutation.isPending}
                              value={resitScore}
                              onChange={(e) =>
                                updateDraft({
                                  score: e.target.value === "" ? "" : Number(e.target.value),
                                })
                              }
                              placeholder={t("exam.results.enterFinalGrade", "Enter final grade")}
                              className="w-full bg-sidebar border-sidebar-border"
                              aria-invalid={!!resitScoreError}
                            />
                            {resitScoreError && (
                              <p className="text-xs text-red-600 dark:text-red-400">
                                {resitScoreError}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="legacy-resit-feedback" className="text-sm font-medium">
                              {t("exam.results.feedback", "Feedback")}
                            </Label>
                            <Textarea
                              id="legacy-resit-feedback"
                              rows={4}
                              disabled={saveMutation.isPending}
                              value={resitFeedback}
                              onChange={(e) => updateDraft({ feedback: e.target.value })}
                              placeholder={t(
                                "exam.results.enterFeedback",
                                "Enter feedback from Jotform",
                              )}
                              className="w-full bg-sidebar border-sidebar-border"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="legacy-resit-result" className="text-sm font-medium">
                              {t("exam.results.passFail", "Pass / Fail")}
                            </Label>
                            <Select
                              value={resitResult || undefined}
                              onValueChange={(value) => updateDraft({ result: value })}
                              disabled={saveMutation.isPending}
                            >
                              <SelectTrigger
                                id="legacy-resit-result"
                                className="w-full bg-sidebar border-sidebar-border"
                              >
                                <SelectValue
                                  placeholder={t("exam.results.selectResult", "Select result")}
                                />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pass">
                                  {t("common.pass", "Pass")}
                                </SelectItem>
                                <SelectItem value="fail">
                                  {t("common.fail", "Fail")}
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Button
                            disabled={!canSaveResit}
                            onClick={handleSaveResit}
                            className="w-full flex items-center justify-center gap-2"
                          >
                            <Save className="h-4 w-4" />
                            {t("common.save", "Save")}
                          </Button>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-sidebar-border p-4 bg-muted/20 space-y-2">
                          {resitDetail?.admin_result || row.resit_result ? (
                            <>
                              <p className="font-semibold">
                                {t("resultsManagement.table.grade", "Grade")}:{" "}
                                {resitDetail?.admin_result?.score ?? row.resit_score ?? "—"}
                              </p>
                              {resitDetail?.admin_result?.feedback && (
                                <p className="whitespace-pre-line text-muted-foreground">
                                  {resitDetail.admin_result.feedback}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">
                              {t("exam.results.pendingAdmin", "Pending entry")}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PreviousResultDetailDialog;
