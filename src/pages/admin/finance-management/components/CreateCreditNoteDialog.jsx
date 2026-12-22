import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosintercepter";
import {
  useCreateCreditNote,
  useCreditNotePreview,
} from "@/store/useCreditNoteStore";
import { useOfficialDocumentsPicker } from "@/store/useOfficialDocumentStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CreateCreditNoteDialog = ({ open, onOpenChange, invoiceId, onSuccess }) => {
  const { t } = useTranslation();
  const [creditMode, setCreditMode] = useState("full");
  const [percentage, setPercentage] = useState("");
  const [fixedAmount, setFixedAmount] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [referenceDocument, setReferenceDocument] = useState("none");
  const [attachments, setAttachments] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const { data: previewRes, isLoading, error } = useCreditNotePreview(
    invoiceId,
    open,
  );
  const { data: pickerRes } = useOfficialDocumentsPicker(open);
  const createMutation = useCreateCreditNote();

  const preview = previewRes?.data;
  const activeDocs = pickerRes?.data || [];
  const creditableBase = Number(preview?.creditable_base || 0);
  const currency = preview?.invoice?.currency || "EUR";

  useEffect(() => {
    if (open) {
      setCreditMode("full");
      setPercentage("");
      setFixedAmount("");
      setReasonText("");
      setReferenceDocument("none");
      setAttachments([]);
    }
  }, [open, invoiceId]);

  if (!open) return null;

  const computedAmount = (() => {
    if (creditMode === "full") return creditableBase;
    if (creditMode === "percentage") {
      const pct = Number(percentage);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) return 0;
      return Math.round(creditableBase * pct) / 100;
    }
    const amt = Number(fixedAmount);
    if (!Number.isFinite(amt) || amt <= 0) return 0;
    return amt;
  })();

  const handleClose = () => {
    if (submitting || createMutation.isPending) return;
    onOpenChange(false);
  };

  const handleAddAttachmentRow = () => {
    setAttachments((prev) => [...prev, { name: "", file: null }]);
  };

  const handleRemoveAttachment = (idx) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!preview?.eligible) return;

    if (!reasonText.trim()) {
      toast.error(t("creditNote.reasonRequired", "Reason is required"));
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
      if (!Number.isFinite(amt) || amt <= 0 || amt > creditableBase + 0.01) {
        toast.error(
          `Amount must be greater than 0 and at most ${currency} ${creditableBase.toFixed(2)}`,
        );
        return;
      }
    }

    const pendingRows = attachments.filter((a) => a.file || a.name.trim());
    for (const att of pendingRows) {
      if (!att.file || !att.name.trim()) {
        toast.error("Each document needs both a name and a file");
        return;
      }
    }

    setSubmitting(true);
    let uploadFailed = false;
    try {
      const uploadedAttachments = [];
      for (const att of pendingRows) {
        const formData = new FormData();
        formData.append("file", att.file);
        const res = await axiosInstance.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const fileUrl = res.data?.data?.file_url;
        if (!fileUrl) {
          uploadFailed = true;
          throw new Error(`Failed to upload ${att.name}`);
        }
        uploadedAttachments.push({ name: att.name.trim(), file_url: fileUrl });
      }

      const result = await createMutation.mutateAsync({
        invoice_id: invoiceId,
        credit_mode: creditMode,
        ...(creditMode === "percentage" ? { percentage: Number(percentage) } : {}),
        ...(creditMode === "fixed" ? { amount: Number(fixedAmount) } : {}),
        reason_text: reasonText.trim(),
        attachments: uploadedAttachments,
        reference_document:
          referenceDocument && referenceDocument !== "none"
            ? referenceDocument
            : null,
      });
      onOpenChange(false);
      if (onSuccess) onSuccess(result?.data);
    } catch (err) {
      if (uploadFailed || (pendingRows.length > 0 && !err?.statusCode)) {
        // Mutation errors already toast via onError; only toast upload errors here
        if (uploadFailed) toast.error(err?.message || "Upload failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const studentName = preview?.invoice?.user
    ? `${preview.invoice.user.last_name || ""} ${preview.invoice.user.first_name || ""}`.trim() ||
      preview.invoice.user.email
    : "-";

  const isBusy = submitting || createMutation.isPending;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
      <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {t("creditNote.createTitle", "Create Credit Note")}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="text-muted-foreground hover:text-gray-700 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground gap-2 text-sm">
              <Loader2 size={16} className="animate-spin" />
              <span>{t("common.loading", "Loading...")}</span>
            </div>
          ) : error ? (
            <div className="text-sm text-red-600 dark:text-red-400">
              {error?.message || "Failed to load invoice preview"}
            </div>
          ) : preview && !preview.eligible ? (
            <div className="text-sm text-amber-700 dark:text-amber-400">
              {preview.has_credit_note
                ? `Credit note ${preview.existing_credit_note?.uid || ""} already exists for ${preview.invoice?.uid || "this invoice"}.`
                : `Only PAID invoices are eligible (current status: ${preview.invoice?.status}).`}
            </div>
          ) : preview ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="rounded-md border bg-muted/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Invoice: </span>
                  <span className="font-semibold">{preview.invoice.uid}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Student: </span>
                  <span className="font-semibold capitalize">{studentName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Max: </span>
                  <span className="font-semibold">
                    {currency} {creditableBase.toFixed(2)}
                  </span>
                </div>
                {preview.gl_account && (
                  <div>
                    <span className="text-muted-foreground">GL: </span>
                    <span className="font-mono text-xs">{preview.gl_account}</span>
                  </div>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium">
                  Amount Type <span className="text-red-500">*</span>
                </Label>
                <Select value={creditMode} onValueChange={setCreditMode}>
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue placeholder="Select amount type" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="full">Full Amount</SelectItem>
                    <SelectItem value="percentage">Partial (%)</SelectItem>
                    <SelectItem value="fixed">Partial ({currency})</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {creditMode === "percentage" && (
                <div>
                  <Label className="text-sm font-medium">
                    Percentage (%) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    placeholder="Enter percentage"
                    className="mt-1"
                    required
                  />
                </div>
              )}

              {creditMode === "fixed" && (
                <div>
                  <Label className="text-sm font-medium">
                    Amount ({currency}) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="number"
                    min="0.01"
                    max={creditableBase}
                    step="0.01"
                    value={fixedAmount}
                    onChange={(e) => setFixedAmount(e.target.value)}
                    placeholder="0.00"
                    className="mt-1"
                    required
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-sm rounded-md border px-4 py-2.5">
                <span className="text-muted-foreground">Credit Note Total</span>
                <span className="font-semibold">
                  {currency} {computedAmount.toFixed(2)}
                </span>
              </div>

              <div>
                <Label className="text-sm font-medium">
                  Reason <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  rows={3}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  placeholder="Enter reason"
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Official Document</Label>
                <Select
                  value={referenceDocument}
                  onValueChange={setReferenceDocument}
                >
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="none">None</SelectItem>
                    {activeDocs.map((doc) => (
                      <SelectItem key={doc._id} value={doc._id}>
                        {doc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                    <Plus size={14} className="mr-1" />
                    Add
                  </Button>
                </div>
                {attachments.map((att, idx) => (
                  <div key={idx} className="flex items-center gap-2">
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
                    <label className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md border border-input text-xs font-medium cursor-pointer hover:bg-muted shrink-0">
                      <UploadCloud size={14} />
                      <span className="truncate max-w-[120px]">
                        {att.file ? att.file.name : "Choose file"}
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setAttachments((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    file: f,
                                    name: row.name || f.name.replace(/\.[^/.]+$/, ""),
                                  }
                                : row,
                            ),
                          );
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(idx)}
                      className="p-2 text-muted-foreground hover:text-red-500 cursor-pointer"
                      aria-label="Remove document"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isBusy}
                >
                  {t("common.cancel", "Cancel")}
                </Button>
                <Button type="submit" disabled={isBusy || computedAmount <= 0}>
                  {isBusy && <Loader2 size={14} className="animate-spin mr-2" />}
                  {t("creditNote.submit", "Create Credit Note")}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default CreateCreditNoteDialog;
