import { useRef, useState } from "react";
import { Eraser, Loader2, PenTool, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/api/uploadApi";
import SecureTemplateImage from "@/components/evaluation/SecureTemplateImage";

/**
 * Zero-dependency HTML5 canvas signature pad.
 * Exports PNG and uploads via existing POST /upload (S3).
 */
export default function SignaturePad({ value, readOnly = false, onChange }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fileKey =
    value && typeof value === "object" ? value.file_key : "";
  const fileUrl =
    typeof value === "string"
      ? value
      : value && typeof value === "object"
        ? value.file_url
        : "";
  const hasSavedSignature = Boolean(fileKey || fileUrl);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    if (readOnly) return;
    drawingRef.current = true;
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#111827";
  };

  const moveDraw = (e) => {
    if (!drawingRef.current || readOnly) return;
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasInk(true);
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  };

  const saveCanvasSignature = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) return;
    setUploading(true);
    try {
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Could not generate signature image");
      const file = new File([blob], `signature_${Date.now()}.png`, {
        type: "image/png",
      });
      const res = await uploadFile(file);
      const data = res?.data || {};
      onChange?.({
        file_key: data.key || "",
        file_url: data.file_url || "",
        signed_at: new Date().toISOString(),
      });
      toast.success("Signature saved");
    } catch (err) {
      toast.error(err?.message || "Failed to save signature");
    } finally {
      setUploading(false);
    }
  };

  if (hasSavedSignature) {
    return (
      <div className="space-y-2 max-w-md">
        <div className="rounded-lg border bg-white p-3">
          <SecureTemplateImage
            fileUrl={fileKey || fileUrl}
            alt="Signature"
            className="h-20 w-auto object-contain"
          />
        </div>
        {!readOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange?.(null)}
          >
            <Eraser className="h-3.5 w-3.5 mr-1.5" />
            Replace Signature
          </Button>
        )}
      </div>
    );
  }

  if (readOnly) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/20 h-20 flex items-center justify-center text-xs text-muted-foreground max-w-md">
        No signature provided
      </div>
    );
  }

  return (
    <div className="space-y-2 max-w-md">
      <div className="rounded-lg border bg-white overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          width={480}
          height={150}
          className="w-full h-32 cursor-crosshair block"
          onMouseDown={startDraw}
          onMouseMove={moveDraw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={moveDraw}
          onTouchEnd={endDraw}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
          <PenTool className="h-3 w-3" />
          Sign inside the box, then click Save
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasInk || uploading}
            onClick={clearCanvas}
          >
            <Eraser className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!hasInk || uploading}
            onClick={saveCanvasSignature}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5 mr-1" />
            )}
            Save Signature
          </Button>
        </div>
      </div>
    </div>
  );
}
