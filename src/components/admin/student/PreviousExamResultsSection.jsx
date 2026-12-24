import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import StatusBadge from "@/components/StatusBadge";
import PreviousResultDetailDialog from "@/components/admin/results/PreviousResultDetailDialog";
import { formatTZ } from "@/utils/dateUtils";

const formatTeachers = (teachers = []) =>
  (teachers || [])
    .map((teacher) =>
      typeof teacher === "object"
        ? `${teacher.first_name || ""} ${teacher.last_name || ""}`.trim()
        : String(teacher || "").trim(),
    )
    .filter(Boolean)
    .join(", ");

const PreviousExamResultsSection = ({ results = [], student = null }) => {
  const { t } = useTranslation();
  const [selectedRow, setSelectedRow] = useState(null);

  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  const hasAttemptColumn = results.some(
    (row) => String(row.attempt || "").trim() !== "",
  );

  return (
    <div className="space-y-3 pt-4 border-t border-sidebar-border">
      <h3 className="text-base font-semibold text-dashboard-text dark:text-white">
        {t(
          "studentManagement.details.previousYearExamResults",
          "Previous Year Exam Results",
        )}
      </h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("common.exam", "Exam")}</TableHead>
            <TableHead>{t("resultsManagement.table.topic", "Topic")}</TableHead>
            {hasAttemptColumn && (
              <TableHead>{t("resultsManagement.table.attempt", "Attempt")}</TableHead>
            )}
            <TableHead>{t("resultsManagement.table.academic", "Academic Year")}</TableHead>
            <TableHead>{t("common.year", "Year")}</TableHead>
            <TableHead>{t("common.location", "Location")}</TableHead>
            <TableHead>{t("resultsManagement.table.examiners", "Examiner(s)")}</TableHead>
            <TableHead>{t("resultsManagement.table.grade", "Grade")}</TableHead>
            <TableHead>{t("studentManagement.table.status", "Result")}</TableHead>
            <TableHead>{t("common.date", "Date")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((exam) => {
            const teacherNames = formatTeachers(exam.teachers);
            return (
              <TableRow
                key={String(exam._id)}
                className="hover:bg-muted/50 cursor-pointer"
                onClick={() => setSelectedRow(exam)}
              >
                <TableCell>{exam.exam_name || "—"}</TableCell>
                <TableCell>{exam.topic || "—"}</TableCell>
                {hasAttemptColumn && <TableCell>{exam.attempt || "—"}</TableCell>}
                <TableCell>{exam.academic_year || "—"}</TableCell>
                <TableCell>{exam.year ?? "—"}</TableCell>
                <TableCell>{exam.location || "—"}</TableCell>
                <TableCell>{teacherNames || "—"}</TableCell>
                <TableCell>
                  {exam.score !== null && exam.score !== undefined
                    ? `${exam.score}`
                    : "—"}
                </TableCell>
                <TableCell>
                  {exam.result ? <StatusBadge status={exam.result} /> : "—"}
                </TableCell>
                <TableCell>
                  {exam.exam_date ? formatTZ(exam.exam_date, "DD MMM YYYY") : "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <PreviousResultDetailDialog
        row={selectedRow}
        student={student}
        onClose={() => setSelectedRow(null)}
      />
    </div>
  );
};

export default PreviousExamResultsSection;
