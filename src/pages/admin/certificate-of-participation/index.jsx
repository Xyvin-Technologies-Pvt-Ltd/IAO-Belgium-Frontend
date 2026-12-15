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
  getCertificateOfParticipationHtml,
  getCertificateOfParticipationPdf,
} from "@/api/certificateOfParticipationApi";
import {
  useBulkReissueCertificatesOfParticipation,
  useCertificateOfParticipationList,
  useNotIssuedCertificatesOfParticipation,
  useReissueCertificateOfParticipation,
  useRunCertificateOfParticipationCron,
} from "@/store/useCertificateOfParticipationStore";
import {
  CopEditDetailsModal,
  CopRevokeModal,
} from "./CopModals";
import CopEligibilityTab from "./CopEligibilityTab";
import CopFilterDrawer from "./CopFilterDrawer";
import {
  EMPTY_COP_FILTERS,
  countActiveCopFilters,
} from "./copFilters";

const REASON_OPTIONS = [
  { value: "all", label: "All cron reasons" },
  { value: "attendance_not_marked", label: "Attendance not marked" },
  { value: "videos_not_completed", label: "Videos not completed" },
  { value: "missing_videos", label: "No video lessons configured" },
  { value: "module_not_ended", label: "PAM has not ended yet" },
  { value: "missing_sessions", label: "No sessions scheduled" },
  { value: "ready_to_issue", label: "Ready to issue" },
];

const REASON_BADGE_STYLE = {
  attendance_not_marked:
    "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100",
  videos_not_completed:
    "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100",
  missing_videos:
    "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100",
  module_not_ended:
    "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100",
  missing_sessions:
    "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100",
  ready_to_issue:
    "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100",
};

export default function CertificateOfParticipationAdminPage() {
  const [activeTab, setActiveTab] = useState("documents");
  const [docSegment, setDocSegment] = useState("issued"); // issued | revoked | not_issued | all
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [reasonFilter, setReasonFilter] = useState("all");
  const [draftFilters, setDraftFilters] = useState({ ...EMPTY_COP_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_COP_FILTERS,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);

  const [editDoc, setEditDoc] = useState(null);
  const [revokeDoc, setRevokeDoc] = useState(null);

  const isNotIssuedSegment = docSegment === "not_issued";

  const activeFiltersCount = useMemo(
    () => countActiveCopFilters(appliedFilters, isNotIssuedSegment),
    [appliedFilters, isNotIssuedSegment],
  );

  const sharedFilterParams = useMemo(
    () => ({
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
    [appliedFilters, debouncedSearch, page, limit],
  );

  const listParams = useMemo(
    () => ({
      ...sharedFilterParams,
      status: isNotIssuedSegment ? "issued" : docSegment,
      issued_from: appliedFilters.issued_from || undefined,
      issued_to: appliedFilters.issued_to || undefined,
    }),
    [
      sharedFilterParams,
      docSegment,
      isNotIssuedSegment,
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
      end_from: appliedFilters.end_from || undefined,
      end_to: appliedFilters.end_to || undefined,
    }),
    [
      sharedFilterParams,
      reasonFilter,
      appliedFilters.has_present_attendance,
      appliedFilters.end_from,
      appliedFilters.end_to,
    ],
  );

  const { data: docsRes, isLoading: loadingDocs } =
    useCertificateOfParticipationList(listParams, {
      enabled: activeTab === "documents" && !isNotIssuedSegment,
    });

  const { data: notIssuedRes, isLoading: loadingNotIssued } =
    useNotIssuedCertificatesOfParticipation(notIssuedParams, {
      enabled: activeTab === "documents" && isNotIssuedSegment,
    });

  const reissueMutation = useReissueCertificateOfParticipation();
  const bulkReissueMutation = useBulkReissueCertificatesOfParticipation();
  const runCronMutation = useRunCertificateOfParticipationCron();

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
      const html = await getCertificateOfParticipationHtml(id);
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
      const blob = await getCertificateOfParticipationPdf(doc._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.document_id || "certificate-of-participation"}.pdf`;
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
            PAM Certificate of Participation
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage issued Post Academic Module certificates, inspect unattended
            enrollments, and configure PAM exceptions.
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
        <CopEligibilityTab />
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
                placeholder="Search student, PAM, module, ID..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <CopFilterDrawer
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
                  const resetObj = { ...EMPTY_COP_FILTERS };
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
                      <TableHead>ID</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>PAM Name</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Dates / Hours</TableHead>
                      <TableHead>City</TableHead>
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
                          No Certificates of Participation found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      docs.map((doc) => (
                        <TableRow key={doc._id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.includes(doc._id)}
                              onCheckedChange={(c) =>
                                toggleDocSelection(doc._id, Boolean(c))
                              }
                            />
                          </TableCell>
                          <TableCell className="font-mono text-xs font-medium">
                            {doc.document_id}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{doc.full_name || "—"}</div>
                            <div className="text-xs text-muted-foreground">
                              {doc.user?.email}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[240px] truncate text-sm">
                            {doc.pam_name}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-sm">
                            {doc.module_name || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            <div>{doc.dates_label || (doc.is_online ? "Online" : "—")}</div>
                            {doc.hours_label && <div>{doc.hours_label}</div>}
                          </TableCell>
                          <TableCell className="text-xs">
                            {doc.place_of_issue || (doc.is_online ? "Online" : "—")}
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
                                        destructive: true,
                                        onClick: () => setRevokeDoc(doc),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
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
                totalRows={docsTotal}
                selected={selectedIds.length}
              />
            </>
          ) : (
            <>
              <div className="rounded-lg border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                {cronRun ? (
                  <span>
                    Last cron run:{" "}
                    <strong className="text-foreground">
                      {moment
                        .tz(
                          cronRun.finished_at || cronRun.started_at,
                          "Europe/Brussels",
                        )
                        .format("DD-MM-YYYY HH:mm")}{" "}
                      (Brussels)
                    </strong>{" "}
                    · {cronRun.trigger_type === "manual" ? "Manual" : "Scheduled"}{" "}
                    · {cronRun.summary?.issued_count ?? 0} issued ·{" "}
                    {cronRun.summary?.skipped_count ?? 0} skipped
                  </span>
                ) : (
                  <span>
                    No PAM certificate cron run recorded yet. Click{" "}
                    <strong className="text-foreground">Run Cron Now</strong>{" "}
                    to evaluate ended PAM modules and online completions.
                  </span>
                )}
              </div>

              <div className="border rounded-lg overflow-hidden bg-background">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>PAM Name</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Program Mode</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Progress / Attendance</TableHead>
                      <TableHead>Reason Not Issued</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingNotIssued ? (
                      <TableSkeleton rows={limit} columns={7} />
                    ) : notIssuedRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-center py-8 text-muted-foreground"
                        >
                          {cronRun
                            ? "No unissued PAM candidates match the current filters."
                            : "No cronjob run recorded yet."}
                        </TableCell>
                      </TableRow>
                    ) : (
                      notIssuedRows.map((row, idx) => (
                        <TableRow
                          key={`${row.application_id}-${row.component_id || idx}`}
                        >
                          <TableCell className="font-medium">
                            <div>{row.student_name || "—"}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.student_email}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm max-w-[260px] truncate">
                            {row.pam_name}
                          </TableCell>
                          <TableCell className="text-sm max-w-[220px] truncate">
                            {row.module_name || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                row.is_online
                                  ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50"
                                  : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100"
                              }
                            >
                              {row.is_online ? "Online" : "Offline"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.end_date
                              ? moment
                                  .tz(row.end_date, "Europe/Brussels")
                                  .format("DD-MM-YYYY")
                              : "—"}
                          </TableCell>
                          <TableCell>
                            {row.is_online ? (
                              <Badge variant="outline">
                                {row.all_videos_completed
                                  ? "All videos completed"
                                  : "Videos pending"}
                              </Badge>
                            ) : (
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
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={REASON_BADGE_STYLE[row.reason_code] || ""}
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

      {editDoc && (
        <CopEditDetailsModal
          key={editDoc._id}
          doc={editDoc}
          open={Boolean(editDoc)}
          onClose={() => setEditDoc(null)}
        />
      )}

      {revokeDoc && (
        <CopRevokeModal
          key={revokeDoc._id}
          doc={revokeDoc}
          open={Boolean(revokeDoc)}
          onClose={() => setRevokeDoc(null)}
        />
      )}
    </div>
  );
}
