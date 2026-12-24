import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import StatusBadge from "@/components/StatusBadge";
import { formatInstant } from "@/utils/dateUtils";

const formatTeachers = (teachers = []) =>
  (teachers || [])
    .map((teacher) =>
      typeof teacher === "object"
        ? `${teacher.first_name || ""} ${teacher.last_name || ""}`.trim()
        : String(teacher || "").trim(),
    )
    .filter(Boolean)
    .join(", ");

const PreviousResultDetailDialog = ({ row, student = null, onClose }) => {
  const { t } = useTranslation();

  const resolvedStudent = row?.student || student;
  const studentName = `${resolvedStudent?.first_name || ""} ${resolvedStudent?.last_name || ""}`.trim();
  const teacherNames = formatTeachers(row?.teachers);
  const location = row?.exam_location || row?.location || "";
  const topic = row?.topic || row?.module_name || "";

  return (
    <Dialog open={!!row} onOpenChange={(open) => !open && onClose?.()}>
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
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PreviousResultDetailDialog;
