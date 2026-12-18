import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, Users, BookOpen, RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import { Pagination } from "@/components/ui/table/Pagination";
import ErrorMessage from "@/components/common/ErrorMessage";
import ExportMenu from "@/components/common/ExportMenu";
import { useDebounce } from "@/hooks/useDebounce";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import { formatTZ } from "@/utils/dateUtils";
import {
  useGetUnpaidModulesByStudent,
  useGetUnpaidModulesByModule,
  useExportUnpaidModulesReport,
} from "@/store/usePaymentStore";
import {
  getUnpaidModulesByStudent,
  getUnpaidModulesByModule,
} from "@/api/paymentApi";
import UnpaidModulesFilterDrawer, {
  createDefaultUnpaidModulesFilters,
  getTodayDateString,
} from "./UnpaidModulesFilterDrawer";
import UnpaidStudentDetailDrawer from "./UnpaidStudentDetailDrawer";
import UnpaidModuleDetailDrawer from "./UnpaidModuleDetailDrawer";

const formatDate = (value) => (value ? formatTZ(value, "DD-MM-YYYY") : "-");

const formatMoney = (val, currency = "EUR") =>
  `${currency} ${Number(val || 0).toFixed(2)}`;

export default function UnpaidModulesReport() {
  const { t } = useTranslation();
  const { updateBreadcrumbs } = useBreadcrumb();

  const [view, setView] = useState("student");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const [draftFilters, setDraftFilters] = useState(createDefaultUnpaidModulesFilters);
  const [appliedFilters, setAppliedFilters] = useState(createDefaultUnpaidModulesFilters);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedModule, setSelectedModule] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, view]);

  useEffect(() => {
    updateBreadcrumbs([
      {
        label: t("common.financeReports", "Finance Reports"),
        path: "/admin/finance-reports",
        navigable: true,
      },
      {
        label: t("finance.reports.unpaidModules.title", "Unpaid Past Modules"),
      },
    ]);
    return () => updateBreadcrumbs([]);
  }, [t]);

  const queryFilters = useMemo(
    () => ({
      ...appliedFilters,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    }),
    [appliedFilters, debouncedSearch],
  );

  const studentQuery = useGetUnpaidModulesByStudent(
    { page, limit: rowsPerPage, ...queryFilters },
    { enabled: view === "student" },
  );
  const moduleQuery = useGetUnpaidModulesByModule(
    { page, limit: rowsPerPage, ...queryFilters },
    { enabled: view === "module" },
  );
  const exportMutation = useExportUnpaidModulesReport();

  const activeQuery = view === "student" ? studentQuery : moduleQuery;
  const { data, isLoading, error, refetch, isFetching } = activeQuery;
  const rows = data?.data || [];
  const totalRows = data?.total_count || 0;
  const summary = data?.summary || {};
  const filterOptions =
    data?.filter_options ||
    studentQuery.data?.filter_options ||
    moduleQuery.data?.filter_options ||
    {};

  const handleReferenceDateChange = (nextDate) => {
    const val = nextDate || getTodayDateString();
    setDraftFilters((prev) => ({ ...prev, reference_date: val }));
    setAppliedFilters((prev) => ({ ...prev, reference_date: val }));
    setPage(1);
  };

  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    try {
      const params = { page, limit: rowsPerPage, ...queryFilters };
      if (view === "student") {
        const fresh = await getUnpaidModulesByStudent({ ...params, refresh: "1" });
        queryClient.setQueryData(["unpaid-modules-by-student", params], fresh);
        queryClient.invalidateQueries({ queryKey: ["unpaid-modules-by-module"] });
      } else {
        const fresh = await getUnpaidModulesByModule({ ...params, refresh: "1" });
        queryClient.setQueryData(["unpaid-modules-by-module", params], fresh);
        queryClient.invalidateQueries({ queryKey: ["unpaid-modules-by-student"] });
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
            {t("finance.reports.unpaidModules.title", "Unpaid Past Modules")}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(
              "finance.reports.unpaidModules.subtitle",
              "Past modules ended before the reference date with outstanding payments",
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-sidebar-border bg-sidebar p-1">
            <Button
              type="button"
              size="sm"
              variant={view === "student" ? "default" : "ghost"}
              className="gap-1.5"
              onClick={() => setView("student")}
            >
              <Users className="h-4 w-4" />
              {t("finance.unpaidModules.tabs.byStudent", "By Student")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "module" ? "default" : "ghost"}
              className="gap-1.5"
              onClick={() => setView("module")}
            >
              <BookOpen className="h-4 w-4" />
              {t("finance.unpaidModules.tabs.byModule", "By Module")}
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            title={t("common.refresh", "Refresh latest data")}
            aria-label={t("common.refresh", "Refresh latest data")}
            disabled={isFetching || isRefreshing}
            onClick={handleForceRefresh}
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>

          <ExportMenu
            isPending={exportMutation.isPending}
            onExport={(format) =>
              exportMutation.mutate({
                ...queryFilters,
                view,
                format,
              })
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-sidebar rounded-xl p-4 border border-sidebar-border">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {view === "student"
              ? t("finance.unpaidModules.summary.studentsWithDebt", "Students with Unpaid Past Modules")
              : t("finance.unpaidModules.summary.modulesWithDebt", "Past Modules with Unpaid Students")}
          </p>
          <p className="text-2xl font-bold mt-1">{totalRows}</p>
        </div>
        <div className="bg-sidebar rounded-xl p-4 border border-sidebar-border">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("finance.unpaidModules.summary.totalOutstanding", "Total Outstanding (Filtered)")}
          </p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
            {formatMoney(summary.total_outstanding || 0)}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <Input
              placeholder={
                view === "student"
                  ? t("finance.unpaidModules.searchStudent", "Search student name, ID, programme...")
                  : t("finance.unpaidModules.searchModule", "Search module, campus, programme...")
              }
              className="max-w-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div
              className="flex items-center gap-2"
              title={t(
                "finance.unpaidModules.filters.referenceDateHint",
                "Only unpaid modules that finished before this date are shown.",
              )}
            >
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                {t("finance.unpaidModules.filters.modulesEndedBefore", "Modules ended before")}:
              </span>
              <Input
                type="date"
                className="w-40 bg-sidebar border-sidebar-border"
                value={appliedFilters.reference_date}
                onChange={(e) => handleReferenceDateChange(e.target.value)}
              />
            </div>
          </div>

          <UnpaidModulesFilterDrawer
            draftFilters={draftFilters}
            setDraftFilters={setDraftFilters}
            appliedFilters={appliedFilters}
            setAppliedFilters={setAppliedFilters}
            setPage={setPage}
            filterOptions={filterOptions}
          />
        </div>

        {view === "student" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common.studentName", "Student Name")}</TableHead>
                <TableHead>{t("studentManagement.table.uid", "Student ID")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.programme", "Programme")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.campus", "Campus")}</TableHead>
                <TableHead className="text-right">
                  {t("finance.unpaidModules.columns.unpaidModules", "Unpaid Modules")}
                </TableHead>
                <TableHead className="text-right">
                  {t("finance.unpaidModules.columns.totalOutstanding", "Total Outstanding")}
                </TableHead>
                <TableHead className="text-right">{t("common.actions", "Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={isFetching ? "opacity-50 pointer-events-none" : ""}>
              {isLoading ? (
                <TableSkeleton rows={rowsPerPage} columns={7} />
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center p-8">
                    <ErrorMessage
                      message={error?.message || t("common.loadFailed", "Failed to load report")}
                      onRetry={refetch}
                      variant="inline"
                    />
                  </TableCell>
                </TableRow>
              ) : rows.length > 0 ? (
                rows.map((row) => (
                  <TableRow
                    key={row.student_id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelectedStudent(row)}
                  >
                    <TableCell className="font-medium capitalize">
                      {row.student_name || "-"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {row.student_uid || "-"}
                    </TableCell>
                    <TableCell>{row.programme_name || "-"}</TableCell>
                    <TableCell>{row.campus_name || "-"}</TableCell>
                    <TableCell className="text-right font-medium">
                      {row.unpaid_module_count ?? 0}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap font-semibold text-red-600 dark:text-red-400">
                      {formatMoney(row.total_outstanding, row.currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(row);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                        {t("common.view", "View")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    {t(
                      "finance.unpaidModules.emptyStudentsReport",
                      "No students with unpaid past modules match the selected filters",
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("finance.unpaidModules.columns.moduleName", "Module Name")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.date", "Date")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.campus", "Campus")}</TableHead>
                <TableHead className="text-right">
                  {t("finance.unpaidModules.columns.unpaidStudents", "Unpaid Students")}
                </TableHead>
                <TableHead className="text-right">
                  {t("finance.unpaidModules.columns.totalOutstanding", "Total Outstanding")}
                </TableHead>
                <TableHead className="text-right">{t("common.actions", "Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={isFetching ? "opacity-50 pointer-events-none" : ""}>
              {isLoading ? (
                <TableSkeleton rows={rowsPerPage} columns={6} />
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center p-8">
                    <ErrorMessage
                      message={error?.message || t("common.loadFailed", "Failed to load report")}
                      onRetry={refetch}
                      variant="inline"
                    />
                  </TableCell>
                </TableRow>
              ) : rows.length > 0 ? (
                rows.map((row) => (
                  <TableRow
                    key={row.planning_id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelectedModule(row)}
                  >
                    <TableCell className="font-medium">
                      {row.module_name || "-"}
                      {(row.cohort_name || row.programme_name) && (
                        <span className="block text-xs text-muted-foreground font-normal mt-0.5">
                          {[row.programme_name, row.cohort_name]
                            .filter((v) => v && v !== "-")
                            .join(" • ")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(row.module_date)}
                      {row.module_end_date && row.module_end_date !== row.module_date
                        ? ` – ${formatDate(row.module_end_date)}`
                        : ""}
                    </TableCell>
                    <TableCell>{row.campus_name || "-"}</TableCell>
                    <TableCell className="text-right font-medium">
                      {row.unpaid_student_count ?? 0}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap font-semibold text-red-600 dark:text-red-400">
                      {formatMoney(row.total_outstanding, row.currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModule(row);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                        {t("common.view", "View")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    {t(
                      "finance.unpaidModules.emptyModulesReport",
                      "No past modules with unpaid students match the selected filters",
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}

        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalRows={totalRows}
        />
      </div>

      <UnpaidStudentDetailDrawer
        student={selectedStudent}
        queryFilters={queryFilters}
        open={!!selectedStudent}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedStudent(null);
        }}
      />

      <UnpaidModuleDetailDrawer
        moduleRow={selectedModule}
        queryFilters={queryFilters}
        open={!!selectedModule}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedModule(null);
        }}
      />
    </div>
  );
}
