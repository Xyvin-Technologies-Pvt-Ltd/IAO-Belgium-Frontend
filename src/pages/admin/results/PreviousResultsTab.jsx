import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { downloadCsv } from "@/utils/exportCsv";
import ExportMenu from "@/components/common/ExportMenu";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import { Pagination } from "@/components/ui/table/Pagination";
import PreviousResultDetailDialog from "@/components/admin/results/PreviousResultDetailDialog";
import AssignResitDialog from "./AssignResitDialog";
import { useDebounce } from "@/hooks/useDebounce";
import { useCanModify } from "@/hooks/useCanModify";
import {
  useGetAdminLegacyPracticalResults,
  exportAdminLegacyPracticalResults,
} from "@/store/useExamStore";
import StatusBadge from "@/components/StatusBadge";
import ErrorMessage from "@/components/common/ErrorMessage";
import { toast } from "sonner";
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

const ELIGIBLE_LEGACY_RESULTS = new Set([
  "fail",
  "compensable_fail",
  "admin_followup_required",
]);

const PreviousResultsTab = () => {
  const { t } = useTranslation();
  const canModify = useCanModify("operations");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [academicYear, setAcademicYear] = useState("all");
  const [year, setYear] = useState("all");
  const [attempt, setAttempt] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [selectedRow, setSelectedRow] = useState(null);
  const [selected, setSelected] = useState({});
  const [assignOpen, setAssignOpen] = useState(false);

  useEffect(() => {
    setPage(1);
    setSelected({});
  }, [debouncedSearch, academicYear, year, attempt, resultFilter]);

  useEffect(() => {
    setSelected({});
  }, [page]);

  const queryParams = {
    page,
    limit: rowsPerPage,
    search: debouncedSearch || undefined,
    academic_year: academicYear !== "all" ? academicYear : undefined,
    year: year !== "all" ? year : undefined,
    attempt: attempt !== "all" ? attempt : undefined,
    result: resultFilter !== "all" ? resultFilter : undefined,
  };

  const {
    data: resultsData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAdminLegacyPracticalResults(queryParams);

  const results = resultsData?.data || [];
  const totalRows = resultsData?.total_count || 0;
  const filterOptions = resultsData?.filter_options || {};
  const academicYears = filterOptions.academic_years || [];
  const years = filterOptions.years || [];
  const attempts = filterOptions.attempts || [];

  const hasAttemptColumn = results.some((row) => String(row.attempt || "").trim() !== "");
  const colSpan = hasAttemptColumn ? 13 : 12;

  const selectedList = Object.values(selected);
  const selectedExamNames = [
    ...new Set(selectedList.map((s) => s.examName)),
  ];
  const canAssign =
    selectedList.length > 0 &&
    selectedExamNames.length === 1 &&
    Boolean(selectedExamNames[0]);

  const toggleRow = (row) => {
    const key = row._id;
    setSelected((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key];
      else {
        next[key] = {
          legacyResultId: row._id,
          examName: String(row.exam_name || "").trim(),
        };
      }
      return next;
    });
  };

  const handleOpenAssign = () => {
    if (!canAssign) {
      toast.error(
        t(
          "resultsManagement.resit.sameExam",
          "Select students from the same exam to assign a resit.",
        ),
      );
      return;
    }
    setAssignOpen(true);
  };

  const handleExport = async (format) => {
    const toastId = toast.loading(t("common.preparingExport", "Preparing export..."));
    try {
      const response = await exportAdminLegacyPracticalResults({
        search: debouncedSearch || undefined,
        academic_year: academicYear !== "all" ? academicYear : undefined,
        year: year !== "all" ? year : undefined,
        attempt: attempt !== "all" ? attempt : undefined,
        result: resultFilter !== "all" ? resultFilter : undefined,
      });
      const exportResults = response?.data || [];

      if (exportResults.length === 0) {
        toast.error(
          t("resultsManagement.messages.noExportData", "No results to export matching applied filters."),
          { id: toastId },
        );
        return;
      }

      const headers = [
        "Student Name",
        "Student UID",
        "Email",
        "Exam Name",
        "Topic",
        "Attempt",
        "Academic Year",
        "Year",
        "Location",
        "Examiners",
        "Grade",
        "Result Status",
        "Exam Date",
        "Resit Assigned",
        "Resit Score",
        "Resit Status",
        "Strengths",
        "Areas for Improvement",
        "Feedup",
        "Feedback",
        "Opmerkingen",
      ];

      const esc = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

      const csvRows = [
        headers.join(","),
        ...exportResults.map((row) => {
          const studentName = `${row.student?.first_name || ""} ${row.student?.last_name || ""}`.trim();
          const resultLabel =
            row.result === "compensable_fail"
              ? "Compensable Fail"
              : row.result === "admin_followup_required"
                ? "Further administrative follow-up required"
                : row.result === "pass"
                  ? "Pass"
                  : row.result === "fail"
                    ? "Fail"
                    : "";
          return [
            esc(studentName),
            esc(row.student?.uid),
            esc(row.student?.email),
            esc(row.exam_name),
            esc(row.topic || row.module_name),
            esc(row.attempt),
            esc(row.academic_year),
            esc(row.year),
            esc(row.exam_location),
            esc(formatTeachers(row.teachers)),
            esc(row.score ?? ""),
            esc(resultLabel),
            esc(row.exam_date ? formatInstant(row.exam_date, "YYYY-MM-DD") : ""),
            esc(row.resit_assigned ? "Yes" : "No"),
            esc(
              row.resit_score !== undefined && row.resit_score !== null
                ? row.resit_score
                : "N/A",
            ),
            esc(row.resit_result || "N/A"),
            esc(row.strengths),
            esc(row.areas_for_improvement),
            esc(row.feedup),
            esc(row.feedback),
            esc(row.opmerkingen),
          ].join(",");
        }),
      ];

      await downloadCsv(csvRows.join("\n"), "previous_practical_exam_results", format);
      toast.success(t("resultsManagement.messages.exportSuccess", "Results exported successfully!"), {
        id: toastId,
      });
    } catch (err) {
      console.error("Export error:", err);
      toast.error(t("resultsManagement.messages.exportFailed", "Failed to export exam results."), {
        id: toastId,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <Input
            placeholder={t("resultsManagement.searchPlaceholder", "Search student...")}
            className="bg-sidebar border-sidebar-border max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Select value={academicYear} onValueChange={setAcademicYear}>
            <SelectTrigger className="w-[170px] bg-sidebar border-sidebar-border">
              <SelectValue placeholder={t("resultsManagement.filter.academicPlaceholder", "All Academic Years")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("resultsManagement.filter.academicPlaceholder", "All Academic Years")}
              </SelectItem>
              {academicYears.map((ay) => (
                <SelectItem key={ay} value={ay}>
                  {ay}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[130px] bg-sidebar border-sidebar-border">
              <SelectValue placeholder={t("common.allYears", "All Years")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.allYears", "All Years")}</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {t("common.yearNumber", "Year {{year}}", { year: y })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {attempts.length > 0 && (
            <Select value={attempt} onValueChange={setAttempt}>
              <SelectTrigger className="w-[160px] bg-sidebar border-sidebar-border">
                <SelectValue placeholder={t("resultsManagement.filter.allAttempts", "All Attempts")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("resultsManagement.filter.allAttempts", "All Attempts")}
                </SelectItem>
                {attempts.map((att) => (
                  <SelectItem key={att} value={att}>
                    {att}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={resultFilter} onValueChange={setResultFilter}>
            <SelectTrigger className="w-[170px] bg-sidebar border-sidebar-border">
              <SelectValue placeholder={t("resultsManagement.filter.allStatuses", "All Statuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("resultsManagement.filter.allStatuses", "All Statuses")}
              </SelectItem>
              <SelectItem value="pass">{t("common.pass", "Pass")}</SelectItem>
              <SelectItem value="compensable_fail">
                {t("common.status.compensableFail", "Compensable Fail")}
              </SelectItem>
              <SelectItem value="fail">{t("common.fail", "Fail")}</SelectItem>
              <SelectItem value="admin_followup_required">
                {t(
                  "common.status.adminFollowupRequired",
                  "Further administrative follow-up required",
                )}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ExportMenu
            variant="default"
            onExport={handleExport}
            className="flex items-center gap-2 bg-[#ff8904] hover:bg-[#ff8904]/90 text-white font-medium"
            label={t("resultsManagement.exportBtn")}
          />
          {canModify && (
            <Button
              variant="outline"
              onClick={handleOpenAssign}
              disabled={selectedList.length === 0}
            >
              {t("resultsManagement.resit.assignBtn", "Assign resit")}
              {selectedList.length > 0 ? ` (${selectedList.length})` : ""}
            </Button>
          )}
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10"></TableHead>
            <TableHead>{t("resultsManagement.table.student")}</TableHead>
            <TableHead>{t("resultsManagement.table.exam")}</TableHead>
            <TableHead>{t("resultsManagement.table.topic", "Topic")}</TableHead>
            {hasAttemptColumn && (
              <TableHead>{t("resultsManagement.table.attempt", "Attempt")}</TableHead>
            )}
            <TableHead>{t("resultsManagement.table.academic")}</TableHead>
            <TableHead>{t("common.location", "Location")}</TableHead>
            <TableHead>{t("resultsManagement.table.examiners", "Examiner(s)")}</TableHead>
            <TableHead>{t("resultsManagement.table.grade", "Grade")}</TableHead>
            <TableHead>{t("resultsManagement.table.status")}</TableHead>
            <TableHead>{t("resultsManagement.table.resit", "Resit")}</TableHead>
            <TableHead>{t("resultsManagement.table.resitScore", "Resit score")}</TableHead>
            <TableHead>{t("common.examDate", "Exam Date")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={isFetching ? "opacity-50 pointer-events-none" : ""}>
          {isLoading ? (
            <TableSkeleton rows={rowsPerPage} columns={colSpan} />
          ) : error ? (
            <TableRow>
              <TableCell colSpan={colSpan} className="text-center p-8">
                <ErrorMessage
                  message={error?.message || t("resultsManagement.messages.loadFailed")}
                  onRetry={refetch}
                  variant="inline"
                />
              </TableCell>
            </TableRow>
          ) : results.length > 0 ? (
            results.map((row) => {
              const studentName = `${row.student?.first_name || ""} ${row.student?.last_name || ""}`.trim();
              const teacherNames = formatTeachers(row.teachers);
              return (
                <TableRow
                  key={row._id}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => setSelectedRow(row)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={!!selected[row._id]}
                      onCheckedChange={() => toggleRow(row)}
                      disabled={
                        !ELIGIBLE_LEGACY_RESULTS.has(row.result) ||
                        row.resit_assigned
                      }
                    />
                  </TableCell>
                  <TableCell className="font-medium text-dashboard-text dark:text-white">
                    <div>
                      <span>{studentName || "—"}</span>
                      {row.student?.uid && (
                        <span className="text-xs text-muted-foreground block">
                          {row.student.uid}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate" title={row.exam_name}>
                    {row.exam_name || "—"}
                  </TableCell>
                  <TableCell>{row.topic || row.module_name || "—"}</TableCell>
                  {hasAttemptColumn && <TableCell>{row.attempt || "—"}</TableCell>}
                  <TableCell>{row.academic_year || "—"}</TableCell>
                  <TableCell>{row.exam_location || "—"}</TableCell>
                  <TableCell className="max-w-[180px] truncate" title={teacherNames}>
                    {teacherNames || "—"}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {row.score !== null && row.score !== undefined ? `${row.score}` : "—"}
                  </TableCell>
                  <TableCell>
                    {row.result ? <StatusBadge status={row.result} /> : "—"}
                  </TableCell>
                  <TableCell>
                    {row.resit_assigned
                      ? t("resultsManagement.resit.assigned", "Assigned")
                      : t("resultsManagement.resit.notAssigned", "—")}
                  </TableCell>
                  <TableCell>
                    {row.resit_result ? (
                      <span>
                        {row.resit_score ?? "—"}{" "}
                        <StatusBadge status={row.resit_result} />
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-gray-500 dark:text-white/60">
                    {row.exam_date ? formatInstant(row.exam_date, "DD-MM-YYYY") : "—"}
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={colSpan} className="text-center py-8 text-gray-400">
                {t("resultsManagement.table.noResults")}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalRows={totalRows}
      />

      <AssignResitDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        legacyResultIds={selectedList.map((s) => s.legacyResultId)}
        parentLegacyExamName={selectedExamNames[0] || ""}
        onAssigned={() => setSelected({})}
      />

      <PreviousResultDetailDialog
        row={selectedRow}
        canModify={canModify}
        onClose={() => setSelectedRow(null)}
      />
    </div>
  );
};

export default PreviousResultsTab;
