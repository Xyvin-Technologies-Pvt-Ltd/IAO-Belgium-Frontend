import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import StatusBadge from "@/components/StatusBadge";
import { formatInstant } from "@/utils/dateUtils";

const GraduatedResultDetailDialog = ({ row, onClose }) => {
  const { t } = useTranslation();

  const studentName =
    `${row?.user?.first_name || ""} ${row?.user?.last_name || ""}`.trim() ||
    "—";
  const studentEmail = row?.user?.email || "";
  const topics =
    Array.isArray(row?.topics) && row.topics.length > 0
      ? row.topics
      : row?.topic_raw
        ? [row.topic_raw]
        : [];

  return (
    <Dialog
      open={!!row}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        {row && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span>{studentName}</span>
                {row.year_label && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
                    {row.year_label}
                  </span>
                )}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-sidebar-border p-4 bg-muted/20">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("resultsManagement.table.student", "Student")}
                  </p>
                  <p className="font-medium">{studentName}</p>
                  {studentEmail && (
                    <p className="text-xs text-muted-foreground break-all">
                      {studentEmail}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("resultsManagement.table.status", "Status")}
                  </p>
                  {row.result ? <StatusBadge status={row.result} /> : "—"}
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("resultsManagement.table.grade", "Grade")}
                  </p>
                  <p className="font-semibold text-base">
                    {row.score !== null && row.score !== undefined
                      ? `${row.score} / 100`
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("common.examDate", "Exam Date")}
                  </p>
                  <p className="font-medium">
                    {row.exam_date
                      ? formatInstant(row.exam_date, "DD-MM-YYYY")
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("common.location", "Location")}
                  </p>
                  <p className="font-medium">{row.exam_location || "—"}</p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("resultsManagement.table.topic", "Topic(s)")}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {topics.length > 0 ? (
                      topics.map((topic) => (
                        <span
                          key={topic}
                          className="inline-flex items-center rounded-md bg-sidebar border border-sidebar-border px-2 py-0.5 text-xs font-medium"
                        >
                          {topic}
                        </span>
                      ))
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("resultsManagement.table.examiners", "Examiner(s)")}
                  </p>
                  <p className="font-medium">{row.examiner_name || "—"}</p>
                  {row.examiner_email && (
                    <p className="text-xs text-muted-foreground break-all">
                      {row.examiner_email}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "resultsManagement.graduated.internalModerator",
                      "Internal Moderator",
                    )}
                  </p>
                  <p className="font-medium">{row.internal_moderator || "—"}</p>
                </div>
              </div>

              {row.feedback_lo1 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t(
                      "resultsManagement.graduated.lo1",
                      "Feedback — Learning Outcome 1",
                    )}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar leading-relaxed">
                    {row.feedback_lo1}
                  </p>
                </div>
              )}

              {row.feedback_lo2 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t(
                      "resultsManagement.graduated.lo2",
                      "Feedback — Learning Outcome 2",
                    )}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar leading-relaxed">
                    {row.feedback_lo2}
                  </p>
                </div>
              )}

              {row.remarks?.trim() && row.remarks.trim() !== "/" && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("resultsManagement.graduated.remarks", "Remarks")}
                  </p>
                  <p className="whitespace-pre-line rounded-md border border-sidebar-border p-3 bg-sidebar leading-relaxed">
                    {row.remarks.trim()}
                  </p>
                </div>
              )}

              {row.opmerkingen && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {t(
                      "resultsManagement.detail.opmerkingen",
                      "Internal Notes (Opmerkingen)",
                    )}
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

export default GraduatedResultDetailDialog;
