import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  History,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Send,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PdfDocumentEmbed from "@/components/evaluation/PdfDocumentEmbed";
import SecureTemplateImage from "@/components/evaluation/SecureTemplateImage";
import SignaturePad from "@/components/evaluation/SignaturePad";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import SearchableMultiSelect from "@/components/ui/forms/SearchableMultiSelect";
import {
  ClassificationBadge,
  FieldInfoTooltip,
  findMatchingTrack,
  GradeScaleInfo,
} from "@/components/evaluation/GradeScaleInfo";
import {
  computePreviewFieldState,
  evaluateConditionGroup,
  getLocalizedText,
  isValueFilled,
} from "@/utils/evaluationPreviewRules";
import { formatTZ } from "@/utils/dateUtils";

const LANG_LABELS = {
  en: "English",
  nl: "Nederlands",
  fr: "Français",
  de: "Deutsch",
};

const TONE_CLASSES = {
  neutral: "bg-muted/40 border-border text-foreground",
  info: "bg-blue-50 border-blue-200 text-blue-950 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-100",
  warning:
    "bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/30 dark:border-amber-900 dark:text-amber-100",
  danger:
    "bg-red-50 border-red-200 text-red-950 dark:bg-red-950/30 dark:border-red-900 dark:text-red-100",
};

const NON_INPUT_TYPES = new Set([
  "instruction",
  "divider",
  "image",
  "video_embed",
  "pdf_embed",
]);

function formatDiffValue(val) {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (Array.isArray(val)) return val.length ? val.join(", ") : "—";
  if (typeof val === "object") {
    if (val.file_key || val.file_url) return "Signature image";
    return Object.values(val).filter(Boolean).join(" ") || "—";
  }
  return String(val);
}

export default function EvaluationFormRunner({
  template,
  answers,
  onChangeAnswer,
  prefilledKeys = [],
  stepIdx,
  onStepChange,
  lang,
  onLangChange,
  readOnly = false,
  status = "draft",
  revision = 1,
  lastEditedBy = null,
  lastEditedAt = null,
  collaborators = [],
  assignedTeachers = [],
  currentUserId = null,
  history = [],
  staleConflict = null,
  onReloadLatest,
  onSaveDraft,
  onConfirm,
  onSubmit,
  isSaving = false,
  isConfirming = false,
  isSubmitting = false,
}) {
  const [stepErrors, setStepErrors] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const lockedPrefillSet = useMemo(() => new Set(prefilledKeys), [prefilledKeys]);
  const steps = template?.steps || [];
  const currentStep = steps[Math.min(stepIdx, Math.max(steps.length - 1, 0))];

  const { visibleMap, requiredMap, mirroredValues } = useMemo(
    () => computePreviewFieldState(template, answers),
    [template, answers]
  );

  const visibleLogos = useMemo(() => {
    if (!template?.branding?.show_header_logos) return [];
    return (template?.branding?.logos || []).filter(
      (logo) => logo.file_url && evaluateConditionGroup(logo.show_when, answers)
    );
  }, [template, answers]);

  const myConfirmed = useMemo(() => {
    if (!currentUserId) return false;
    return collaborators.some(
      (c) =>
        String(c.user?._id || c.user) === String(currentUserId) &&
        Boolean(c.confirmed_at)
    );
  }, [collaborators, currentUserId]);

  const requireAllConfirm = Boolean(
    template?.collaboration?.require_all_examiners_confirm
  );

  const validateStep = (idx) => {
    const step = steps[idx];
    if (!step) return [];
    const errs = [];
    for (const sec of step.sections || []) {
      for (const field of sec.fields || []) {
        if (NON_INPUT_TYPES.has(field.type) || field.mirror_of) continue;
        if (!visibleMap[field.key]) continue;
        if (!requiredMap[field.key]) continue;
        // Phase 3 computes calculated grades automatically
        if (
          field.type === "calculated" &&
          (field.readonly || field.grading_role === "final_calculated")
        ) {
          continue;
        }
        if (!isValueFilled(answers[field.key])) {
          errs.push(`"${field.label || field.key}" is required.`);
        }
      }
    }
    return errs;
  };

  const handleNext = () => {
    if (!readOnly) {
      const errs = validateStep(stepIdx);
      if (errs.length > 0) {
        setStepErrors(errs);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    setStepErrors([]);
    onStepChange(Math.min(steps.length - 1, stepIdx + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAttemptSubmit = () => {
    const allErrs = steps.flatMap((_s, idx) => validateStep(idx));
    if (allErrs.length > 0) {
      setStepErrors(allErrs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setStepErrors([]);
    onSubmit?.();
  };

  const toggleMultiValue = (key, optVal) => {
    const current = Array.isArray(answers[key]) ? answers[key] : [];
    onChangeAnswer(
      key,
      current.includes(optVal)
        ? current.filter((v) => v !== optVal)
        : [...current, optVal]
    );
  };

  const getOptionLabel = (field, opt) =>
    getLocalizedText(
      template,
      lang,
      `field.${field.key}.option.${opt.value}`,
      opt.label
    );

  const renderField = (field) => {
    if (!visibleMap[field.key]) return null;
    const label = getLocalizedText(
      template,
      lang,
      `field.${field.key}.label`,
      field.label
    );
    const description = getLocalizedText(
      template,
      lang,
      `field.${field.key}.description`,
      field.description
    );
    const isReq = requiredMap[field.key];
    const isLockedPrefill = lockedPrefillSet.has(field.key);
    const fieldReadOnly = readOnly || Boolean(field.readonly) || isLockedPrefill;
    const val = answers[field.key];
    const matchingTrack = findMatchingTrack(template, field);
    const hasGradeScale = Boolean(
      matchingTrack?.classification_bands?.length
    );

    if (field.type === "divider") {
      return <hr key={field.id || field.key} className="border-border my-4" />;
    }

    if (field.type === "instruction") {
      return (
        <div
          key={field.id || field.key}
          className={`rounded-lg border p-4 text-sm ${
            TONE_CLASSES[field.tone] || TONE_CLASSES.neutral
          }`}
        >
          <div
            className="prose prose-sm dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{
              __html:
                getLocalizedText(
                  template,
                  lang,
                  `field.${field.key}.rich_content`,
                  field.rich_content
                ) || `<p>${label}</p>`,
            }}
          />
        </div>
      );
    }

    if (field.type === "image") {
      if (!field.media_url) return null;
      return (
        <div key={field.id || field.key} className="flex justify-center">
          <SecureTemplateImage
            fileUrl={field.media_url}
            alt={label}
            className="rounded-md max-w-xl w-full h-auto"
          />
        </div>
      );
    }

    if (field.type === "pdf_embed") {
      return (
        <div key={field.id || field.key} className="space-y-2">
          {label && <Label className="text-sm font-semibold">{label}</Label>}
          <PdfDocumentEmbed documents={field.documents || []} />
        </div>
      );
    }

    if (field.type === "video_embed") {
      if (!field.media_url) return null;
      return (
        <div key={field.id || field.key} className="space-y-1.5">
          <Label className="text-sm font-medium">{label}</Label>
          <div className="aspect-video max-w-2xl rounded-lg overflow-hidden border bg-black">
            <iframe
              src={field.media_url}
              title={label}
              className="w-full h-full border-0"
              allowFullScreen
            />
          </div>
        </div>
      );
    }

    return (
      <div key={field.id || field.key} className="space-y-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <Label className="text-sm font-medium">
            {label || field.key}
            {isReq && <span className="text-destructive ml-1">*</span>}
          </Label>
          {hasGradeScale ? (
            <GradeScaleInfo
              bands={matchingTrack.classification_bands}
              mode={matchingTrack.input_mode}
            />
          ) : (
            description && <FieldInfoTooltip text={description} />
          )}
          {isLockedPrefill && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              <Lock className="h-2.5 w-2.5" />
              Auto-filled
            </span>
          )}
        </div>

        {field.type === "full_name" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <Input
              readOnly={fieldReadOnly}
              className={fieldReadOnly ? "bg-muted/40" : ""}
              value={val?.first_name || ""}
              onChange={(e) =>
                onChangeAnswer(field.key, { ...val, first_name: e.target.value })
              }
            />
            <Input
              readOnly={fieldReadOnly}
              className={fieldReadOnly ? "bg-muted/40" : ""}
              value={val?.last_name || ""}
              onChange={(e) =>
                onChangeAnswer(field.key, { ...val, last_name: e.target.value })
              }
            />
          </div>
        )}

        {(field.type === "text" || field.type === "email") && (
          <Input
            type={field.type === "email" ? "email" : "text"}
            readOnly={fieldReadOnly}
            className={`max-w-xl ${fieldReadOnly ? "bg-muted/40" : ""}`}
            value={val ?? ""}
            onChange={(e) => onChangeAnswer(field.key, e.target.value)}
          />
        )}

        {field.type === "date" && (
          <Input
            type="date"
            readOnly={fieldReadOnly}
            disabled={fieldReadOnly}
            className={`max-w-xs ${fieldReadOnly ? "bg-muted/40" : ""}`}
            value={val ?? ""}
            onChange={(e) => onChangeAnswer(field.key, e.target.value)}
          />
        )}

        {field.type === "number" && (
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              type="number"
              readOnly={fieldReadOnly}
              min={field.validation?.min ?? undefined}
              max={field.validation?.max ?? undefined}
              step={field.validation?.step ?? "any"}
              className={`max-w-xs ${fieldReadOnly ? "bg-muted/40" : ""}`}
              value={val ?? ""}
              onChange={(e) => onChangeAnswer(field.key, e.target.value)}
            />
            {hasGradeScale && (
              <ClassificationBadge value={val} track={matchingTrack} />
            )}
          </div>
        )}

        {field.type === "textarea" && (
          <Textarea
            rows={4}
            readOnly={fieldReadOnly}
            className={fieldReadOnly ? "bg-muted/40" : ""}
            value={val ?? ""}
            onChange={(e) => onChangeAnswer(field.key, e.target.value)}
          />
        )}

        {field.type === "dropdown" && (
          <SearchableSelect
            className="max-w-md"
            disabled={fieldReadOnly}
            value={val ? String(val) : ""}
            placeholder="Select an option"
            searchPlaceholder="Search..."
            triggerClassName={fieldReadOnly ? "bg-muted/40" : undefined}
            items={(field.options || []).map((opt) => ({
              _id: opt.value,
              name: getOptionLabel(field, opt),
              classification: opt.classification || "",
              searchText: opt.classification || "",
            }))}
            onChange={(v) => onChangeAnswer(field.key, v)}
            renderItem={(item) => (
              <span className="flex items-center gap-2">
                <span>{item.name}</span>
                {item.classification && (
                  <span className="text-xs text-muted-foreground">
                    · {item.classification}
                  </span>
                )}
              </span>
            )}
          />
        )}

        {field.type === "radio" && (
          <div className="flex flex-wrap gap-3 pt-1">
            {(field.options || []).map((opt) => (
              <label
                key={opt.id || opt.value}
                className={`flex items-center gap-2 text-sm rounded-md border px-3.5 py-2 ${
                  fieldReadOnly
                    ? "bg-muted/30 cursor-default opacity-80"
                    : "cursor-pointer hover:bg-muted/40"
                }`}
              >
                <input
                  type="radio"
                  disabled={fieldReadOnly}
                  name={`eval_${field.key}`}
                  checked={val === opt.value}
                  onChange={() => onChangeAnswer(field.key, opt.value)}
                />
                {getOptionLabel(field, opt)}
              </label>
            ))}
          </div>
        )}

        {field.type === "checkbox" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 rounded-lg border p-3 bg-muted/10">
            {(field.options || []).map((opt) => {
              const checked = Array.isArray(val) && val.includes(opt.value);
              return (
                <label
                  key={opt.id || opt.value}
                  className={`flex items-start gap-2.5 text-sm py-1 ${
                    fieldReadOnly ? "cursor-default" : "cursor-pointer"
                  }`}
                >
                  <Checkbox
                    disabled={fieldReadOnly}
                    checked={checked}
                    onCheckedChange={() =>
                      !fieldReadOnly && toggleMultiValue(field.key, opt.value)
                    }
                  />
                  <span>{getOptionLabel(field, opt)}</span>
                </label>
              );
            })}
          </div>
        )}

        {field.type === "multi_select" && (() => {
          const items = (field.options || []).map((opt) => ({
            _id: opt.value,
            name: getOptionLabel(field, opt),
          }));
          const selectedIds = new Set(Array.isArray(val) ? val : []);
          const selectedItems = items.filter((item) => selectedIds.has(item._id));
          return (
            <SearchableMultiSelect
              disabled={fieldReadOnly}
              items={items}
              selected={selectedItems}
              wrapItems
              placeholder="Select options..."
              searchPlaceholder="Search options..."
              onChange={(nextItems) =>
                onChangeAnswer(
                  field.key,
                  nextItems.map((i) => i._id)
                )
              }
            />
          );
        })()}

        {field.type === "confirmation" && (
          <label
            className={`flex items-start gap-2.5 text-sm rounded-lg border p-3.5 bg-muted/20 ${
              fieldReadOnly ? "cursor-default" : "cursor-pointer"
            }`}
          >
            <Checkbox
              disabled={fieldReadOnly}
              checked={Boolean(val)}
              onCheckedChange={(c) =>
                !fieldReadOnly && onChangeAnswer(field.key, Boolean(c))
              }
            />
            <span>{label}</span>
          </label>
        )}

        {field.type === "signature" && (
          <SignaturePad
            value={val}
            readOnly={fieldReadOnly}
            onChange={(sig) => onChangeAnswer(field.key, sig)}
          />
        )}

        {field.type === "calculated" && (
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              value={
                field.mirror_of
                  ? mirroredValues[field.key] || "—"
                  : val ?? "(Auto-calculated in Phase 3)"
              }
              readOnly={fieldReadOnly || Boolean(field.mirror_of)}
              onChange={(e) => onChangeAnswer(field.key, e.target.value)}
              className={`max-w-md ${
                fieldReadOnly || field.mirror_of ? "bg-muted/30" : ""
              }`}
            />
            {hasGradeScale && !field.mirror_of && (
              <ClassificationBadge value={val} track={matchingTrack} />
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Collaboration Sync Bar */}
      <div className="bg-card border border-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Users className="h-4 w-4 text-[#ff8904]" />
            Shared Evaluation
          </span>
          <Badge variant="outline">Rev {revision}</Badge>
          {lastEditedBy && (
            <span className="text-muted-foreground">
              Last edited by{" "}
              <strong className="text-foreground">
                {`${lastEditedBy.first_name || ""} ${lastEditedBy.last_name || ""}`.trim() ||
                  lastEditedBy.email}
              </strong>
              {lastEditedAt
                ? ` · ${formatTZ(lastEditedAt, "DD-MM-YYYY HH:mm")}`
                : ""}
            </span>
          )}
          {assignedTeachers.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {assignedTeachers.map((t) => {
                const confirmed = collaborators.some(
                  (c) =>
                    String(c.user?._id || c.user) === String(t._id) &&
                    Boolean(c.confirmed_at)
                );
                return (
                  <Badge
                    key={t._id}
                    variant={confirmed ? "default" : "outline"}
                    className={`text-[10px] ${
                      confirmed
                        ? "bg-emerald-100 text-emerald-800 border-0 dark:bg-emerald-900/30 dark:text-emerald-300"
                        : ""
                    }`}
                  >
                    {confirmed && <CheckCircle2 className="h-3 w-3 mr-1" />}
                    {`${t.first_name || ""} ${t.last_name || ""}`.trim()}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
            <Select value={lang} onValueChange={onLangChange}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(template?.supported_languages || ["en", "nl", "fr", "de"]).map(
                  (code) => (
                    <SelectItem key={code} value={code}>
                      {LANG_LABELS[code] || code.toUpperCase()}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setHistoryOpen(true)}
          >
            <History className="h-3.5 w-3.5 mr-1" />
            History ({history.length})
          </Button>
        </div>
      </div>

      {/* Co-examiner Conflict / Remote Update Banner */}
      {staleConflict && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-950 dark:text-amber-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{staleConflict}</span>
          </div>
          {onReloadLatest && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onReloadLatest}
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Reload Latest Changes
            </Button>
          )}
        </div>
      )}

      {/* Submitted Banner */}
      {status === "submitted" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 p-4 flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            This evaluation has been <strong>submitted for backoffice approval</strong>.
            It is read-only and will not be visible to the student until
            approved and published by backoffice.
          </span>
        </div>
      )}

      {/* Validation Errors */}
      {stepErrors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 p-4 text-sm text-red-900 dark:text-red-200 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Please complete the required fields:
          </p>
          <ul className="list-disc pl-5 text-xs space-y-0.5">
            {stepErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Header Branding Logos */}
      {visibleLogos.length > 0 && (
        <div className="bg-card border border-border rounded-xl px-6 py-4 flex items-center justify-between gap-4 shadow-xs">
          {visibleLogos.map((logo) => (
            <SecureTemplateImage
              key={logo.id}
              fileUrl={logo.file_url}
              alt={logo.label}
              className="h-14 w-auto object-contain"
            />
          ))}
        </div>
      )}

      {/* Stepper Tabs */}
      {steps.length > 0 && (
        <div className="border-b border-gray-200 dark:border-gray-700 flex gap-6 overflow-x-auto">
          {steps.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              onClick={() => {
                setStepErrors([]);
                onStepChange(idx);
              }}
              className={`py-2.5 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                idx === stepIdx
                  ? "border-[#ff8904] text-[#ff8904]"
                  : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white"
              }`}
            >
              {idx + 1}.{" "}
              {getLocalizedText(template, lang, `step.${s.key}.title`, s.title)}
            </button>
          ))}
        </div>
      )}

      {/* Current Step Sections */}
      {currentStep && (
        <div className="space-y-5">
          {(currentStep.sections || []).map((sec) => (
            <div
              key={sec.id || sec.key}
              className="bg-card border border-border rounded-xl p-6 shadow-xs space-y-5"
            >
              {sec.title && (
                <div className="border-b border-border pb-3">
                  <h2 className="text-base font-semibold text-foreground">
                    {getLocalizedText(
                      template,
                      lang,
                      `section.${sec.key}.title`,
                      sec.title
                    )}
                  </h2>
                </div>
              )}
              <div className="space-y-5">
                {(sec.fields || []).map(renderField)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sticky Footer Action Bar */}
      <div className="sticky bottom-4 bg-card/95 backdrop-blur border border-border rounded-xl px-5 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={stepIdx === 0}
          onClick={() => {
            setStepErrors([]);
            onStepChange(Math.max(0, stepIdx - 1));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || isSubmitting}
              onClick={onSaveDraft}
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1.5" />
              )}
              Save Draft
            </Button>
          )}
          {!readOnly && requireAllConfirm && !myConfirmed && onConfirm && (
            <Button
              type="button"
              variant="outline"
              disabled={isConfirming}
              onClick={onConfirm}
            >
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
              Confirm My Sign-Off
            </Button>
          )}
          {stepIdx < steps.length - 1 ? (
            <Button type="button" onClick={handleNext}>
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            !readOnly && (
              <Button
                type="button"
                disabled={isSubmitting || isSaving}
                onClick={handleAttemptSubmit}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-1.5" />
                )}
                Submit for Approval
              </Button>
            )
          )}
        </div>
      </div>

      {/* Change History Modal */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Evaluation Change History</DialogTitle>
          </DialogHeader>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No activity recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {[...history].reverse().map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border p-3.5 text-xs space-y-2 bg-muted/10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {String(entry.action || "").replace("_", " ")}
                      </Badge>
                      <span className="font-semibold">
                        {entry.actor_name || "Examiner"}
                      </span>
                      <span className="text-muted-foreground">
                        (Rev {entry.revision})
                      </span>
                    </div>
                    <span className="text-muted-foreground">
                      {entry.at ? formatTZ(entry.at, "DD-MM-YYYY HH:mm") : ""}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="text-muted-foreground">{entry.note}</p>
                  )}
                  {(entry.changes || []).length > 0 && (
                    <div className="space-y-1 pt-1 border-t">
                      {entry.changes.map((ch, cIdx) => (
                        <div key={cIdx} className="flex flex-wrap gap-1.5">
                          <span className="font-medium text-foreground">
                            {ch.label}:
                          </span>
                          <span className="text-muted-foreground line-through">
                            {formatDiffValue(ch.from)}
                          </span>
                          <span>→</span>
                          <span className="text-foreground font-medium">
                            {formatDiffValue(ch.to)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
