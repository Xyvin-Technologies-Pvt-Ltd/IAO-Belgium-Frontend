import { useState } from "react";
import { Loader2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useRevokeCertificateOfParticipation,
  useUpdateCertificateOfParticipationDetails,
} from "@/store/useCertificateOfParticipationStore";

function buildEditFormState(doc) {
  return {
    full_name: doc?.full_name || "",
    pam_name: doc?.pam_name || "",
    module_name: doc?.module_name || "",
    dates_label: doc?.dates_label || "",
    hours_label: doc?.hours_label || "",
    teaching_team_text: Array.isArray(doc?.teaching_team_lines)
      ? doc.teaching_team_lines.join("\n")
      : "",
    place_of_issue: doc?.place_of_issue || "",
    issued_at: doc?.issued_at
      ? moment.tz(doc.issued_at, "Europe/Brussels").format("YYYY-MM-DD")
      : "",
  };
}

export function CopEditDetailsModal({ doc, open, onClose }) {
  const updateMutation = useUpdateCertificateOfParticipationDetails();
  const [form, setForm] = useState(() => buildEditFormState(doc));

  const submitEdit = (reissue = false) => {
    if (!doc?._id) return;
    const teaching_team_lines = form.teaching_team_text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      full_name: form.full_name.trim(),
      pam_name: form.pam_name.trim(),
      module_name: form.module_name.trim(),
      dates_label: form.dates_label.trim(),
      hours_label: form.hours_label.trim(),
      teaching_team_lines,
      place_of_issue: form.place_of_issue.trim() || null,
      ...(form.issued_at
        ? { issued_at: new Date(form.issued_at).toISOString() }
        : {}),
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
            Correct any snapshot fields (e.g. PAM name, dates, contact hours, or
            teaching team). Changes are preserved when reissuing.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Student full name</Label>
            <Input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>PAM Name</Label>
            <Input
              value={form.pam_name}
              onChange={(e) => setForm({ ...form, pam_name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Module Name</Label>
            <Input
              value={form.module_name}
              onChange={(e) =>
                setForm({ ...form, module_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Dates</Label>
            <Input
              placeholder="16, 17 and 18 November 2026"
              value={form.dates_label}
              onChange={(e) =>
                setForm({ ...form, dates_label: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Contact hours</Label>
            <Input
              placeholder="19,5 contact hours"
              value={form.hours_label}
              onChange={(e) =>
                setForm({ ...form, hours_label: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Issued in (city, leave blank to omit)</Label>
            <Input
              value={form.place_of_issue}
              onChange={(e) =>
                setForm({ ...form, place_of_issue: e.target.value })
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
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Teaching team (one teacher + qualifications per line)</Label>
            <Textarea
              rows={3}
              value={form.teaching_team_text}
              onChange={(e) =>
                setForm({ ...form, teaching_team_text: e.target.value })
              }
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            disabled={updateMutation.isPending}
            onClick={() => submitEdit(false)}
          >
            {updateMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            Save Only
          </Button>
          <Button
            disabled={updateMutation.isPending}
            onClick={() => submitEdit(true)}
          >
            {updateMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            Save & Reissue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CopRevokeModal({ doc, open, onClose }) {
  const revokeMutation = useRevokeCertificateOfParticipation();
  const [reason, setReason] = useState("");

  const handleRevoke = () => {
    if (!doc?._id || !reason.trim()) return;
    revokeMutation.mutate(
      { id: doc._id, reason: reason.trim() },
      {
        onSuccess: () => {
          setReason("");
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Revoke Certificate — {doc?.document_id}
          </DialogTitle>
          <DialogDescription>
            Revoking hides this certificate from the student profile. Provide a
            reason for audit history.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label>Revocation reason</Label>
          <Textarea
            rows={3}
            placeholder="e.g. Incorrect PAM name, attendance corrected..."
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
            disabled={!reason.trim() || revokeMutation.isPending}
            onClick={handleRevoke}
          >
            {revokeMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            Revoke Certificate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
