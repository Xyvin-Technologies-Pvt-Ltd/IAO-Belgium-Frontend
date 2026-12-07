import { useEffect, useState } from "react";
import { Download, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import moment from "moment-timezone";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  getConfirmationOfAttendanceHtml,
  getConfirmationOfAttendancePdf,
} from "@/api/confirmationOfAttendanceApi";
import {
  useIssueConfirmationOfAttendanceByPlanning,
  useRevokeConfirmationOfAttendance,
  useUpdateConfirmationOfAttendanceDetails,
} from "@/store/useConfirmationOfAttendanceStore";

export function CoaPreviewModal({ doc, open, onClose }) {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open || !doc?._id) return;
    let cancelled = false;
    setLoading(true);
    setHtml("");
    getConfirmationOfAttendanceHtml(doc._id)
      .then((res) => {
        if (!cancelled) setHtml(res);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err?.message || "Failed to load preview");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, doc?._id]);

  const handleDownloadPdf = async () => {
    if (!doc?._id) return;
    setDownloading(true);
    try {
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
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader className="flex-row items-center justify-between space-y-0 pr-6">
          <div>
            <DialogTitle>
              Confirmation of Attendance — {doc?.document_id}
            </DialogTitle>
            <DialogDescription>
              {doc?.full_name} · {doc?.module_name}
            </DialogDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadPdf}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-1.5" />
            )}
            Download PDF
          </Button>
        </DialogHeader>
        <div className="flex-1 min-h-0 border rounded-md bg-muted/30 overflow-hidden">
          {loading ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Loading document...
            </div>
          ) : (
            <iframe
              title="COA Preview"
              srcDoc={html}
              className="w-full h-full bg-white"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function buildEditFormState(doc) {
  return {
    full_name: doc?.full_name || "",
    student_number: doc?.student_number || "",
    academic_year: doc?.academic_year || "",
    year_of_study: doc?.year_of_study || "",
    module_name: doc?.module_name || "",
    course_location: doc?.course_location || "",
    date_and_time_text: Array.isArray(doc?.date_and_time_lines)
      ? doc.date_and_time_lines.join("\n")
      : "",
    teaching_units_label: doc?.teaching_units_label || "",
    place_of_issue: doc?.place_of_issue || "",
    has_fkf_logo: Boolean(doc?.has_fkf_logo),
    issued_at: doc?.issued_at
      ? moment.tz(doc.issued_at, "Europe/Brussels").format("YYYY-MM-DD")
      : "",
  };
}

export function CoaEditDetailsModal({ doc, open, onClose }) {
  const updateMutation = useUpdateConfirmationOfAttendanceDetails();
  const [form, setForm] = useState(() => buildEditFormState(doc));

  const submitEdit = (reissue = false) => {
    if (!doc?._id) return;
    const date_and_time_lines = form.date_and_time_text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      full_name: form.full_name.trim(),
      student_number: form.student_number.trim(),
      academic_year: form.academic_year.trim(),
      year_of_study: form.year_of_study.trim(),
      module_name: form.module_name.trim(),
      course_location: form.course_location.trim(),
      date_and_time_lines,
      teaching_units_label: form.teaching_units_label.trim() || null,
      has_teaching_units: Boolean(form.teaching_units_label.trim()),
      place_of_issue: form.place_of_issue.trim() || null,
      has_place_of_issue: Boolean(form.place_of_issue.trim()),
      has_fkf_logo: Boolean(form.has_fkf_logo),
      ...(form.issued_at ? { issued_at: new Date(form.issued_at).toISOString() } : {}),
      reissue,
    };

    updateMutation.mutate(
      { id: doc._id, payload },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Details — {doc?.document_id}</DialogTitle>
          <DialogDescription>
            Correct any snapshot fields (e.g. module title, location, or dates).
            Changes are preserved when reissuing.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Full name</Label>
            <Input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Student number</Label>
            <Input
              value={form.student_number}
              onChange={(e) =>
                setForm({ ...form, student_number: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Module / Course name</Label>
            <Input
              value={form.module_name}
              onChange={(e) =>
                setForm({ ...form, module_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Academic year</Label>
            <Input
              value={form.academic_year}
              onChange={(e) =>
                setForm({ ...form, academic_year: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Year of study</Label>
            <Input
              value={form.year_of_study}
              onChange={(e) =>
                setForm({ ...form, year_of_study: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Date of issue</Label>
            <Input
              type="date"
              value={form.issued_at}
              onChange={(e) => setForm({ ...form, issued_at: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Place of issue (leave blank to omit)</Label>
            <Input
              value={form.place_of_issue}
              onChange={(e) =>
                setForm({ ...form, place_of_issue: e.target.value })
              }
              placeholder="e.g. Ghent, Belgium"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Teaching units / hours (FR & DE row; blank to omit)</Label>
            <Input
              value={form.teaching_units_label}
              onChange={(e) =>
                setForm({ ...form, teaching_units_label: e.target.value })
              }
              placeholder="e.g. 36 UE or 19 Heures 30 Minutes"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Course location (one line per row)</Label>
            <Textarea
              rows={3}
              value={form.course_location}
              onChange={(e) =>
                setForm({ ...form, course_location: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Date and time lines (one line per session/day)</Label>
            <Textarea
              rows={3}
              value={form.date_and_time_text}
              onChange={(e) =>
                setForm({ ...form, date_and_time_text: e.target.value })
              }
            />
          </div>
          <div className="flex items-center justify-between sm:col-span-2 border rounded-md p-3">
            <div>
              <Label className="font-medium">
                Fachkursförderung (FKF) ESF Logo
              </Label>
              <p className="text-xs text-muted-foreground">
                Include the Baden-Württemberg / EU co-funding logo on this certificate.
              </p>
            </div>
            <Switch
              checked={form.has_fkf_logo}
              onCheckedChange={(checked) =>
                setForm({ ...form, has_fkf_logo: checked })
              }
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            disabled={updateMutation.isPending}
            onClick={() => submitEdit(false)}
          >
            Save Only
          </Button>
          <Button
            disabled={updateMutation.isPending}
            onClick={() => submitEdit(true)}
          >
            {updateMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            )}
            <Printer className="h-4 w-4 mr-1.5" />
            Save & Reissue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CoaRevokeModal({ doc, open, onClose }) {
  const [reason, setReason] = useState("");
  const revokeMutation = useRevokeConfirmationOfAttendance();

  const handleConfirm = () => {
    if (!doc?._id) return;
    revokeMutation.mutate(
      { id: doc._id, reason: reason.trim() },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Revoke Certificate — {doc?.document_id}</DialogTitle>
          <DialogDescription>
            This revokes {doc?.full_name}&apos;s Confirmation of Attendance for{" "}
            {doc?.module_name}. It will no longer appear in their Student Portal.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5 py-2">
          <Label>Reason (optional)</Label>
          <Textarea
            rows={3}
            placeholder="Reason for revocation..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={revokeMutation.isPending}
            onClick={handleConfirm}
          >
            Revoke Certificate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CoaIssueByPlanningModal({ open, onClose }) {
  const [planningId, setPlanningId] = useState("");
  const [force, setForce] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [result, setResult] = useState(null);

  const mutation = useIssueConfirmationOfAttendanceByPlanning();

  const handleRun = () => {
    const trimmed = planningId.trim();
    if (!trimmed) return;
    setResult(null);
    mutation.mutate(
      {
        planning_id: trimmed,
        force,
        send_email: sendEmail,
      },
      {
        onSuccess: (res) => {
          setResult(res?.data || null);
        },
      },
    );
  };

  const isValidObjectId = /^[a-f\d]{24}$/i.test(planningId.trim());

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Test / Issue by Planning ID</DialogTitle>
          <DialogDescription>
            Paste a Planning ObjectId to run COA issuance for all approved students
            enrolled in that planning.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Planning ID</Label>
            <Input
              placeholder="24-character Mongo Planning ObjectId"
              value={planningId}
              onChange={(e) => setPlanningId(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between border rounded-md p-3">
            <div>
              <Label className="font-medium">
                Force issue (bypass checks for testing)
              </Label>
              <p className="text-xs text-muted-foreground">
                Ignore module end date, attendance, and payment checks.
              </p>
            </div>
            <Switch checked={force} onCheckedChange={setForce} />
          </div>

          <div className="flex items-center justify-between border rounded-md p-3">
            <div>
              <Label className="font-medium">Send email notification</Label>
              <p className="text-xs text-muted-foreground">
                Queue COA email for each newly issued certificate.
              </p>
            </div>
            <Switch checked={sendEmail} onCheckedChange={setSendEmail} />
          </div>

          {result && (
            <div className="border rounded-md p-3 bg-muted/40 space-y-2 text-xs">
              <div className="font-semibold">
                Candidates: {result.total_candidates} · Issued:{" "}
                {result.issued_count} · Already Issued:{" "}
                {result.already_issued_count} · Skipped: {result.skipped_count}
              </div>
              {Array.isArray(result.results) && result.results.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1 divide-y divide-border/60">
                  {result.results.map((r, idx) => (
                    <div
                      key={`${r.application_id}-${idx}`}
                      className="pt-1 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono truncate">
                        {r.application_id}
                      </span>
                      <span className="shrink-0">
                        {r.status === "issued"
                          ? `Issued (${r.document_id})`
                          : r.status === "already_issued"
                          ? `Already Issued (${r.document_id || "-"})`
                          : `Skipped: ${r.error || r.reason_code || "-"}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            disabled={!isValidObjectId || mutation.isPending}
            onClick={handleRun}
          >
            {mutation.isPending && (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            )}
            Run Issue by Planning
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
