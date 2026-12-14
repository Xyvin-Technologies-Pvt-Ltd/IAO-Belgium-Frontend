import { useState } from "react";
import moment from "moment-timezone";
import { FileText, Eye, Download } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/StatusBadge";
import {
  getProofOfEnrollmentHtml,
  getProofOfEnrollmentPdf,
} from "@/api/proofOfEnrollmentApi";
import { useProofOfEnrollmentApplicationHistory } from "@/store/useProofOfEnrollmentStore";

const TZ = "Europe/Brussels";

const formatDate = (value) =>
  value ? moment.tz(value, TZ).format("DD/MM/YYYY") : "—";

/**
 * Documents-tab section for Proof of Enrolment (current + previous).
 * @param {string} applicationId
 */
const ProofOfEnrollmentDocumentTab = ({ applicationId }) => {
  const { t } = useTranslation();
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, isLoading } = useProofOfEnrollmentApplicationHistory(
    applicationId,
    { enabled: Boolean(applicationId) },
  );

  const docs = Array.isArray(data?.data) ? data.data : [];
  const issuedDocs = docs
    .filter((d) => d.status === "issued")
    .sort((a, b) => Number(b.study_year || 1) - Number(a.study_year || 1));
  const previous = docs.filter((d) => d.status !== "issued");

  const handleView = async (doc) => {
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      toast.error(
        t(
          "proofOfEnrollment.popupBlocked",
          "Please allow pop-ups to view this document.",
        ),
      );
      return;
    }
    try {
      setViewingId(doc._id);
      previewWindow.document.write(
        `<p style="font-family:sans-serif;padding:24px">Loading document...</p>`,
      );
      const html = await getProofOfEnrollmentHtml(doc._id);
      const cleanHtml = String(html).replace(
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        "",
      );
      previewWindow.document.open();
      previewWindow.document.write(cleanHtml);
      previewWindow.document.close();
    } catch (err) {
      previewWindow.close();
      toast.error(
        err?.response?.data?.message ||
          t("proofOfEnrollment.viewFailed", "Failed to open document"),
      );
    } finally {
      setViewingId(null);
    }
  };

  const handleDownload = async (doc) => {
    try {
      setDownloadingId(doc._id);
      const blob = await getProofOfEnrollmentPdf(doc._id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `proof-of-enrolment-${doc.document_id || doc._id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          t("proofOfEnrollment.downloadFailed", "Failed to download PDF"),
      );
    } finally {
      setDownloadingId(null);
    }
  };

  if (!applicationId) return null;

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-black/20 p-6 shadow-sm animate-pulse">
        <div className="h-6 w-56 bg-gray-200 dark:bg-white/10 rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="h-16 bg-gray-100 dark:bg-white/5 rounded-lg" />
          <div className="h-16 bg-gray-100 dark:bg-white/5 rounded-lg" />
          <div className="h-16 bg-gray-100 dark:bg-white/5 rounded-lg" />
          <div className="h-16 bg-gray-100 dark:bg-white/5 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-black/20 p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#ff8904]" />
          <h3 className="text-base font-semibold text-dashboard-text dark:text-white">
            {t("proofOfEnrollment.title", "Proof of Enrolment")}
          </h3>
          {issuedDocs.length > 0 ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#ff8904]/10 text-[#ff8904] dark:bg-[#ff8904]/20 border border-[#ff8904]/30">
              {issuedDocs.length}{" "}
              {t("proofOfEnrollment.issuedCountLabel", "issued")}
            </span>
          ) : null}
        </div>
      </div>

      {issuedDocs.length > 0 ? (
        <div className="space-y-4">
          {issuedDocs.map((doc) => (
            <div
              key={doc._id}
              className="rounded-lg border border-gray-100 dark:border-white/10 bg-gray-50/30 dark:bg-white/[0.02] p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {doc.document_id ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#ff8904]/10 text-[#ff8904] dark:bg-[#ff8904]/20 border border-[#ff8904]/30 font-mono">
                      {doc.document_id}
                    </span>
                  ) : null}
                  {doc.year_of_study ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-white/10 text-dashboard-text dark:text-white">
                      {doc.year_of_study}
                    </span>
                  ) : null}
                  <StatusBadge status={doc.status} />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={viewingId === doc._id}
                    onClick={() => handleView(doc)}
                    className="gap-1.5"
                  >
                    <Eye className="h-4 w-4" />
                    {t("common.view", "View")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={downloadingId === doc._id}
                    onClick={() => handleDownload(doc)}
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" />
                    {t("common.download", "Download")}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                <div className="rounded-lg border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 p-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {t("proofOfEnrollment.documentId", "Document ID")}
                  </p>
                  <p className="font-semibold text-dashboard-text dark:text-white text-sm mt-0.5 font-mono truncate">
                    {doc.document_id || "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 p-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {t("proofOfEnrollment.studyYear", "Year")}
                  </p>
                  <p className="font-semibold text-dashboard-text dark:text-white text-sm mt-0.5 truncate">
                    {doc.year_of_study || "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 p-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {t("proofOfEnrollment.academicYear", "Academic year")}
                  </p>
                  <p className="font-semibold text-dashboard-text dark:text-white text-sm mt-0.5 truncate">
                    {doc.academic_year || "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 p-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {t("proofOfEnrollment.issuedAt", "Issued")}
                  </p>
                  <p className="font-semibold text-dashboard-text dark:text-white text-sm mt-0.5">
                    {formatDate(doc.issued_at)}
                  </p>
                </div>
              </div>

              {doc.programme_name ? (
                <p className="text-sm text-muted-foreground">
                  {doc.programme_name}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 px-4 space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center text-muted-foreground">
            <FileText className="h-6 w-6" />
          </div>
          <h4 className="text-base font-semibold text-dashboard-text dark:text-white">
            {t(
              "proofOfEnrollment.noDocumentIssued",
              "No proof of enrolment issued yet",
            )}
          </h4>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {t(
              "proofOfEnrollment.noDocumentDesc",
              "This student does not currently have an issued proof of enrolment for this enrolment.",
            )}
          </p>
        </div>
      )}

      {previous.length > 0 ? (
        <div className="border-t border-gray-100 dark:border-white/10 pt-4 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t(
              "proofOfEnrollment.previousDocuments",
              "Previous documents",
            )}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {previous.map((doc) => (
              <div
                key={doc._id}
                className="flex items-center gap-3 rounded-lg border border-gray-100 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 p-3"
              >
                <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-[#ff8904]/10 text-[#ff8904] flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-dashboard-text dark:text-white font-mono truncate">
                      {doc.document_id || "—"}
                    </p>
                    <StatusBadge status={doc.status} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {[
                      formatDate(doc.issued_at),
                      doc.year_of_study,
                      doc.academic_year,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ProofOfEnrollmentDocumentTab;
