import { useTranslation } from "react-i18next";
import moment from "moment";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { useStudentCreditNoteDocuments } from "@/store/useCreditNoteStore";
import { downloadSecureFile } from "@/utils/secureFile";
import LoadingState from "@/components/common/LoadingState";
import ErrorMessage from "@/components/common/ErrorMessage";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";

const StudentCreditNoteDocumentsTab = ({ userId }) => {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useStudentCreditNoteDocuments(userId);
  const documents = data?.data || [];

  const handleDownload = async (doc) => {
    try {
      const ext = doc.file_url?.split("?")[0]?.split(".").pop();
      const safeName = doc.name
        ? ext && !doc.name.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
          ? `${doc.name}.${ext}`
          : doc.name
        : doc.file_url?.split("/").pop();
      await downloadSecureFile(doc.file_url, safeName);
    } catch (err) {
      toast.error(err?.message || "Failed to download document");
    }
  };

  if (isLoading) {
    return <LoadingState text={t("common.loading", "Loading...")} />;
  }

  if (error) {
    return (
      <ErrorMessage
        message={error?.message || "Failed to load credit note documents"}
        onRetry={refetch}
        variant="card"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          {t("studentManagement.tabs.creditNoteDocuments", "Credit Note Documents")}
        </h3>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("common.name", "Document Name")}</TableHead>
            <TableHead>{t("common.creditNote", "Credit Note")}</TableHead>
            <TableHead>{t("creditNote.originalInvoice", "Original Invoice")}</TableHead>
            <TableHead>{t("creditNote.reason", "Reason")}</TableHead>
            <TableHead>{t("creditNote.createdBy", "Created By")}</TableHead>
            <TableHead>{t("common.date", "Date")}</TableHead>
            <TableHead>{t("common.actions", "Actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.length > 0 ? (
            documents.map((doc) => {
              const creator = doc.uploaded_by
                ? `${doc.uploaded_by.first_name || ""} ${doc.uploaded_by.last_name || ""}`.trim() ||
                  doc.uploaded_by.email
                : "-";
              return (
                <TableRow key={`${doc.credit_note_id}-${doc._id}`}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-medium">
                      <FileText size={16} className="text-[#ff8904] shrink-0" />
                      <span>{doc.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900/50">
                      {doc.credit_note_uid || "-"}
                    </span>
                  </TableCell>
                  <TableCell>{doc.original_invoice_uid || "-"}</TableCell>
                  <TableCell className="max-w-[260px] whitespace-normal text-xs text-muted-foreground">
                    {doc.reason_text || "-"}
                  </TableCell>
                  <TableCell className="text-sm">{creator}</TableCell>
                  <TableCell>
                    {doc.uploaded_at
                      ? moment(doc.uploaded_at).format("DD-MM-YYYY")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      <Download size={14} />
                      {t("common.download", "Download")}
                    </button>
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                {t(
                  "creditNote.noDocuments",
                  "No documents attached to credit notes for this student.",
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default StudentCreditNoteDocumentsTab;
