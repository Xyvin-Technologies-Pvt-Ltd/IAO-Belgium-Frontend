import { ExternalLink, FileText, Lock, X } from "lucide-react";
import moment from "moment";
import { toast } from "sonner";
import { openSecureFile } from "@/utils/secureFile";
import { Button } from "@/components/ui/button";

const CreditNoteDetailsDialog = ({ open, onClose, creditNote }) => {
  if (!open || !creditNote) return null;

  const creatorName = creditNote.created_by
    ? `${creditNote.created_by.first_name || ""} ${creditNote.created_by.last_name || ""}`.trim() ||
      creditNote.created_by.email
    : "-";

  const modeLabel =
    creditNote.credit_mode === "percentage" && creditNote.credit_percentage != null
      ? `Partial (${creditNote.credit_percentage}%)`
      : creditNote.credit_mode === "fixed"
        ? "Partial (Fixed)"
        : "Full";

  const handleOpen = async (fileUrl, name) => {
    try {
      await openSecureFile(fileUrl, name || "document");
    } catch (err) {
      toast.error(err?.message || "Failed to open document");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
      <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Credit Note Details
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {creditNote.uid || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-gray-700 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Original Invoice</p>
              <p className="font-semibold">
                {creditNote.original_invoice_uid || creditNote.invoice_ref || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Amount</p>
              <p className="font-semibold text-amber-700 dark:text-amber-400">
                {creditNote.currency || "EUR"}{" "}
                {Math.abs(Number(creditNote.amount || 0)).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Type</p>
              <p className="font-medium">{modeLabel}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="font-medium">
                {moment(creditNote.sort_date || creditNote.createdAt).format(
                  "DD-MM-YYYY",
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Component</p>
              <p className="font-medium">{creditNote.component_name || "N/A"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Created By</p>
              <p className="font-medium">{creatorName}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-muted-foreground mb-1">Reason</p>
            <p className="whitespace-pre-wrap break-words text-gray-900 dark:text-white">
              {creditNote.reason_text || "-"}
            </p>
          </div>

          {creditNote.attachments?.length > 0 && (
            <div className="border-t pt-4 space-y-2">
              <p className="text-xs text-muted-foreground">Documents</p>
              <div className="space-y-1.5">
                {creditNote.attachments.map((att, idx) => (
                  <button
                    key={att._id || idx}
                    type="button"
                    onClick={() => handleOpen(att.file_url, att.name)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border hover:bg-muted transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText size={14} className="text-[#ff8904] shrink-0" />
                      <span className="truncate font-medium">{att.name}</span>
                    </span>
                    <ExternalLink size={13} className="text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {creditNote.reference_document?.file_url && (
            <div className="border-t pt-4 space-y-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Lock size={11} /> Official Document
              </p>
              <button
                type="button"
                onClick={() =>
                  handleOpen(
                    creditNote.reference_document.file_url,
                    creditNote.reference_document.name,
                  )
                }
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border bg-muted/40 hover:bg-muted transition-colors cursor-pointer text-left"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Lock size={13} className="text-muted-foreground shrink-0" />
                  <span className="truncate font-medium">
                    {creditNote.reference_document.name}
                  </span>
                </span>
                <ExternalLink size={13} className="text-muted-foreground shrink-0" />
              </button>
            </div>
          )}
        </div>

        <div className="p-6 border-t dark:border-white/20 flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CreditNoteDetailsDialog;
