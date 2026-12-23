import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosintercepter";
import {
  useCreatePriceAdjustment,
  useUpdatePriceAdjustment,
} from "@/store/usePriceAdjustmentStore";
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

const PriceAdjustmentDialog = ({
  open,
  onOpenChange,
  applicationId,
  scope = "module",
  module = null,
  year = 1,
  durationUnit = "Year",
  editing = null,
  onDone,
}) => {
  const [adjustmentType, setAdjustmentType] = useState("percentage_off");
  const [value, setValue] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [referenceDocument, setReferenceDocument] = useState("none");
  const [attachments, setAttachments] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const { data: pickerRes } = useOfficialDocumentsPicker(open);
  const createMutation = useCreatePriceAdjustment();
  const updateMutation = useUpdatePriceAdjustment();
  const activeDocs = pickerRes?.data || [];

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setAdjustmentType(editing.adjustment_type || "percentage_off");
      setValue(String(editing.value ?? ""));
      setReasonText(editing.reason_text || "");
      setReferenceDocument(editing.reference_document?._id || "none");
      setAttachments(
        (editing.attachments || []).map((a) => ({
          name: a.name || "",
          file_url: a.file_url || "",
          file: null,
        })),
      );
    } else {
      setAdjustmentType("percentage_off");
      setValue("");
      setReasonText("");
      setReferenceDocument("none");
      setAttachments([]);
    }
  }, [open, editing, module, year, scope]);

  if (!open) return null;

  const catalogAmount = Number(
    editing?.component?.amount ?? module?.amount ?? 0,
  );
  const numericVal = Number(value);
  const hasPreview =
    (scope === "module" || editing?.scope === "module") &&
    catalogAmount > 0 &&
    value !== "" &&
    Number.isFinite(numericVal) &&
    numericVal >= 0;

  const previewAmount = (() => {
    if (!hasPreview) return null;
    if (adjustmentType === "percentage_off") {
      const pct = Math.min(100, numericVal);
      return Math.max(0, Math.round((catalogAmount - (catalogAmount * pct) / 100) * 100) / 100);
    }
    if (adjustmentType === "fixed_off") {
      return Math.max(0, Math.round((catalogAmount - numericVal) * 100) / 100);
    }
    return Math.max(0, Math.round(numericVal * 100) / 100);
  })();

  const handleClose = () => {
    if (submitting || createMutation.isPending || updateMutation.isPending) return;
    onOpenChange(false);
  };

  const handleAddRow = () => {
    setAttachments((prev) => [...prev, { name: "", file_url: "", file: null }]);
  };

  const handleRemoveRow = (idx) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numVal = Number(value);
    if (!Number.isFinite(numVal) || numVal < 0) {
      toast.error("Please enter a valid non-negative value");
      return;
    }
    if (adjustmentType === "percentage_off" && numVal > 100) {
      toast.error("Percentage cannot exceed 100");
      return;
    }
    if (!reasonText.trim()) {
      toast.error("Reason is required");
      return;
    }

    const activeRows = attachments.filter(
      (a) => a.file || a.file_url || a.name.trim(),
    );
    for (const att of activeRows) {
      if ((!att.file && !att.file_url) || !att.name.trim()) {
        toast.error("Each document needs both a name and a file");
        return;
      }
    }

    setSubmitting(true);
    let uploadFailed = false;
    try {
      const finalAttachments = [];
      for (const att of activeRows) {
        if (att.file) {
          const formData = new FormData();
          formData.append("file", att.file);
          const res = await axiosInstance.post("/upload", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const url = res.data?.data?.file_url;
          if (!url) {
            uploadFailed = true;
            throw new Error(`Failed to upload ${att.name}`);
          }
          finalAttachments.push({ name: att.name.trim(), file_url: url });
        } else {
          finalAttachments.push({ name: att.name.trim(), file_url: att.file_url });
        }
      }

      const refDocId =
        referenceDocument && referenceDocument !== "none"
          ? referenceDocument
          : null;

      if (editing) {
        await updateMutation.mutateAsync({
          id: editing._id,
          data: {
            adjustment_type: adjustmentType,
            value: numVal,
            reason_text: reasonText.trim(),
            attachments: finalAttachments,
            reference_document: refDocId,
          },
        });
      } else {
        await createMutation.mutateAsync({
          application: applicationId,
          scope,
          year: Number(year),
          ...(scope === "module" && module?._id ? { component: module._id } : {}),
          adjustment_type: adjustmentType,
          value: numVal,
          reason_text: reasonText.trim(),
          attachments: finalAttachments,
          reference_document: refDocId,
        });
      }

      onOpenChange(false);
      onDone?.();
    } catch (err) {
      if (uploadFailed) toast.error(err?.message || "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy =
    submitting || createMutation.isPending || updateMutation.isPending;

  const targetLabel = editing
    ? editing.scope === "module"
      ? editing.component?.name || "Module"
      : `${durationUnit} ${editing.year}`
    : scope === "module"
      ? module?.name || "Module"
      : `${durationUnit} ${year} (All Modules)`;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
      <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {editing ? "Edit Pricing Adjustment" : "Adjust Pricing"}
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
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-md border bg-muted/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Target: </span>
                <span className="font-semibold">{targetLabel}</span>
              </div>
              {catalogAmount > 0 && (scope === "module" || editing?.scope === "module") && (
                <div>
                  <span className="text-muted-foreground">Original: </span>
                  <span className="font-semibold">
                    EUR {catalogAmount.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">
                  Adjustment Type <span className="text-red-500">*</span>
                </Label>
                <Select value={adjustmentType} onValueChange={setAdjustmentType}>
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="percentage_off">Percentage Off (%)</SelectItem>
                    <SelectItem value="fixed_off">Fixed Discount (EUR)</SelectItem>
                    <SelectItem value="fixed_price">Exact Price (EUR)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">
                  {adjustmentType === "percentage_off"
                    ? "Percentage (%)"
                    : adjustmentType === "fixed_off"
                      ? "Discount (EUR)"
                      : "New Price (EUR)"}{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  max={adjustmentType === "percentage_off" ? 100 : undefined}
                  step="0.01"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="0"
                  className="mt-1"
                  required
                />
              </div>
            </div>

            {previewAmount != null && (
              <div className="flex items-center justify-between text-sm rounded-md border px-4 py-2.5">
                <span className="text-muted-foreground">Adjusted Price</span>
                <span className="font-semibold">
                  EUR {previewAmount.toFixed(2)}
                </span>
              </div>
            )}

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
                  onClick={handleAddRow}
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
                      {att.file
                        ? att.file.name
                        : att.file_url
                          ? "Current file"
                          : "Choose file"}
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
                                  name:
                                    row.name || f.name.replace(/\.[^/.]+$/, ""),
                                }
                              : row,
                          ),
                        );
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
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
                Cancel
              </Button>
              <Button type="submit" disabled={isBusy}>
                {isBusy && <Loader2 size={14} className="animate-spin mr-2" />}
                {editing ? "Save Changes" : "Save Adjustment"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PriceAdjustmentDialog;
