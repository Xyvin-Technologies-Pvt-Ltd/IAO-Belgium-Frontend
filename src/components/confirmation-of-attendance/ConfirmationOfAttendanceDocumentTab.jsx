import { useState } from "react";
import moment from "moment-timezone";
import { Download, Eye, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/StatusBadge";
import {
  getConfirmationOfAttendanceHtml,
  getConfirmationOfAttendancePdf,
} from "@/api/confirmationOfAttendanceApi";
import {
  useConfirmationOfAttendanceApplicationHistory,
  useReissueConfirmationOfAttendance,
} from "@/store/useConfirmationOfAttendanceStore";

const TZ = "Europe/Brussels";

const formatDate = (value) =>
  value ? moment.tz(value, TZ).format("DD/MM/YYYY") : "—";

const ConfirmationOfAttendanceDocumentTab = ({ applicationId }) => {
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, isLoading } = useConfirmationOfAttendanceApplicationHistory(
    applicationId,
    { enabled: Boolean(applicationId) },
  );
  const reissueMutation = useReissueConfirmationOfAttendance();

  const docs = Array.isArray(data?.data) ? data.data : [];
  if (isLoading || docs.length === 0) return null;

  const handleView = async (doc) => {
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      toast.error("Please allow pop-ups to view this document.");
      return;
    }
    try {
      setViewingId(doc._id);
      previewWindow.document.write(
        `<p style="font-family:sans-serif;padding:24px">Loading document...</p>`,
      );
      const html = await getConfirmationOfAttendanceHtml(doc._id);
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
    } finally {
      setViewingId(null);
    }
  };

  const handleDownloadPdf = async (doc) => {
    try {
      setDownloadingId(doc._id);
      const blob = await getConfirmationOfAttendancePdf(doc._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.document_id || "confirmation-of-attendance"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err?.message || "Failed to download PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-primary" />
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          Confirmation of Attendance
        </h3>
      </div>

      <div className="divide-y divide-gray-100 dark:divide-white/10">
        {docs.map((doc) => {
          const sourceLabel =
            doc.source_type === "standalone"
              ? "Standalone Module"
              : doc.program?.name || "";
          const locationLine = doc.course_location
            ? doc.course_location.split("\n")[0]
            : "";

          return (
            <div
              key={doc._id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold">
                    {doc.document_id}
                  </span>
                  <StatusBadge status={doc.status} />
                </div>
                <div className="text-sm font-medium truncate">
                  {doc.module_name || sourceLabel || "Confirmation of Attendance"}
                  {doc.module_name && sourceLabel ? ` · ${sourceLabel}` : ""}
                </div>
                <div className="text-xs text-muted-foreground">
                  Issued: {formatDate(doc.issued_at)}
                  {doc.academic_year ? ` · ${doc.academic_year}` : ""}
                  {locationLine ? ` · ${locationLine}` : ""}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={viewingId === doc._id}
                  onClick={() => handleView(doc)}
                >
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  View
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={downloadingId === doc._id}
                  onClick={() => handleDownloadPdf(doc)}
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Download PDF
                </Button>
                {doc.status === "issued" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={reissueMutation.isPending}
                    onClick={() =>
                      reissueMutation.mutate({
                        id: doc._id,
                        payload: { send_email: true },
                      })
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1" />
                    Reissue
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ConfirmationOfAttendanceDocumentTab;
