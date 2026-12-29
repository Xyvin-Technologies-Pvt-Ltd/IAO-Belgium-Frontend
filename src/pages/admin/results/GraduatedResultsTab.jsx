import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { downloadCsv } from "@/utils/exportCsv";
import ExportMenu from "@/components/common/ExportMenu";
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
import StatusBadge from "@/components/StatusBadge";
import ErrorMessage from "@/components/common/ErrorMessage";
import GraduatedResultDetailDialog from "@/components/admin/results/GraduatedResultDetailDialog";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useGetAdminGraduatedResults,
  exportAdminGraduatedResults,
} from "@/store/useGraduatedStore";
import { formatInstant } from "@/utils/dateUtils";

const RESULT_LABELS = {
  pass: "Pass",
  compensable_fail: "Compensable Fail",
  fail: "Fail",
  admin_followup_required: "Further administrative follow-up required",
};

const GraduatedResultsTab = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [location, setLocation] = useState("all");
  const [yearLabel, setYearLabel] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [selectedRow, setSelectedRow] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, location, yearLabel, resultFilter]);

  const queryParams = {
    page,
    limit: rowsPerPage,
    search: debouncedSearch || undefined,
    location: location !== "all" ? location : undefined,
    year_label: yearLabel !== "all" ? yearLabel : undefined,
    result: resultFilter !== "all" ? resultFilter : undefined,
  };

  const {
    data: resultsData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAdminGraduatedResults(queryParams);

  const results = resultsData?.data || [];
  const totalRows = resultsData?.total_count || 0;
  const filterOptions = resultsData?.filter_options || {};
  const locations = filterOptions.locations || [];
  const yearLabels = filterOptions.year_labels || [];

  const handleExport = async (format) => {
    const toastId = toast.loading(
      t("common.preparingExport", "Preparing export..."),
    );
    try {
      const response = await exportAdminGraduatedResults({
        search: debouncedSearch || undefined,
        location: location !== "all" ? location : undefined,
        year_label: yearLabel !== "all" ? yearLabel : undefined,
        result: resultFilter !== "all" ? resultFilter : undefined,
      });
      const exportRows = response?.data || [];

      if (exportRows.length === 0) {
        toast.error(
          t(
            "resultsManagement.messages.noExportData",
            "No results to export matching applied filters.",
          ),
          { id: toastId },
        );
        return;
      }

      const headers = [
        "Student Name",
        "Email",
        "Year",
        "Topic(s)",
        "Location",
        "Examiner Name",
        "Examiner Email",
        "Internal Moderator",
        "Grade",
        "Status",
        "Exam Date",
        "Feedback Learning Outcome 1",
        "Feedback Learning Outcome 2",
        "Remarks",
        "Opmerkingen",
      ];

      const esc = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

      const csvRows = [
        headers.join(","),
        ...exportRows.map((row) =>
          [
            esc(
              `${row.user?.first_name || ""} ${row.user?.last_name || ""}`.trim(),
            ),
            esc(row.user?.email),
            esc(row.year_label),
            esc(
              Array.isArray(row.topics) && row.topics.length
                ? row.topics.join(" / ")
                : row.topic_raw,
            ),
            esc(row.exam_location),
            esc(row.examiner_name),
            esc(row.examiner_email),
            esc(row.internal_moderator),
            esc(row.score ?? ""),
            esc(RESULT_LABELS[row.result] || ""),
            esc(row.exam_date ? formatInstant(row.exam_date, "YYYY-MM-DD") : ""),
            esc(row.feedback_lo1),
            esc(row.feedback_lo2),
            esc(row.remarks),
            esc(row.opmerkingen),
          ].join(","),
        ),
      ];

      await downloadCsv(csvRows.join("\n"), "graduated_results", format);
      toast.success(
        t(
          "resultsManagement.messages.exportSuccess",
          "Results exported successfully!",
        ),
        { id: toastId },
      );
    } catch (err) {
      console.error("Graduated export error:", err);
      toast.error(
        t(
          "resultsManagement.messages.exportFailed",
          "Failed to export exam results.",
        ),
        { id: toastId },
      );
    }
  };

  const colSpan = 9;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <Input
            placeholder={t(
              "resultsManagement.graduated.searchPlaceholder",
              "Search student, email, topic, examiner...",
            )}
            className="bg-sidebar border-sidebar-border max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Select value={location} onValueChange={setLocation}>
            <SelectTrigger className="w-[160px] bg-sidebar border-sidebar-border">
              <SelectValue
                placeholder={t("common.allLocations", "All Locations")}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("common.allLocations", "All Locations")}
              </SelectItem>
              {locations.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={yearLabel} onValueChange={setYearLabel}>
            <SelectTrigger className="w-[150px] bg-sidebar border-sidebar-border">
              <SelectValue placeholder={t("common.allYears", "All Years")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("common.allYears", "All Years")}
              </SelectItem>
              {yearLabels.map((yl) => (
                <SelectItem key={yl} value={yl}>
                  {yl}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={resultFilter} onValueChange={setResultFilter}>
            <SelectTrigger className="w-[175px] bg-sidebar border-sidebar-border">
              <SelectValue
                placeholder={t(
                  "resultsManagement.filter.allStatuses",
                  "All Statuses",
                )}
              />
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
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ExportMenu
            variant="default"
            onExport={handleExport}
            className="flex items-center gap-2 bg-[#ff8904] hover:bg-[#ff8904]/90 text-white font-medium"
            label={t("resultsManagement.exportBtn", "Export")}
          />
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("resultsManagement.table.student", "Student")}</TableHead>
            <TableHead>{t("common.year", "Year")}</TableHead>
            <TableHead>{t("resultsManagement.table.topic", "Topic(s)")}</TableHead>
            <TableHead>{t("common.location", "Location")}</TableHead>
            <TableHead>
              {t("resultsManagement.table.examiners", "Examiner(s)")}
            </TableHead>
            <TableHead>
              {t(
                "resultsManagement.graduated.internalModerator",
                "Moderator",
              )}
            </TableHead>
            <TableHead>{t("resultsManagement.table.grade", "Grade")}</TableHead>
            <TableHead>{t("resultsManagement.table.status", "Status")}</TableHead>
            <TableHead>{t("common.examDate", "Exam Date")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody
          className={isFetching ? "opacity-50 pointer-events-none" : ""}
        >
          {isLoading ? (
            <TableSkeleton rows={rowsPerPage} columns={colSpan} />
          ) : error ? (
            <TableRow>
              <TableCell colSpan={colSpan} className="text-center p-8">
                <ErrorMessage
                  message={
                    error?.message ||
                    t(
                      "resultsManagement.messages.loadFailed",
                      "Failed to load results",
                    )
                  }
                  onRetry={refetch}
                  variant="inline"
                />
              </TableCell>
            </TableRow>
          ) : results.length > 0 ? (
            results.map((row) => {
              const studentName =
                `${row.user?.first_name || ""} ${row.user?.last_name || ""}`.trim() ||
                "—";
              const studentEmail = row.user?.email || "";
              const topicDisplay =
                Array.isArray(row.topics) && row.topics.length
                  ? row.topics.join(", ")
                  : row.topic_raw || "—";

              return (
                <TableRow
                  key={row._id}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => setSelectedRow(row)}
                >
                  <TableCell className="font-medium text-dashboard-text dark:text-white">
                    <div>
                      <span>{studentName}</span>
                      {studentEmail && (
                        <span className="text-xs text-muted-foreground block">
                          {studentEmail}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.year_label || "—"}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate" title={topicDisplay}>
                    {topicDisplay}
                  </TableCell>
                  <TableCell>{row.exam_location || "—"}</TableCell>
                  <TableCell
                    className="max-w-[180px] truncate"
                    title={row.examiner_name}
                  >
                    {row.examiner_name || "—"}
                  </TableCell>
                  <TableCell
                    className="max-w-[160px] truncate"
                    title={row.internal_moderator}
                  >
                    {row.internal_moderator || "—"}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {row.score !== null && row.score !== undefined
                      ? `${row.score}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {row.result ? <StatusBadge status={row.result} /> : "—"}
                  </TableCell>
                  <TableCell className="text-gray-500 dark:text-white/60 whitespace-nowrap">
                    {row.exam_date
                      ? formatInstant(row.exam_date, "DD-MM-YYYY")
                      : "—"}
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell
                colSpan={colSpan}
                className="text-center py-8 text-gray-400"
              >
                {t("resultsManagement.table.noResults", "No results found")}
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

      <GraduatedResultDetailDialog
        row={selectedRow}
        onClose={() => setSelectedRow(null)}
      />
    </div>
  );
};

export default GraduatedResultsTab;
