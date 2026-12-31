import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/api/uploadApi";

/**
 * Reusable upload button calling existing POST /upload (S3).
 * Pass `onSelectFile` for deferred upload (stage locally and upload on Save/Submit).
 */
export default function FileUploadControl({
  accept = "image/png,image/jpeg,application/pdf",
  label = "Upload file",
  currentName = "",
  pendingName = "",
  disabled = false,
  onSelectFile,
  onUploaded,
  onClear,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (onSelectFile) {
      onSelectFile(file);
      return;
    }

    setUploading(true);
    try {
      const res = await uploadFile(file);
      const data = res?.data || {};
      onUploaded?.({
        file_key: data.key || "",
        file_url: data.file_url || "",
        file_name: data.file_name || file.name,
        mime_type: data.mime_type || file.type,
        file_size: data.file_size || file.size,
      });
      toast.success("File uploaded successfully");
    } catch (err) {
      toast.error(err?.message || "File upload failed");
    } finally {
      setUploading(false);
    }
  };

  const displayName = pendingName || currentName;
  const isPending = Boolean(pendingName);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled || uploading}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5 mr-1.5" />
        )}
        {uploading ? "Uploading..." : label}
      </Button>
      {displayName && (
        <span
          className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md max-w-[320px] ${
            isPending
              ? "bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800"
              : "bg-muted"
          }`}
        >
          <span className="truncate">{displayName}</span>
          {isPending && (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              · Pending save
            </span>
          )}
          {onClear && !disabled && (
            <button
              type="button"
              onClick={onClear}
              className="text-muted-foreground hover:text-destructive shrink-0"
              aria-label="Remove file"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </span>
      )}
    </div>
  );
}

