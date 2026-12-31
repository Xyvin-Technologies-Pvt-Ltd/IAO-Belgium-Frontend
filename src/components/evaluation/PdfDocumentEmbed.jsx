import { useMemo, useState } from "react";
import { Worker, Viewer } from "@react-pdf-viewer/core";
import { defaultLayoutPlugin } from "@react-pdf-viewer/default-layout";
import { ExternalLink, FileText, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildSecureFileStreamUrl,
  getSecureFileStreamHeaders,
  openSecureFile,
} from "@/utils/secureFile";
import "@react-pdf-viewer/core/lib/styles/index.css";
import "@react-pdf-viewer/default-layout/lib/styles/index.css";

const PDF_WORKER_URL =
  "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

function SinglePdfViewer({ doc }) {
  const [expanded, setExpanded] = useState(false);
  const fileRef = doc.file_url || doc.file_key || "";
  const isExternalHttp = Boolean(fileRef && /^https?:\/\//i.test(fileRef));
  const streamUrl = isExternalHttp ? fileRef : buildSecureFileStreamUrl(fileRef);
  const headers = useMemo(
    () => (isExternalHttp ? undefined : getSecureFileStreamHeaders()),
    [isExternalHttp]
  );

  const layoutPlugin = defaultLayoutPlugin({
    sidebarTabs: (defaultTabs) => defaultTabs.slice(0, 2),
  });
  const modalLayoutPlugin = defaultLayoutPlugin({
    sidebarTabs: (defaultTabs) => defaultTabs.slice(0, 2),
  });

  if (!fileRef) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground bg-muted/20">
        <FileText className="h-6 w-6 mx-auto mb-2 opacity-60" />
        <p className="font-medium text-foreground">
          {doc.title || "PDF Document"}
        </p>
        <p className="text-xs mt-1">No PDF file uploaded yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b bg-muted/30">
        <p className="text-sm font-semibold truncate min-w-0">
          {doc.title || "Document"}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => setExpanded(true)}
          >
            <Maximize2 className="h-3.5 w-3.5 mr-1" />
            Expand
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() =>
              isExternalHttp
                ? window.open(fileRef, "_blank", "noopener,noreferrer")
                : openSecureFile(fileRef, doc.title || "document.pdf")
            }
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1" />
            Open
          </Button>
        </div>
      </div>

      <div className="w-full h-[480px] overflow-hidden bg-muted/20">
        <Worker workerUrl={PDF_WORKER_URL}>
          <Viewer
            key={streamUrl}
            fileUrl={streamUrl}
            httpHeaders={headers}
            plugins={[layoutPlugin]}
          />
        </Worker>
      </div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-5xl w-[95vw] h-[90vh] flex flex-col p-4">
          <DialogHeader>
            <DialogTitle>{doc.title || "PDF Viewer"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden border rounded-md mt-2">
            <Worker workerUrl={PDF_WORKER_URL}>
              <Viewer
                key={`modal-${streamUrl}`}
                fileUrl={streamUrl}
                httpHeaders={headers}
                plugins={[modalLayoutPlugin]}
              />
            </Worker>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PdfDocumentEmbed({ documents = [] }) {
  if (!documents.length) return null;
  return (
    <div className="space-y-4">
      {documents.map((doc, idx) => (
        <SinglePdfViewer key={doc.id || idx} doc={doc} />
      ))}
    </div>
  );
}
