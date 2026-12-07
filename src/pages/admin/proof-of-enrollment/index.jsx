import { useEffect, useMemo, useState } from "react";
import moment from "moment-timezone";
import { toast } from "sonner";
import { Eye, Download, RefreshCw, ShieldOff, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PROGRAM_TYPES } from "@/constants/programTypes";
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
  getProofOfEnrollmentHtml,
  getProofOfEnrollmentPdf,
} from "@/api/proofOfEnrollmentApi";
import {
  useIssueProofOfEnrollment,
  useProofOfEnrollmentApplicationHistory,
  useProofOfEnrollmentEligibility,
  useProofOfEnrollmentList,
  useReissueProofOfEnrollment,
  useRevokeProofOfEnrollment,
  useUpdateProofOfEnrollmentEligibility,
} from "@/store/useProofOfEnrollmentStore";
import ProofOfEnrollmentFilterDrawer, {
  EMPTY_POE_FILTERS,
} from "./ProofOfEnrollmentFilterDrawer";

const PANEL_CLASS =
  "bg-white dark:bg-black/10 border dark:border-white/10 rounded-xl p-4 shadow-sm";
const TABLE_COLUMNS = 8;
const ELIGIBILITY_COLUMNS = 6;
const TZ = "Europe/Brussels";
const PAGE_TABS = [
  { key: "documents", label: "Documents" },
  { key: "eligibility", label: "Eligibility" },
];
const STATUS_TABS = ["all", "issued", "revoked"];
const ELIGIBILITY_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "true", label: "Enabled" },
  { value: "false", label: "Disabled" },
];

function ReasonModal({ open, title, onClose, onConfirm, loading }) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (open) setReason("");
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-black border dark:border-white/20 p-5 shadow-xl space-y-4">
        <h3 className="text-lg font-semibold text-dashboard-text dark:text-white">
          {title}
        </h3>
        <textarea
          className="w-full min-h-28 rounded-md border border-gray-300 dark:border-white/20 dark:bg-black/40 dark:text-white p-3 text-sm"
          placeholder="Reason (required)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            disabled={loading || !reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            Confirm
          </Button>
        </div>
      </div>
    </div>
  );
}

function formatActorName(actor) {
  if (!actor) return "—";
  const name = [actor.last_name, actor.first_name].filter(Boolean).join(" ");
  return name || actor.email || "—";
}

function HistoryModal({ applicationId, open, onClose }) {
  const { data, isLoading } = useProofOfEnrollmentApplicationHistory(
    open ? applicationId : null,
  );
  const rows = Array.isArray(data?.data) ? data.data : [];

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-black border dark:border-white/20 p-5 shadow-xl space-y-4">
        <h3 className="text-lg font-semibold text-dashboard-text dark:text-white">
          History
        </h3>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No history yet.</p>
        ) : (
          <div className="max-h-96 overflow-y-auto space-y-2 text-sm">
            {rows.map((doc) => (
              <div
                key={doc._id}
                className="rounded border border-gray-100 dark:border-white/10 p-3 space-y-1"
              >
                <div className="flex items-center gap-2 font-medium text-dashboard-text dark:text-white flex-wrap">
                  <span className="font-mono text-xs">{doc.document_id}</span>
                  <StatusBadge status={doc.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Issued:{" "}
                  {doc.issued_at
                    ? moment.tz(doc.issued_at, TZ).format("DD/MM/YYYY HH:mm")
                    : "—"}
                  {doc.issued_by ? ` · by ${doc.issued_by}` : ""}
                </p>
                {(doc.programme_name || doc.academic_year) && (
                  <p className="text-xs text-muted-foreground">
                    {[doc.programme_name, doc.academic_year]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {doc.reissued_from?.document_id ? (
                  <p className="text-xs text-muted-foreground">
                    Reissued from {doc.reissued_from.document_id}
                  </p>
                ) : null}
                {doc.status === "revoked" ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Revoked:{" "}
                      {doc.revoked_at
                        ? moment
                            .tz(doc.revoked_at, TZ)
                            .format("DD/MM/YYYY HH:mm")
                        : "—"}
                      {doc.revoked_by
                        ? ` · by ${formatActorName(doc.revoked_by)}`
                        : ""}
                    </p>
                    {doc.revocation_reason ? (
                      <p className="text-muted-foreground">
                        {doc.revocation_reason}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

const ProofOfEnrollmentAdminPage = () => {
  const [activeTab, setActiveTab] = useState("documents");
  const [status, setStatus] = useState("issued");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [draftFilters, setDraftFilters] = useState({ ...EMPTY_POE_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_POE_FILTERS,
  });
  const [issueApplicationId, setIssueApplicationId] = useState("");
  const [eligSearch, setEligSearch] = useState("");
  const debouncedEligSearch = useDebounce(eligSearch, 400);
  const [eligTypeFilter, setEligTypeFilter] = useState("all");
  const [eligStatusFilter, setEligStatusFilter] = useState("all");
  const [eligPage, setEligPage] = useState(1);
  const [eligRowsPerPage, setEligRowsPerPage] = useState(10);
  const [selectedProgramIds, setSelectedProgramIds] = useState([]);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [historyApplicationId, setHistoryApplicationId] = useState(null);

  const listParams = useMemo(
    () => ({
      page,
      limit: rowsPerPage,
      status,
      search: debouncedSearch || undefined,
      program_type:
        appliedFilters.program_type !== "all"
          ? appliedFilters.program_type
          : undefined,
      program:
        appliedFilters.program !== "all" ? appliedFilters.program : undefined,
      batch:
        appliedFilters.batch !== "all" ? appliedFilters.batch : undefined,
    }),
    [page, rowsPerPage, status, debouncedSearch, appliedFilters],
  );

  const eligParams = useMemo(
    () => ({
      page: eligPage,
      limit: eligRowsPerPage,
      search: debouncedEligSearch || undefined,
      program_type: eligTypeFilter !== "all" ? eligTypeFilter : undefined,
      eligible: eligStatusFilter !== "all" ? eligStatusFilter : undefined,
    }),
    [
      eligPage,
      eligRowsPerPage,
      debouncedEligSearch,
      eligTypeFilter,
      eligStatusFilter,
    ],
  );

  const { data, isLoading, isFetching } = useProofOfEnrollmentList(listParams, {
    enabled: activeTab === "documents",
  });
  const {
    data: eligData,
    isLoading: eligLoading,
    isFetching: eligFetching,
  } = useProofOfEnrollmentEligibility(eligParams, {
    enabled: activeTab === "eligibility",
  });
  const updateEligibility = useUpdateProofOfEnrollmentEligibility();
  const issueMutation = useIssueProofOfEnrollment();
  const revokeMutation = useRevokeProofOfEnrollment();
  const reissueMutation = useReissueProofOfEnrollment();

  useEffect(() => {
    setPage(1);
  }, [status, debouncedSearch]);

  const rows = data?.data || [];
  const totalRows = data?.total_count || 0;

  const eligibilityRows = useMemo(
    () => (Array.isArray(eligData?.data) ? eligData.data : []),
    [eligData],
  );
  const eligTotalRows = eligData?.total_count || 0;
  const eligEnabledCount = eligData?.enabled_count ?? 0;
  const eligDisabledCount = Math.max(0, eligTotalRows - eligEnabledCount);

  const pageIds = useMemo(
    () => eligibilityRows.map((p) => String(p._id)),
    [eligibilityRows],
  );
  const selectedIdSet = useMemo(
    () => new Set(selectedProgramIds),
    [selectedProgramIds],
  );
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIdSet.has(id));

  const toggleSelectAllOnPage = (checked) => {
    if (checked) {
      setSelectedProgramIds((prev) =>
        Array.from(new Set([...prev, ...pageIds])),
      );
      return;
    }
    const pageSet = new Set(pageIds);
    setSelectedProgramIds((prev) => prev.filter((id) => !pageSet.has(id)));
  };

  const toggleSelectProgram = (id, checked) => {
    const key = String(id);
    setSelectedProgramIds((prev) =>
      checked
        ? prev.includes(key)
          ? prev
          : [...prev, key]
        : prev.filter((item) => item !== key),
    );
  };

  const toggleProgramEligibility = (programId, eligible) => {
    updateEligibility.mutate({
      program_ids: [programId],
      eligible,
    });
  };

  const bulkSetSelectedEligibility = (eligible) => {
    if (!selectedProgramIds.length) return;
    updateEligibility.mutate(
      {
        program_ids: selectedProgramIds,
        eligible,
      },
      {
        onSuccess: () => setSelectedProgramIds([]),
      },
    );
  };

  const bulkSetFilteredEligibility = (eligible) => {
    updateEligibility.mutate(
      {
        apply_to_filter: true,
        eligible,
        program_type: eligTypeFilter !== "all" ? eligTypeFilter : undefined,
        search: debouncedEligSearch || undefined,
        current_eligible:
          eligStatusFilter !== "all" ? eligStatusFilter : undefined,
      },
      {
        onSuccess: () => setSelectedProgramIds([]),
      },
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
      const html = await getProofOfEnrollmentHtml(id);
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

  const handleDownload = async (doc) => {
    try {
      const blob = await getProofOfEnrollmentPdf(doc._id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `proof-of-enrolment-${doc.student_number || doc.document_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to download PDF");
    }
  };

  const rowActions = (doc) => {
    const applicationId =
      doc.application?._id || doc.application || null;
    const actions = [];
    if (doc.status === "issued") {
      actions.push(
        {
          label: "View",
          icon: Eye,
          onClick: () => handleView(doc._id),
        },
        {
          label: "Download PDF",
          icon: Download,
          onClick: () => handleDownload(doc),
        },
      );
    }
    actions.push({
      label: "History",
      icon: History,
      onClick: () =>
        setHistoryApplicationId(applicationId ? String(applicationId) : null),
      disabled: !applicationId,
    });
    if (doc.status === "issued") {
      actions.push({
        label: "Reissue",
        icon: RefreshCw,
        onClick: () => reissueMutation.mutate(doc._id),
      });
      actions.push({
        label: "Revoke",
        icon: ShieldOff,
        onClick: () => setRevokeTarget(doc),
        destructive: true,
      });
    } else if (doc.status === "revoked") {
      actions.push({
        label: "Reissue",
        icon: RefreshCw,
        onClick: () => reissueMutation.mutate(doc._id),
      });
    }
    return actions;
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
          Proof of Enrolment
        </h2>
      </div>

      <div className="border-b border-gray-200 dark:border-white/20">
        <nav className="-mb-px flex space-x-8 overflow-x-auto">
          {PAGE_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "border-[#ff8904] text-[#ff8904]"
                    : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === "documents" ? (
        <div className="space-y-6">
          <section className={`${PANEL_CLASS} space-y-3`}>
            <h3 className="font-semibold text-dashboard-text dark:text-white">
              Issue for existing enrolment
            </h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[280px] flex-1">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Application ID
                </label>
                <Input
                  placeholder="Mongo application ObjectId"
                  value={issueApplicationId}
                  onChange={(e) => setIssueApplicationId(e.target.value.trim())}
                />
              </div>
              <Button
                disabled={
                  issueMutation.isPending ||
                  !/^[a-f\d]{24}$/i.test(issueApplicationId)
                }
                onClick={() =>
                  issueMutation.mutate(issueApplicationId, {
                    onSuccess: () => setIssueApplicationId(""),
                  })
                }
              >
                Issue document
              </Button>
            </div>
          </section>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search by name, student number, programme…"
                className="max-w-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="flex items-center border border-input rounded-md overflow-hidden bg-background h-10">
                {STATUS_TABS.map((tab, idx) => {
                  const isActive = status === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatus(tab)}
                      className={`px-4 h-full text-xs font-semibold transition-colors cursor-pointer ${
                        idx > 0 ? "border-l border-input" : ""
                      } ${
                        isActive
                          ? "bg-[#ff8904] text-white"
                          : "bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:text-zinc-400"
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  );
                })}
              </div>
              <ProofOfEnrollmentFilterDrawer
                draftFilters={draftFilters}
                setDraftFilters={setDraftFilters}
                appliedFilters={appliedFilters}
                setAppliedFilters={setAppliedFilters}
                setPage={setPage}
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Student number</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Academic year</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Document ID</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={isFetching ? "opacity-50 pointer-events-none" : ""}
            >
              {isLoading ? (
                <TableSkeleton rows={rowsPerPage} columns={TABLE_COLUMNS} />
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={TABLE_COLUMNS}
                    className="text-center text-sm text-muted-foreground py-8"
                  >
                    No documents found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((doc) => (
                  <TableRow key={doc._id}>
                    <TableCell>
                      {doc.full_name ||
                        [doc.user?.last_name, doc.user?.first_name]
                          .filter(Boolean)
                          .join(" ") ||
                        "—"}
                    </TableCell>
                    <TableCell>{doc.student_number || "—"}</TableCell>
                    <TableCell>{doc.programme_name || "—"}</TableCell>
                    <TableCell>{doc.academic_year || "—"}</TableCell>
                    <TableCell>
                      {doc.issued_at
                        ? moment.tz(doc.issued_at, TZ).format("DD/MM/YYYY")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={doc.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {doc.document_id || "—"}
                    </TableCell>
                    <TableCell>
                      <RowActionMenu actions={rowActions(doc)} />
                    </TableCell>
                  </TableRow>
                ))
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
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <Input
                placeholder="Search programmes by name…"
                className="max-w-xs"
                value={eligSearch}
                onChange={(e) => {
                  setEligSearch(e.target.value);
                  setEligPage(1);
                  setSelectedProgramIds([]);
                }}
              />
              <Select
                value={eligTypeFilter}
                onValueChange={(val) => {
                  setEligTypeFilter(val);
                  setEligPage(1);
                  setSelectedProgramIds([]);
                }}
              >
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  {PROGRAM_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={eligStatusFilter}
                onValueChange={(val) => {
                  setEligStatusFilter(val);
                  setEligPage(1);
                  setSelectedProgramIds([]);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  {ELIGIBILITY_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedProgramIds.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-dashboard-text dark:text-white mr-1">
                  {selectedProgramIds.length} selected
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={updateEligibility.isPending}
                  onClick={() => bulkSetSelectedEligibility(true)}
                >
                  Enable selected
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={updateEligibility.isPending}
                  onClick={() => bulkSetSelectedEligibility(false)}
                >
                  Disable selected
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={updateEligibility.isPending}
                  onClick={() => setSelectedProgramIds([])}
                >
                  Clear
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground mr-1">
                  {eligEnabledCount} of {eligTotalRows} enabled
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    updateEligibility.isPending || eligDisabledCount === 0
                  }
                  onClick={() => bulkSetFilteredEligibility(true)}
                >
                  Enable all{eligDisabledCount > 0 ? ` (${eligDisabledCount})` : ""}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    updateEligibility.isPending || eligEnabledCount === 0
                  }
                  onClick={() => bulkSetFilteredEligibility(false)}
                >
                  Disable all{eligEnabledCount > 0 ? ` (${eligEnabledCount})` : ""}
                </Button>
              </div>
            )}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allPageSelected}
                    disabled={!eligibilityRows.length || updateEligibility.isPending}
                    onCheckedChange={(checked) =>
                      toggleSelectAllOnPage(Boolean(checked))
                    }
                    aria-label="Select all programmes on page"
                  />
                </TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Language</TableHead>
                <TableHead className="text-right">Eligible</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={eligFetching ? "opacity-50 pointer-events-none" : ""}
            >
              {eligLoading ? (
                <TableSkeleton
                  rows={eligRowsPerPage}
                  columns={ELIGIBILITY_COLUMNS}
                />
              ) : eligibilityRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={ELIGIBILITY_COLUMNS}
                    className="text-center text-sm text-muted-foreground py-8"
                  >
                    No programmes found.
                  </TableCell>
                </TableRow>
              ) : (
                eligibilityRows.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIdSet.has(String(p._id))}
                        disabled={updateEligibility.isPending}
                        onCheckedChange={(checked) =>
                          toggleSelectProgram(p._id, Boolean(checked))
                        }
                        aria-label={`Select ${p.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.program_type || "—"}</TableCell>
                    <TableCell>{p.city?.name || "—"}</TableCell>
                    <TableCell>
                      {p.language?.name || p.language?.code || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={Boolean(p.proof_of_enrollment_eligible)}
                        disabled={updateEligibility.isPending}
                        onCheckedChange={(checked) =>
                          toggleProgramEligibility(p._id, checked)
                        }
                        aria-label={`Toggle eligibility for ${p.name}`}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <Pagination
            page={eligPage}
            setPage={setEligPage}
            rowsPerPage={eligRowsPerPage}
            setRowsPerPage={setEligRowsPerPage}
            totalRows={eligTotalRows}
          />
        </div>
      )}

      <ReasonModal
        open={Boolean(revokeTarget)}
        title="Revoke proof of enrolment"
        loading={revokeMutation.isPending}
        onClose={() => setRevokeTarget(null)}
        onConfirm={(reason) => {
          revokeMutation.mutate(
            { id: revokeTarget._id, reason },
            { onSuccess: () => setRevokeTarget(null) },
          );
        }}
      />

      <HistoryModal
        open={Boolean(historyApplicationId)}
        applicationId={historyApplicationId}
        onClose={() => setHistoryApplicationId(null)}
      />
    </div>
  );
};

export default ProofOfEnrollmentAdminPage;
