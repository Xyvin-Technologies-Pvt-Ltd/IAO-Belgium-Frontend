import { useMemo, useState } from "react";
import moment from "moment-timezone";
import { toast } from "sonner";
import {
  Download,
  Edit,
  Eye,
  Play,
  RefreshCw,
  Search,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Pagination } from "@/components/ui/table/Pagination";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import RowActionMenu from "@/components/ui/table/RowActionMenu";
import StatusBadge from "@/components/StatusBadge";
import { useDebounce } from "@/hooks/useDebounce";
import {
  getConfirmationOfAttendanceHtml,
  getConfirmationOfAttendancePdf,
} from "@/api/confirmationOfAttendanceApi";
import {
  useBulkReissueConfirmationOfAttendance,
  useConfirmationOfAttendanceList,
  useNotIssuedConfirmations,
  useReissueConfirmationOfAttendance,
  useRunConfirmationOfAttendanceCron,
} from "@/store/useConfirmationOfAttendanceStore";
import {
  CoaEditDetailsModal,
  CoaRevokeModal,
} from "./CoaModals";
import CoaEligibilityTab from "./CoaEligibilityTab";
import CoaFilterDrawer from "./CoaFilterDrawer";
import {
  EMPTY_COA_FILTERS,
  countActiveCoaFilters,
} from "./coaFilters";

const REASON_OPTIONS = [
  { value: "all", label: "All cron-due reasons" },
  { value: "attendance_not_marked", label: "Attendance not marked" },
  { value: "module_not_paid", label: "Module not paid" },
  {
    value: "attendance_and_payment_missing",
    label: "Attendance & Payment missing",
  },
  { value: "missing_student_number", label: "Student number missing" },
  { value: "ready_to_issue", label: "Ready to issue" },
  { value: "module_not_ended", label: "Module has not ended yet" },
];

const REASON_BADGE_STYLE = {
  attendance_not_marked:
    "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100",
  module_not_paid: "bg-red-100 text-red-800 border-red-200 hover:bg-red-100",
  attendance_and_payment_missing:
    "bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100",
  module_not_ended:
    "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100",
  missing_sessions:
    "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100",
  missing_student_number:
    "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100",
  ready_to_issue:
    "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100",
};

export default function ConfirmationOfAttendanceAdminPage() {
  const [activeTab, setActiveTab] = useState("documents");
  const [docSegment, setDocSegment] = useState("issued"); // issued | revoked | not_issued | all
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sourceType, setSourceType] = useState("all");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [draftFilters, setDraftFilters] = useState({ ...EMPTY_COA_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_COA_FILTERS,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);

  const [editDoc, setEditDoc] = useState(null);
  const [revokeDoc, setRevokeDoc] = useState(null);

  const isNotIssuedSegment = docSegment === "not_issued";

  const activeFiltersCount = useMemo(
    () => countActiveCoaFilters(appliedFilters, isNotIssuedSegment),
    [appliedFilters, isNotIssuedSegment],
  );

  const sharedFilterParams = useMemo(
    () => ({
      source_type: sourceType,
      program_type:
        appliedFilters.program_type !== "all"
          ? appliedFilters.program_type
          : undefined,
      program:
        appliedFilters.program !== "all" ? appliedFilters.program : undefined,
      batch: appliedFilters.batch !== "all" ? appliedFilters.batch : undefined,
      component:
        appliedFilters.component !== "all"
          ? appliedFilters.component
          : undefined,
      academic_year:
        appliedFilters.academic_year !== "all"
          ? appliedFilters.academic_year
          : undefined,
      language:
        appliedFilters.language !== "all" ? appliedFilters.language : undefined,
      city: appliedFilters.city !== "all" ? appliedFilters.city : undefined,
      is_online:
        appliedFilters.is_online !== "all"
          ? appliedFilters.is_online
          : undefined,
      search: debouncedSearch,
      page,
      limit,
    }),
    [sourceType, appliedFilters, debouncedSearch, page, limit],
  );

  const listParams = useMemo(
    () => ({
      ...sharedFilterParams,
      status: docSegment === "not_issued" ? "issued" : docSegment,
      issued_from: appliedFilters.issued_from || undefined,
      issued_to: appliedFilters.issued_to || undefined,
    }),
    [
      sharedFilterParams,
      docSegment,
      appliedFilters.issued_from,
      appliedFilters.issued_to,
    ],
  );

  const notIssuedParams = useMemo(
    () => ({
      ...sharedFilterParams,
      reason: reasonFilter,
      has_present_attendance:
        appliedFilters.has_present_attendance !== "all"
          ? appliedFilters.has_present_attendance
          : undefined,
      payment_status:
        appliedFilters.payment_status !== "all"
          ? appliedFilters.payment_status
          : undefined,
      end_from: appliedFilters.end_from || undefined,
      end_to: appliedFilters.end_to || undefined,
    }),
    [
      sharedFilterParams,
      reasonFilter,
      appliedFilters.has_present_attendance,
      appliedFilters.payment_status,
      appliedFilters.end_from,
      appliedFilters.end_to,
    ],
  );

  const { data: docsRes, isLoading: loadingDocs } =
    useConfirmationOfAttendanceList(listParams, {
      enabled: activeTab === "documents" && !isNotIssuedSegment,
    });

  const { data: notIssuedRes, isLoading: loadingNotIssued } =
    useNotIssuedConfirmations(notIssuedParams, {
      enabled: activeTab === "documents" && isNotIssuedSegment,
    });

  const reissueMutation = useReissueConfirmationOfAttendance();
  const bulkReissueMutation = useBulkReissueConfirmationOfAttendance();
  const runCronMutation = useRunConfirmationOfAttendanceCron();

  const docs = docsRes?.data || [];
  const docsTotal = docsRes?.total_count || 0;
  const notIssuedRows = notIssuedRes?.data || [];
  const notIssuedTotal = notIssuedRes?.total_count || 0;
  const cronRun = notIssuedRes?.cron_run || null;

  const handleSegmentChange = (seg) => {
    setDocSegment(seg);
    setPage(1);
    setSelectedIds([]);
  };

  const allDocsSelected =
    docs.length > 0 && docs.every((d) => selectedIds.includes(d._id));

  const toggleAllDocs = (checked) => {
    if (checked) {
      setSelectedIds(docs.map((d) => d._id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleDocSelection = (id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  };

  const handleView = async (id) => {
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      toast.error("Please allow pop-ups to view this document.");
      return;
    }
    try {
      previewWindow.document.write(
        `<p style="font-family:sans-serif;padding:24px">Loading document...</p>`,
      );
      const html = await getConfirmationOfAttendanceHtml(id);
      const cleanHtml = String(html).replace(
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        "",
      );
      previewWindow.document.open();
      previewWindow.document.write(cleanHtml);
      previewWindow.document.close();
    } catch (err) {
      previewWindow.close();
      toast.error(err?.response?.data?.message || "Failed to open document");
    }
  };

  const handleDownloadPdf = async (doc) => {
    try {
      const blob = await getConfirmationOfAttendancePdf(doc._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.document_id || "confirmation-of-attendance"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err?.message || "Failed to download PDF");
    }
  };

  const handleBulkReissue = () => {
    if (selectedIds.length === 0) return;
    bulkReissueMutation.mutate(
      { ids: selectedIds, send_email: true },
      { onSuccess: () => setSelectedIds([]) },
    );
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
            Confirmation of Attendance
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage issued attendance certificates, diagnose unissued candidates,
            and configure programme/standalone eligibility.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
          <button
            type="button"
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition ${
              activeTab === "documents"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setActiveTab("documents")}
          >
            Documents
          </button>
          <button
            type="button"
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition ${
              activeTab === "eligibility"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setActiveTab("eligibility")}
          >
            Eligibility
          </button>
        </div>
      </div>

      {activeTab === "eligibility" ? (
        <CoaEligibilityTab />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
              {[
                { key: "issued", label: "Issued" },
                { key: "revoked", label: "Revoked" },
                { key: "not_issued", label: "Not Issued" },
                { key: "all", label: "All" },
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                    docSegment === seg.key
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => handleSegmentChange(seg.key)}
                >
                  {seg.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {!isNotIssuedSegment && selectedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={bulkReissueMutation.isPending}
                  onClick={handleBulkReissue}
                >
                  <RefreshCw className="h-4 w-4 mr-1.5" />
                  Bulk Reissue ({selectedIds.length})
                </Button>
              )}
              {isNotIssuedSegment && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={runCronMutation.isPending}
                  onClick={() => runCronMutation.mutate()}
                >
                  <Play className="h-4 w-4 mr-1.5" />
                  {runCronMutation.isPending ? "Running Cron..." : "Run Cron Now"}
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-72">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search student, number, module, ID..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <Select
              value={sourceType}
              onValueChange={(v) => {
                setSourceType(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="module">Programme Modules</SelectItem>
                <SelectItem value="standalone">Standalone Modules</SelectItem>
              </SelectContent>
            </Select>

            <CoaFilterDrawer
              draftFilters={draftFilters}
              setDraftFilters={setDraftFilters}
              appliedFilters={appliedFilters}
              setAppliedFilters={setAppliedFilters}
              isNotIssuedSegment={isNotIssuedSegment}
              onAfterFilterChange={() => {
                setPage(1);
                setSelectedIds([]);
              }}
            />

            {activeFiltersCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const resetObj = { ...EMPTY_COA_FILTERS };
                  setDraftFilters(resetObj);
                  setAppliedFilters(resetObj);
                  setPage(1);
                  setSelectedIds([]);
                }}
              >
                Clear filters
              </Button>
            )}

            {isNotIssuedSegment && (
              <Select
                value={reasonFilter}
                onValueChange={(v) => {
                  setReasonFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-60">
                  <SelectValue placeholder="Filter by reason" />
                </SelectTrigger>
                <SelectContent>
                  {REASON_OPTIONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {!isNotIssuedSegment ? (
            <>
              <div className="border rounded-lg overflow-hidden bg-background">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={allDocsSelected}
                          onCheckedChange={toggleAllDocs}
                        />
                      </TableHead>
                      <TableHead>Doc ID</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Student No.</TableHead>
                      <TableHead>Programme / Source</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Academic Year</TableHead>
                      <TableHead>Issued Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingDocs ? (
                      <TableSkeleton rows={limit} columns={10} />
                    ) : docs.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={10}
                          className="text-center py-8 text-muted-foreground"
                        >
                          No Confirmation of Attendance records found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      docs.map((doc) => {
                        const checked = selectedIds.includes(doc._id);
                        return (
                          <TableRow key={doc._id}>
                            <TableCell>
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) =>
                                  toggleDocSelection(doc._id, Boolean(v))
                                }
                              />
                            </TableCell>
                            <TableCell className="font-mono text-xs font-semibold">
                              <div>{doc.document_id}</div>
                              {doc.has_fkf_logo && (
                                <Badge variant="outline" className="mt-1 text-[10px]">
                                  FKF
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="font-medium">
                              {doc.full_name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {doc.student_number}
                            </TableCell>
                            <TableCell className="text-sm">
                              {doc.source_type === "standalone"
                                ? "Standalone Module"
                                : doc.program?.name || "—"}
                            </TableCell>
                            <TableCell className="text-sm max-w-[220px] truncate">
                              {doc.module_name}
                            </TableCell>
                            <TableCell className="text-xs">
                              {doc.academic_year}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {doc.issued_at
                                ? moment
                                    .tz(doc.issued_at, "Europe/Brussels")
                                    .format("DD-MM-YYYY")
                                : "—"}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={doc.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <RowActionMenu
                                actions={[
                                  {
                                    label: "View",
                                    icon: Eye,
                                    onClick: () => handleView(doc._id),
                                  },
                                  {
                                    label: "Download PDF",
                                    icon: Download,
                                    onClick: () => handleDownloadPdf(doc),
                                  },
                                  {
                                    label: "Edit Details",
                                    icon: Edit,
                                    onClick: () => setEditDoc(doc),
                                  },
                                  {
                                    label: "Reissue",
                                    icon: RefreshCw,
                                    disabled: reissueMutation.isPending,
                                    onClick: () =>
                                      reissueMutation.mutate({
                                        id: doc._id,
                                        payload: { send_email: true },
                                      }),
                                  },
                                  ...(doc.status === "issued"
                                    ? [
                                        {
                                          label: "Revoke",
                                          icon: ShieldOff,
                                          className: "text-red-600",
                                          onClick: () => setRevokeDoc(doc),
                                        },
                                      ]
                                    : []),
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              <Pagination
                page={page}
                setPage={setPage}
                rowsPerPage={limit}
                setRowsPerPage={setLimit}
                totalRows={docsTotal}
                selected={selectedIds.length}
              />
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {cronRun ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-foreground">
                      Last Cron Result:
                    </span>
                    <span>
                      {cronRun.finished_at
                        ? moment
                            .tz(cronRun.finished_at, "Europe/Brussels")
                            .format("DD-MM-YYYY HH:mm")
                        : "—"}
                    </span>
                    <span>
                      ({cronRun.trigger_type === "manual" ? "Manual Run" : "Scheduled Cron"})
                    </span>
                    <span>
                      Ended Plannings: {cronRun.summary?.ended_plannings ?? 0} · Issued:{" "}
                      {cronRun.summary?.issued_count ?? 0} · Skipped:{" "}
                      {cronRun.summary?.skipped_count ?? 0}
                    </span>
                  </div>
                ) : (
                  <span>
                    No cronjob run recorded yet. Click{" "}
                    <strong className="text-foreground">Run Cron Now</strong> or
                    wait for the 00:45 daily cron to populate Not Issued results.
                  </span>
                )}
              </div>

              <div className="border rounded-lg overflow-hidden bg-background">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Student No.</TableHead>
                      <TableHead>Programme</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Attendance</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Reason Not Issued</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingNotIssued ? (
                      <TableSkeleton rows={limit} columns={8} />
                    ) : notIssuedRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center py-8 text-muted-foreground"
                        >
                          {cronRun
                            ? "No unissued eligible module candidates match the current filters."
                            : "No cronjob run recorded yet."}
                        </TableCell>
                      </TableRow>
                    ) : (
                      notIssuedRows.map((row, idx) => (
                        <TableRow
                          key={`${row.application_id}-${row.component_id || row.skill_day_id}-${idx}`}
                        >
                          <TableCell className="font-medium">
                            <div>{row.student_name || "—"}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.student_email}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            {row.student_number || "Missing"}
                          </TableCell>
                          <TableCell className="text-sm">
                            <div>{row.program_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.program_type}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm max-w-[220px] truncate">
                            {row.module_name}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.end_date
                              ? moment
                                  .tz(row.end_date, "Europe/Brussels")
                                  .format("DD-MM-YYYY")
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                row.has_present_attendance
                                  ? "text-emerald-700 border-emerald-200 bg-emerald-50"
                                  : "text-amber-700 border-amber-200 bg-amber-50"
                              }
                            >
                              {row.has_present_attendance
                                ? "Marked present"
                                : "Not marked"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                row.is_paid
                                  ? "text-emerald-700 border-emerald-200 bg-emerald-50"
                                  : "text-red-700 border-red-200 bg-red-50"
                              }
                            >
                              {row.is_paid
                                ? row.is_free === true
                                  ? "Free"
                                  : row.is_free === false
                                    ? "Paid"
                                    : "Paid / Free"
                                : row.balance_due
                                ? "Balance due"
                                : "Not paid"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                REASON_BADGE_STYLE[row.reason_code] || ""
                              }
                            >
                              {row.reason_label}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <Pagination
                page={page}
                setPage={setPage}
                rowsPerPage={limit}
                setRowsPerPage={setLimit}
                totalRows={notIssuedTotal}
                selected={0}
              />
            </>
          )}
        </div>
      )}

      <CoaEditDetailsModal
        key={editDoc?._id || "edit"}
        doc={editDoc}
        open={Boolean(editDoc)}
        onClose={() => setEditDoc(null)}
      />
      <CoaRevokeModal
        key={revokeDoc?._id || "revoke"}
        doc={revokeDoc}
        open={Boolean(revokeDoc)}
        onClose={() => setRevokeDoc(null)}
      />
    </div>
  );
}
