import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import moment from "moment";
import {
  CheckCircle2,
  Loader2,
  Lock,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosintercepter";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useGetAllPrograms,
  useGetBatches,
  useGetComponents,
  useGetIntakes,
} from "@/store/useDropdownStore";
import {
  useCreateBulkCreditNotes,
  useEligibleInvoicesForBulk,
} from "@/store/useCreditNoteStore";
import { useOfficialDocumentsPicker } from "@/store/useOfficialDocumentStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pagination } from "@/components/ui/table/Pagination";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import ErrorMessage from "@/components/common/ErrorMessage";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const BulkCreditNotes = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState("all");
  const [program, setProgram] = useState("");
  const [programSearch, setProgramSearch] = useState("");
  const [intake, setIntake] = useState("");
  const [batch, setBatch] = useState("");
  const [component, setComponent] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);
  const [creditMode, setCreditMode] = useState("full");
  const [percentage, setPercentage] = useState("50");
  const [fixedAmount, setFixedAmount] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [referenceDocument, setReferenceDocument] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultSummary, setResultSummary] = useState(null);

  const debouncedSearch = useDebounce(search, 400);

  const { data: programsRes, isLoading: programsLoading } = useGetAllPrograms({
    status: "active",
    ...(programSearch ? { search: programSearch } : {}),
  });
  const { data: intakesRes } = useGetIntakes(program, { include_closed: true });
  const { data: batchesRes } = useGetBatches(program, { include_closed: true });
  const { data: componentsRes } = useGetComponents(
    { type: "module", program },
    { enabled: Boolean(program) },
  );
  const { data: pickerRes } = useOfficialDocumentsPicker(true);

  const programItems = useMemo(() => {
    const list = programsRes?.data || [];
    return [
      ...(!programSearch ? [{ _id: "all", name: "All Programs" }] : []),
      ...list,
    ];
  }, [programsRes, programSearch]);
  const intakes = intakesRes?.data || [];
  const batches = batchesRes?.data || [];
  const components = componentsRes?.data || [];
  const activeDocs = pickerRes?.data || [];

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [debouncedSearch, purpose, program, intake, batch, component, from, to]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: rowsPerPage,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(purpose !== "all" ? { purpose } : {}),
      ...(program ? { program } : {}),
      ...(intake ? { intake } : {}),
      ...(batch ? { batch } : {}),
      ...(component ? { component } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [page, rowsPerPage, debouncedSearch, purpose, program, intake, batch, component, from, to],
  );

  const { data, isLoading, error, refetch, isFetching } =
    useEligibleInvoicesForBulk(queryParams);
  const bulkMutation = useCreateBulkCreditNotes();

  const invoices = data?.data || [];
  const totalRows = data?.total_count || 0;

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allPageSelected =
    invoices.length > 0 && invoices.every((inv) => selectedSet.has(inv._id));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      const pageIds = new Set(invoices.map((i) => i._id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...invoices.map((i) => i._id)]);
      setSelectedIds([...merged]);
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const estimateRowAmount = (inv) => {
    const base = Number(inv.creditable_base || 0);
    if (creditMode === "full") return base;
    if (creditMode === "percentage") {
      const pct = Number(percentage);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) return 0;
      return Math.round(base * pct) / 100;
    }
    const fixed = Number(fixedAmount);
    if (!Number.isFinite(fixed) || fixed <= 0) return 0;
    return Math.min(fixed, base);
  };

  const selectedInvoicesOnPage = invoices.filter((inv) =>
    selectedSet.has(inv._id),
  );
  const estimatedPageTotal = selectedInvoicesOnPage.reduce(
    (s, inv) => s + estimateRowAmount(inv),
    0,
  );

  const handleAddAttachmentRow = () => {
    setAttachments((prev) => [...prev, { name: "", file_url: "", fileName: "" }]);
  };

  const handleRemoveAttachment = (idx) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadAttachment = async (idx, file) => {
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await axiosInstance.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const fileUrl = res.data?.data?.file_url;
      if (!fileUrl) throw new Error("Upload failed");
      setAttachments((prev) =>
        prev.map((row, i) =>
          i === idx
            ? {
                ...row,
                file_url: fileUrl,
                fileName: file.name,
                name: row.name || file.name.replace(/\.[^/.]+$/, ""),
              }
            : row,
        ),
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Upload failed");
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleOpenConfirm = () => {
    if (!selectedIds.length) {
      toast.error("Please select at least one paid invoice");
      return;
    }
    if (!reasonText.trim()) {
      toast.error("Reason is required");
      return;
    }
    if (creditMode === "percentage") {
      const pct = Number(percentage);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        toast.error("Percentage must be between 0.01 and 100");
        return;
      }
    }
    if (creditMode === "fixed") {
      const amt = Number(fixedAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        toast.error("Fixed amount must be greater than 0");
        return;
      }
    }
    for (const att of attachments) {
      if (!att.file_url && !att.name.trim()) continue;
      if (!att.file_url || !att.name.trim()) {
        toast.error("Each attachment must have both a name and an uploaded file");
        return;
      }
    }
    setConfirmOpen(true);
  };

  const handleExecuteBulk = async () => {
    const validAttachments = attachments
      .filter((a) => a.file_url && a.name.trim())
      .map((a) => ({ name: a.name.trim(), file_url: a.file_url }));

    try {
      const res = await bulkMutation.mutateAsync({
        invoice_ids: selectedIds,
        credit_mode: creditMode,
        ...(creditMode === "percentage" ? { percentage: Number(percentage) } : {}),
        ...(creditMode === "fixed" ? { amount: Number(fixedAmount) } : {}),
        reason_text: reasonText.trim(),
        attachments: validAttachments,
        reference_document: referenceDocument || null,
      });
      setConfirmOpen(false);
      setResultSummary(res?.data || null);
      setSelectedIds([]);
      setReasonText("");
      setAttachments([]);
      setReferenceDocument("");
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
        {t("creditNote.bulkTitle", "Bulk Credit Notes")}
      </h2>

      {/* Filters */}
      <div className="rounded-xl border border-sidebar-border bg-sidebar p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Input
          placeholder="Search student or invoice UID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={purpose} onValueChange={setPurpose}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Purposes" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All Purposes</SelectItem>
            <SelectItem value="module-purchase">Module Purchase</SelectItem>
            <SelectItem value="admission-fee">Admission / Registration Fee</SelectItem>
            <SelectItem value="resit-purchase">Resit Exam</SelectItem>
            <SelectItem value="thesis-purchase">Thesis Purchase</SelectItem>
            <SelectItem value="custom-invoice">Custom Invoice</SelectItem>
          </SelectContent>
        </Select>
        <SearchableSelect
          placeholder="All Programs"
          searchPlaceholder="Search program..."
          items={programItems}
          value={program || "all"}
          onChange={(value) => {
            setProgram(value === "all" ? "" : value);
            setIntake("");
            setBatch("");
            setComponent("");
          }}
          onSearch={setProgramSearch}
          isLoading={programsLoading}
        />
        <Select
          value={intake || "all"}
          disabled={!program}
          onValueChange={(value) => {
            setIntake(value === "all" ? "" : value);
            setBatch("");
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Intakes" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All Intakes</SelectItem>
            {intakes.map((i) => (
              <SelectItem key={i._id} value={String(i._id)}>
                {i.academic?.name ? `${i.name} (${i.academic.name})` : i.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={batch || "all"}
          disabled={!program}
          onValueChange={(value) => setBatch(value === "all" ? "" : value)}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Batches" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All Batches</SelectItem>
            {batches.map((b) => (
              <SelectItem key={b._id} value={String(b._id)}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={component || "all"}
          disabled={!program}
          onValueChange={(value) => setComponent(value === "all" ? "" : value)}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Modules" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All Modules</SelectItem>
            {components.map((c) => (
              <SelectItem key={c._id} value={String(c._id)}>
                {c.name} {c.uid ? `(${c.uid})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          placeholder="From date"
        />
        <Input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="To date"
        />
      </div>

      {/* Shared Configuration Panel */}
      <div className="rounded-xl border border-sidebar-border bg-sidebar p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-sm">
            Credit Note Details ({selectedIds.length} invoice(s) selected)
          </h3>
          {selectedIds.length > 0 && (
            <span className="text-xs font-medium text-muted-foreground">
              Estimated on current page: EUR {estimatedPageTotal.toFixed(2)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Amount Mode</Label>
            <Select value={creditMode} onValueChange={setCreditMode}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select amount mode" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="full">Full Amount</SelectItem>
                <SelectItem value="percentage">Partial (%)</SelectItem>
                <SelectItem value="fixed">Partial (EUR)</SelectItem>
              </SelectContent>
            </Select>
            {creditMode === "percentage" && (
              <Input
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                placeholder="Enter percentage"
              />
            )}
            {creditMode === "fixed" && (
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={fixedAmount}
                onChange={(e) => setFixedAmount(e.target.value)}
                placeholder="Amount in EUR"
              />
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-1">
              <Lock size={12} /> Official Document (Optional)
            </Label>
            <Select
              value={referenceDocument || "none"}
              onValueChange={(value) =>
                setReferenceDocument(value === "none" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="none">None</SelectItem>
                {activeDocs.map((doc) => (
                  <SelectItem key={doc._id} value={String(doc._id)}>
                    {doc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">
            Reason <span className="text-red-500">*</span>
          </Label>
          <Textarea
            rows={2}
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder="Enter reason"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Documents</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddAttachmentRow}
            >
              <Plus size={14} className="mr-1" /> Add Document
            </Button>
          </div>
          {attachments.map((att, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row gap-2 items-center">
              <Input
                placeholder="Document name"
                value={att.name}
                onChange={(e) =>
                  setAttachments((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, name: e.target.value } : row,
                    ),
                  )
                }
                className="flex-1"
              />
              <label className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md border border-input bg-white text-xs font-medium cursor-pointer hover:bg-muted shrink-0">
                {uploadingIdx === idx ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <UploadCloud size={14} />
                )}
                <span>{att.fileName || (att.file_url ? "Uploaded" : "Upload file")}</span>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                  onChange={(e) =>
                    handleUploadAttachment(idx, e.target.files?.[0])
                  }
                />
              </label>
              <button
                type="button"
                onClick={() => handleRemoveAttachment(idx)}
                className="p-2 text-red-500 hover:bg-red-500/10 rounded-md cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={handleOpenConfirm}
            disabled={
              selectedIds.length === 0 ||
              uploadingIdx !== null ||
              bulkMutation.isPending
            }
          >
            Generate Credit Notes ({selectedIds.length})
          </Button>
        </div>
      </div>

      {/* Eligible Invoices Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <input
                type="checkbox"
                checked={allPageSelected}
                onChange={toggleSelectAll}
                aria-label="Select all on page"
                className="h-4 w-4 cursor-pointer"
              />
            </TableHead>
            <TableHead>Invoice UID</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Program / Intake</TableHead>
            <TableHead>Module</TableHead>
            <TableHead>Purpose</TableHead>
            <TableHead>Original Paid</TableHead>
            <TableHead>Creditable Base</TableHead>
            <TableHead>CN Preview</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={isFetching ? "opacity-60" : ""}>
          {isLoading ? (
            <TableSkeleton rows={8} columns={10} />
          ) : error ? (
            <TableRow>
              <TableCell colSpan={10} className="text-center p-8">
                <ErrorMessage
                  message={error?.message || "Failed to load eligible invoices"}
                  onRetry={refetch}
                  variant="inline"
                />
              </TableCell>
            </TableRow>
          ) : invoices.length > 0 ? (
            invoices.map((inv) => {
              const studentName = inv.user
                ? `${inv.user.last_name || ""} ${inv.user.first_name || ""}`.trim() ||
                  inv.user.email
                : "-";
              return (
                <TableRow key={inv._id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedSet.has(inv._id)}
                      onChange={() => toggleOne(inv._id)}
                      className="h-4 w-4 cursor-pointer"
                    />
                  </TableCell>
                  <TableCell className="font-medium">{inv.uid || "-"}</TableCell>
                  <TableCell>
                    <div className="text-sm font-medium capitalize">{studentName}</div>
                    <div className="text-xs text-muted-foreground">{inv.user?.email}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div>{inv.program_name || "-"}</div>
                    <div className="text-muted-foreground">{inv.intake_name || ""}</div>
                  </TableCell>
                  <TableCell className="text-xs">{inv.component?.name || "-"}</TableCell>
                  <TableCell className="text-xs">{inv.purpose}</TableCell>
                  <TableCell>
                    {inv.currency} {Number(inv.total_amount || 0).toFixed(2)}
                    {inv.convenience_fee_excluded > 0 && (
                      <div className="text-[11px] text-muted-foreground">
                        Fee excl: {inv.convenience_fee_excluded.toFixed(2)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    {inv.currency} {Number(inv.creditable_base || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="font-semibold text-[#ff8904]">
                    {inv.currency} {estimateRowAmount(inv).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {inv.invoice_date
                      ? moment(inv.invoice_date).format("DD-MM-YYYY")
                      : "-"}
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                No eligible PAID invoices found for the selected filters.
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

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Bulk Credit Note Generation</DialogTitle>
            <DialogDescription>
              You are about to generate credit notes for{" "}
              <strong>{selectedIds.length}</strong> selected PAID invoice(s). No emails will be sent to students; Exact Online sync will be queued automatically for each credit note.
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm space-y-1 p-3 rounded-lg bg-muted/40">
            <div>
              Mode:{" "}
              <strong className="capitalize">
                {creditMode}
                {creditMode === "percentage" ? ` (${percentage}%)` : ""}
                {creditMode === "fixed" ? ` (EUR ${fixedAmount})` : ""}
              </strong>
            </div>
            <div>
              Reason: <strong>{reasonText}</strong>
            </div>
            {attachments.filter((a) => a.file_url).length > 0 && (
              <div>
                Attachments:{" "}
                <strong>{attachments.filter((a) => a.file_url).length} file(s)</strong>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={bulkMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExecuteBulk}
              disabled={bulkMutation.isPending}
              className="bg-[#ff8904] hover:bg-[#e07b03] text-white"
            >
              {bulkMutation.isPending && (
                <Loader2 size={14} className="animate-spin mr-2" />
              )}
              Confirm & Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Result Summary Dialog */}
      <Dialog
        open={Boolean(resultSummary)}
        onOpenChange={(open) => !open && setResultSummary(null)}
      >
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="text-green-600" size={20} />
              Bulk Credit Notes Completed
            </DialogTitle>
            <DialogDescription>
              Batch ID: <code>{resultSummary?.bulk_batch_id}</code>
            </DialogDescription>
          </DialogHeader>
          {resultSummary && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-md bg-green-50 dark:bg-green-950/30">
                  <div className="text-lg font-bold text-green-700">
                    {resultSummary.summary.created_count}
                  </div>
                  <div className="text-xs">Created</div>
                </div>
                <div className="p-2 rounded-md bg-amber-50 dark:bg-amber-950/30">
                  <div className="text-lg font-bold text-amber-700">
                    {resultSummary.summary.skipped_count}
                  </div>
                  <div className="text-xs">Skipped</div>
                </div>
                <div className="p-2 rounded-md bg-red-50 dark:bg-red-950/30">
                  <div className="text-lg font-bold text-red-700">
                    {resultSummary.summary.failed_count}
                  </div>
                  <div className="text-xs">Failed</div>
                </div>
              </div>
              {resultSummary.failed?.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-red-600">Failed:</p>
                  {resultSummary.failed.map((f, i) => (
                    <div key={i} className="text-xs text-red-500">
                      {f.invoice_id}: {f.reason}
                    </div>
                  ))}
                </div>
              )}
              {resultSummary.skipped?.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-amber-600">Skipped:</p>
                  {resultSummary.skipped.map((s, i) => (
                    <div key={i} className="text-xs text-amber-600">
                      {s.invoice_id}: {s.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setResultSummary(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BulkCreditNotes;
