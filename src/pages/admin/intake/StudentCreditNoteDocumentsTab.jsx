import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import moment from "moment";
import { Download, Eye, FileText } from "lucide-react";
import { toast } from "sonner";
import { useStudentCreditNoteDocuments } from "@/store/useCreditNoteStore";
import { downloadSecureFile, openSecureFile } from "@/utils/secureFile";
import LoadingState from "@/components/common/LoadingState";
import ErrorMessage from "@/components/common/ErrorMessage";

const StudentCreditNoteDocumentsTab = ({ userId }) => {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useStudentCreditNoteDocuments(userId);

  const groupedCreditNotes = useMemo(() => {
    const documents = data?.data || [];
    const map = new Map();
    for (const doc of documents) {
      const key = String(doc.credit_note_id || doc.credit_note_uid || doc._id);
      if (!map.has(key)) {
        map.set(key, {
          credit_note_id: doc.credit_note_id,
          credit_note_uid: doc.credit_note_uid,
          original_invoice_uid: doc.original_invoice_uid,
          reason_text: doc.reason_text,
          credit_note_date: doc.credit_note_date || doc.uploaded_at,
          created_by: doc.uploaded_by || null,
          attachments: [],
          memos: [],
        });
      }
      const group = map.get(key);
      if (doc.doc_type === "memo") {
        group.memos.push(doc);
      } else {
        group.attachments.push(doc);
      }
    }
    return Array.from(map.values());
  }, [data]);

  const getSafeName = (doc) => {
    const ext = doc.file_url?.split("?")[0]?.split(".").pop();
    return doc.name
      ? ext && !doc.name.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
        ? `${doc.name}.${ext}`
        : doc.name
      : doc.file_url?.split("/").pop();
  };

  const handleView = async (doc) => {
    try {
      await openSecureFile(doc.file_url, getSafeName(doc));
    } catch (err) {
      toast.error(err?.message || "Failed to open document");
    }
  };

  const handleDownload = async (doc) => {
    try {
      await downloadSecureFile(doc.file_url, getSafeName(doc));
    } catch (err) {
      toast.error(err?.message || "Failed to download document");
    }
  };

  const renderFileRow = (doc, isMemo) => (
    <div
      key={doc._id}
      className="flex items-center justify-between gap-3 rounded-md border border-sidebar-border bg-white/60 dark:bg-white/5 px-3 py-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <FileText
          size={15}
          className={isMemo ? "text-blue-500 shrink-0" : "text-[#ff8904] shrink-0"}
        />
        <span className="text-sm font-medium text-sidebar-foreground truncate" title={doc.name}>
          {doc.name}
        </span>
        {isMemo && doc.memo_uid && (
          <span className="font-mono text-xs text-muted-foreground shrink-0">
            {doc.memo_uid}
          </span>
        )}
        {isMemo && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900/50 shrink-0">
            {t("creditNote.memo", "Memo")}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => handleView(doc)}
          title={t("common.view", "View")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-sidebar-foreground/70 hover:text-green-600 hover:bg-green-500/10 transition-colors cursor-pointer"
        >
          <Eye size={14} />
          <span>{t("common.view", "View")}</span>
        </button>
        <button
          type="button"
          onClick={() => handleDownload(doc)}
          title={t("common.download", "Download")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-sidebar-foreground/70 hover:text-blue-600 hover:bg-blue-500/10 transition-colors cursor-pointer"
        >
          <Download size={14} />
          <span>{t("common.download", "Download")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="bg-sidebar rounded-xl border border-sidebar-border p-5 space-y-4 mt-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sidebar-foreground">
          {t("studentManagement.tabs.creditNoteDocuments", "Credit Note Documents & Memos")}
        </h3>
      </div>

      {isLoading ? (
        <LoadingState text={t("common.loading", "Loading...")} />
      ) : error ? (
        <ErrorMessage
          message={error?.message || "Failed to load credit note documents"}
          onRetry={refetch}
          variant="inline"
        />
      ) : groupedCreditNotes.length > 0 ? (
        <div className="space-y-3">
          {groupedCreditNotes.map((cn) => {
            const creator = cn.created_by
              ? `${cn.created_by.first_name || ""} ${cn.created_by.last_name || ""}`.trim() ||
                cn.created_by.email
              : "";
            return (
              <div
                key={cn.credit_note_id || cn.credit_note_uid}
                className="border border-sidebar-border rounded-lg p-4 bg-sidebar-accent/5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900/50 whitespace-nowrap">
                      {cn.credit_note_uid || "-"}
                    </span>
                    {cn.original_invoice_uid && (
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {t("creditNote.originalInvoice", "Orig. Invoice")}:{" "}
                        <span className="font-medium text-sidebar-foreground">
                          {cn.original_invoice_uid}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {cn.reason_text && (
                  <p className="text-sm text-sidebar-foreground/90 whitespace-normal break-words">
                    {cn.reason_text}
                  </p>
                )}

                {cn.attachments.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {t("creditNote.documents", "Documents")}
                    </p>
                    <div className="space-y-1.5">
                      {cn.attachments.map((doc) => renderFileRow(doc, false))}
                    </div>
                  </div>
                )}

                {cn.memos.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {t("creditNote.officialMemo", "Official Memo")}
                    </p>
                    <div className="space-y-1.5">
                      {cn.memos.map((doc) => renderFileRow(doc, true))}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-sidebar-foreground/50">
                  Created on {cn.credit_note_date ? moment(cn.credit_note_date).format("DD MMM YYYY") : "-"}
                  {creator ? ` by ${creator}` : ""}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-sidebar-foreground/50 italic py-4">
          {t(
            "creditNote.noDocuments",
            "No credit note documents or memos found for this student.",
          )}
        </p>
      )}
    </div>
  );
};

export default StudentCreditNoteDocumentsTab;
