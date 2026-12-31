import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import RichTextEditor from "@/components/ui/RichTextEditor";
import FileUploadControl from "@/components/evaluation/FileUploadControl";
import SecureTemplateImage from "@/components/evaluation/SecureTemplateImage";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";

const FIELD_TYPE_OPTIONS = [
  { value: "text", label: "Short Text" },
  { value: "textarea", label: "Long Text / Remarks" },
  { value: "number", label: "Number / Score" },
  { value: "email", label: "Email" },
  { value: "date", label: "Date" },
  { value: "full_name", label: "Full Name (First + Last)" },
  { value: "dropdown", label: "Dropdown Select" },
  { value: "radio", label: "Radio Buttons" },
  { value: "checkbox", label: "Checkboxes (Multi)" },
  { value: "multi_select", label: "Multi-Select Feedback List" },
  { value: "signature", label: "Signature Pad" },
  { value: "confirmation", label: "Confirmation Checkbox" },
  { value: "instruction", label: "Instruction / Notice Box" },
  { value: "divider", label: "Divider Line" },
  { value: "image", label: "Image / Banner" },
  { value: "video_embed", label: "YouTube Video" },
  { value: "pdf_embed", label: "PDF Documents" },
  { value: "calculated", label: "Calculated Grade / Summary" },
];

const FIELD_TYPE_LABEL = Object.fromEntries(
  FIELD_TYPE_OPTIONS.map((o) => [o.value, o.label])
);

const CHOICE_TYPES = new Set(["dropdown", "radio", "checkbox", "multi_select"]);
const INPUT_TYPES = new Set([
  "text",
  "textarea",
  "number",
  "email",
  "date",
  "full_name",
]);
const NOTE_TYPES = new Set(["number", "dropdown", "radio", "calculated"]);

const PREFILL_OPTIONS = [
  { value: "__none__", label: "Manual entry (none)" },
  { value: "exam_date", label: "Exam Date" },
  { value: "student_name", label: "Student Name" },
  { value: "student_full_name", label: "Student Full Name" },
  { value: "exam_location", label: "Exam Location" },
  { value: "program_year", label: "Program / Year" },
  { value: "attempt", label: "Attempt (1st / 2nd)" },
  { value: "examiner_name", label: "Examiner Name" },
  { value: "examiner_email", label: "Examiner Email" },
];

const makeId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const moveItem = (list, idx, dir) => {
  const target = idx + dir;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  [copy[idx], copy[target]] = [copy[target], copy[idx]];
  return copy.map((item, i) => ({ ...item, sequence: i }));
};

export default function BuilderStructureTab({
  template,
  onChange,
  readOnly,
  pendingFiles = {},
  onStageFile,
  onClearStagedFile,
}) {
  const [selectedStepIdx, setSelectedStepIdx] = useState(0);
  const [expandedFieldId, setExpandedFieldId] = useState(null);

  const steps = template.steps || [];
  const stepIdx = Math.min(selectedStepIdx, Math.max(steps.length - 1, 0));
  const currentStep = steps[stepIdx];

  const updateSteps = (nextSteps) =>
    onChange({
      ...template,
      steps: nextSteps.map((s, i) => ({ ...s, sequence: i })),
    });

  const addStep = () => {
    const nextNum = steps.length + 1;
    const newStep = {
      id: makeId("step"),
      key: `step_${nextNum}_${Math.random().toString(36).slice(2, 5)}`,
      title: `Step ${nextNum}`,
      instructions: "",
      sequence: steps.length,
      sections: [
        {
          id: makeId("sec"),
          key: `sec_${nextNum}_1_${Math.random().toString(36).slice(2, 5)}`,
          title: "New Section",
          instructions: "",
          sequence: 0,
          fields: [],
        },
      ],
    };
    updateSteps([...steps, newStep]);
    setSelectedStepIdx(steps.length);
  };

  const updateStep = (idx, patch) =>
    updateSteps(steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

  const deleteStep = (idx) => {
    const next = steps.filter((_, i) => i !== idx);
    updateSteps(next);
    setSelectedStepIdx(Math.max(0, idx - 1));
  };

  const addSection = () => {
    if (!currentStep) return;
    const secs = currentStep.sections || [];
    updateStep(stepIdx, {
      sections: [
        ...secs,
        {
          id: makeId("sec"),
          key: `sec_${Date.now().toString(36)}`,
          title: `Section ${secs.length + 1}`,
          instructions: "",
          sequence: secs.length,
          fields: [],
        },
      ],
    });
  };

  const updateSection = (secIdx, patch) =>
    updateStep(stepIdx, {
      sections: currentStep.sections.map((sec, i) =>
        i === secIdx ? { ...sec, ...patch } : sec
      ),
    });

  const deleteSection = (secIdx) =>
    updateStep(stepIdx, {
      sections: currentStep.sections.filter((_, i) => i !== secIdx),
    });

  const addField = (secIdx) => {
    const sec = currentStep.sections[secIdx];
    const id = makeId("f");
    const newField = {
      id,
      key: `field_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      type: "text",
      label: "New Field",
      description: "",
      rich_content: "",
      required: false,
      readonly: false,
      hidden_by_default: false,
      allow_manual_override: false,
      include_in_student_view: false,
      options: [],
      documents: [],
      tone: "info",
      sequence: (sec.fields || []).length,
    };
    updateSection(secIdx, { fields: [...(sec.fields || []), newField] });
    setExpandedFieldId(id);
  };

  const handleFieldTypeChange = (secIdx, fIdx, field, nextType) => {
    const patch = { type: nextType };
    if (CHOICE_TYPES.has(nextType) && !(field.options || []).length) {
      patch.options = [
        {
          id: makeId("opt"),
          value: "Option 1",
          label: "Option 1",
          sequence: 0,
        },
      ];
    }
    if (nextType === "pdf_embed" && !(field.documents || []).length) {
      patch.documents = [
        {
          id: makeId("doc"),
          title: "Document Title",
          file_url: "",
        },
      ];
    }
    if (nextType === "instruction" && !field.rich_content) {
      patch.rich_content = "<p>Instruction text</p>";
    }
    if (nextType === "divider") {
      patch.label = "";
    }
    if (nextType === "calculated") {
      patch.readonly = true;
    }
    updateField(secIdx, fIdx, patch);
  };

  const updateField = (secIdx, fIdx, patch) => {
    const sec = currentStep.sections[secIdx];
    updateSection(secIdx, {
      fields: sec.fields.map((f, i) => (i === fIdx ? { ...f, ...patch } : f)),
    });
  };

  const deleteField = (secIdx, fIdx) => {
    const sec = currentStep.sections[secIdx];
    const target = sec.fields[fIdx];
    if (target?.id) onClearStagedFile?.(`field:${target.id}`);
    (target?.documents || []).forEach((doc) => {
      if (doc?.id) onClearStagedFile?.(`doc:${doc.id}`);
    });
    updateSection(secIdx, {
      fields: sec.fields.filter((_, i) => i !== fIdx),
    });
  };

  const renderFieldSettings = (field, secIdx, fIdx) => {
    const t = field.type;
    if (t === "divider") {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-muted-foreground">
            Visual separator line between fields.
          </p>
          <SearchableSelect
            className="w-48"
            triggerClassName="h-8"
            disabled={readOnly}
            value={field.type}
            items={FIELD_TYPE_OPTIONS.map((ft) => ({
              _id: ft.value,
              name: ft.label,
            }))}
            onChange={(v) => handleFieldTypeChange(secIdx, fIdx, field, v)}
          />
        </div>
      );
    }

    const showDescription = NOTE_TYPES.has(t) && !field.grading_role;
    const showPrefill = INPUT_TYPES.has(t) || t === "dropdown" || t === "radio";
    const showRequired =
      INPUT_TYPES.has(t) ||
      CHOICE_TYPES.has(t) ||
      t === "signature" ||
      t === "confirmation";
    const showAllowOverride = t === "calculated";
    const showStudentVisible =
      t !== "video_embed" && t !== "signature" && t !== "confirmation";

    return (
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">
              {t === "confirmation" ? "Confirmation Text" : "Label"}
            </Label>
            <Input
              disabled={readOnly}
              value={field.label || ""}
              onChange={(e) =>
                updateField(secIdx, fIdx, { label: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Field Type</Label>
            <SearchableSelect
              disabled={readOnly}
              value={field.type}
              items={FIELD_TYPE_OPTIONS.map((ft) => ({
                _id: ft.value,
                name: ft.label,
              }))}
              onChange={(v) =>
                handleFieldTypeChange(secIdx, fIdx, field, v)
              }
            />
          </div>
        </div>

        {showPrefill && (
          <div className="max-w-xs space-y-1">
            <Label className="text-xs">Auto-fill from Exam</Label>
            <SearchableSelect
              disabled={readOnly}
              value={field.prefill_source || "__none__"}
              items={PREFILL_OPTIONS.map((p) => ({
                _id: p.value,
                name: p.label,
              }))}
              onChange={(v) =>
                updateField(secIdx, fIdx, {
                  prefill_source: v === "__none__" ? null : v,
                })
              }
            />
          </div>
        )}

        {showDescription && (
          <div className="space-y-1">
            <Label className="text-xs">Info Tooltip (optional)</Label>
            <Input
              disabled={readOnly}
              placeholder="Short note shown in an (i) tooltip beside the label"
              value={field.description || ""}
              onChange={(e) =>
                updateField(secIdx, fIdx, { description: e.target.value })
              }
            />
          </div>
        )}

        {t === "instruction" && (
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center gap-3">
              <Label className="text-xs">Box Style</Label>
              <Select
                disabled={readOnly}
                value={field.tone || "info"}
                onValueChange={(v) => updateField(secIdx, fIdx, { tone: v })}
              >
                <SelectTrigger className="w-40 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="neutral">Plain</SelectItem>
                  <SelectItem value="info">Info (Blue)</SelectItem>
                  <SelectItem value="warning">Note (Amber)</SelectItem>
                  <SelectItem value="danger">Safety Alert (Red)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {!readOnly ? (
              <RichTextEditor
                value={field.rich_content || ""}
                onChange={(val) =>
                  updateField(secIdx, fIdx, { rich_content: val })
                }
              />
            ) : (
              <div
                className="prose prose-sm max-w-none p-3 border rounded bg-card"
                dangerouslySetInnerHTML={{
                  __html: field.rich_content || "",
                }}
              />
            )}
          </div>
        )}

        {t === "image" && (() => {
          const slotKey = `field:${field.id}`;
          const pending = pendingFiles[slotKey];
          const previewSrc = pending?.previewUrl || field.media_url;
          return (
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-xs font-semibold">Image</Label>
              {previewSrc && (
                <div className="rounded-md border p-2 bg-muted/20 inline-block">
                  <SecureTemplateImage
                    fileUrl={previewSrc}
                    alt={field.label || "Image preview"}
                    className="max-h-28 w-auto object-contain rounded"
                  />
                </div>
              )}
              <FileUploadControl
                accept="image/png,image/jpeg,image/jpg"
                label="Upload Image"
                currentName={field.media_url ? field.label || "Image uploaded" : ""}
                pendingName={pending?.fileName || ""}
                disabled={readOnly}
                onSelectFile={(file) => onStageFile?.(slotKey, file)}
                onClear={() => {
                  if (pending) {
                    onClearStagedFile?.(slotKey);
                  } else {
                    updateField(secIdx, fIdx, { media_url: "" });
                  }
                }}
              />
            </div>
          );
        })()}

        {t === "video_embed" && (
          <div className="space-y-1 pt-2 border-t">
            <Label className="text-xs font-semibold">YouTube Video Link</Label>
            <Input
              disabled={readOnly}
              placeholder="https://www.youtube.com/embed/..."
              value={field.media_url || ""}
              onChange={(e) =>
                updateField(secIdx, fIdx, { media_url: e.target.value })
              }
            />
          </div>
        )}

        {t === "pdf_embed" && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                PDF Documents
              </Label>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() =>
                    updateField(secIdx, fIdx, {
                      documents: [
                        ...(field.documents || []),
                        {
                          id: makeId("doc"),
                          title: "Document Title",
                          file_url: "",
                        },
                      ],
                    })
                  }
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add PDF
                </Button>
              )}
            </div>
            {(field.documents || []).map((doc, dIdx) => (
              <div
                key={doc.id || dIdx}
                className="p-3 rounded-lg border bg-card space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Input
                    disabled={readOnly}
                    placeholder="Document title (e.g., Grading system BNU)"
                    value={doc.title || ""}
                    onChange={(e) => {
                      const docs = [...(field.documents || [])];
                      docs[dIdx] = { ...doc, title: e.target.value };
                      updateField(secIdx, fIdx, { documents: docs });
                    }}
                    className="h-8"
                  />
                  {!readOnly && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive shrink-0"
                      onClick={() => {
                        if (doc?.id) onClearStagedFile?.(`doc:${doc.id}`);
                        updateField(secIdx, fIdx, {
                          documents: (field.documents || []).filter(
                            (_, i) => i !== dIdx
                          ),
                        });
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <FileUploadControl
                  accept="application/pdf"
                  label="Upload PDF"
                  currentName={doc.file_url ? doc.title || "PDF uploaded" : ""}
                  pendingName={pendingFiles[`doc:${doc.id}`]?.fileName || ""}
                  disabled={readOnly}
                  onSelectFile={(file) => onStageFile?.(`doc:${doc.id}`, file)}
                  onClear={() => {
                    if (pendingFiles[`doc:${doc.id}`]) {
                      onClearStagedFile?.(`doc:${doc.id}`);
                    } else {
                      const docs = [...(field.documents || [])];
                      docs[dIdx] = { ...doc, file_url: "" };
                      updateField(secIdx, fIdx, { documents: docs });
                    }
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {CHOICE_TYPES.has(t) && (
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">
                Options ({(field.options || []).length})
              </Label>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() =>
                    updateField(secIdx, fIdx, {
                      options: [
                        ...(field.options || []),
                        {
                          id: makeId("opt"),
                          value: `Option ${(field.options || []).length + 1}`,
                          label: `Option ${(field.options || []).length + 1}`,
                          numeric_value: null,
                          classification: "",
                          is_fail_trigger: false,
                          sequence: (field.options || []).length,
                        },
                      ],
                    })
                  }
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Option
                </Button>
              )}
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {(field.options || []).map((opt, oIdx) => (
                <div key={opt.id || oIdx} className="flex items-center gap-2">
                  <Input
                    disabled={readOnly}
                    placeholder="Option text"
                    value={opt.label || ""}
                    onChange={(e) => {
                      const opts = [...(field.options || [])];
                      opts[oIdx] = {
                        ...opt,
                        label: e.target.value,
                        value: e.target.value,
                      };
                      updateField(secIdx, fIdx, { options: opts });
                    }}
                    className="h-8"
                  />
                  {!readOnly && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive shrink-0"
                      onClick={() =>
                        updateField(secIdx, fIdx, {
                          options: (field.options || []).filter(
                            (_, i) => i !== oIdx
                          ),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-5 pt-2 border-t">
          {showRequired && (
            <label className="flex items-center gap-2">
              <Switch
                disabled={readOnly}
                checked={Boolean(field.required)}
                onCheckedChange={(c) =>
                  updateField(secIdx, fIdx, { required: c })
                }
              />
              Required
            </label>
          )}
          {showAllowOverride && (
            <label className="flex items-center gap-2">
              <Switch
                disabled={readOnly}
                checked={Boolean(field.allow_manual_override)}
                onCheckedChange={(c) =>
                  updateField(secIdx, fIdx, { allow_manual_override: c })
                }
              />
              Allow examiner adjustment
            </label>
          )}
          <label className="flex items-center gap-2">
            <Switch
              disabled={readOnly}
              checked={Boolean(field.hidden_by_default)}
              onCheckedChange={(c) =>
                updateField(secIdx, fIdx, { hidden_by_default: c })
              }
            />
            Show only under a condition
          </label>
          {showStudentVisible && (
            <label className="flex items-center gap-2">
              <Switch
                disabled={readOnly}
                checked={Boolean(field.include_in_student_view)}
                onCheckedChange={(c) =>
                  updateField(secIdx, fIdx, { include_in_student_view: c })
                }
              />
              Show to student (after approval)
            </label>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left rail: Steps */}
      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Steps ({steps.length})</h3>
          {!readOnly && (
            <Button type="button" size="sm" variant="outline" onClick={addStep}>
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Step
            </Button>
          )}
        </div>
        <div className="space-y-2">
          {steps.map((s, idx) => (
            <div
              key={s.id}
              onClick={() => setSelectedStepIdx(idx)}
              className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                idx === stepIdx
                  ? "border-[#ff8904] bg-[#ff8904]/5"
                  : "border-border bg-card hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold truncate">
                  {idx + 1}. {s.title || "Untitled Step"}
                </span>
                {!readOnly && (
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={idx === 0}
                      onClick={() => {
                        updateSteps(moveItem(steps, idx, -1));
                        setSelectedStepIdx(Math.max(0, idx - 1));
                      }}
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={idx === steps.length - 1}
                      onClick={() => {
                        updateSteps(moveItem(steps, idx, 1));
                        setSelectedStepIdx(Math.min(steps.length - 1, idx + 1));
                      }}
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-destructive"
                      disabled={steps.length <= 1}
                      onClick={() => deleteStep(idx)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {(s.sections || []).length} sections ·{" "}
                {(s.sections || []).reduce(
                  (sum, sec) => sum + (sec.fields || []).length,
                  0
                )}{" "}
                fields
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Right pane: Current Step Title, Sections & Fields */}
      <div className="lg:col-span-9 space-y-4">
        {!currentStep ? (
          <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            Add a step to start designing your evaluation form.
          </div>
        ) : (
          <>
            <div className="rounded-xl border bg-card p-5 shadow-xs space-y-1.5">
              <Label className="text-xs">Step Title</Label>
              {readOnly ? (
                <p className="text-base font-semibold text-foreground">
                  {currentStep.title}
                </p>
              ) : (
                <Input
                  value={currentStep.title || ""}
                  onChange={(e) =>
                    updateStep(stepIdx, { title: e.target.value })
                  }
                />
              )}
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Sections in &ldquo;{currentStep.title}&rdquo;
              </h3>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addSection}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Section
                </Button>
              )}
            </div>

            {(currentStep.sections || []).map((sec, secIdx) => (
              <div
                key={sec.id}
                className="rounded-xl border bg-card overflow-hidden shadow-xs"
              >
                <div className="bg-muted/30 px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <Badge variant="outline" className="shrink-0">
                      Section {secIdx + 1}
                    </Badge>
                    {readOnly ? (
                      <span className="text-sm font-semibold text-foreground">
                        {sec.title || `Section ${secIdx + 1}`}
                      </span>
                    ) : (
                      <Input
                        value={sec.title || ""}
                        onChange={(e) =>
                          updateSection(secIdx, { title: e.target.value })
                        }
                        placeholder="Section title"
                        className="h-8 text-sm font-medium bg-background"
                      />
                    )}
                  </div>
                  {!readOnly && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={secIdx === 0}
                        onClick={() =>
                          updateStep(stepIdx, {
                            sections: moveItem(
                              currentStep.sections,
                              secIdx,
                              -1
                            ),
                          })
                        }
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={secIdx === currentStep.sections.length - 1}
                        onClick={() =>
                          updateStep(stepIdx, {
                            sections: moveItem(currentStep.sections, secIdx, 1),
                          })
                        }
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deleteSection(secIdx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-2.5">
                  {(sec.fields || []).map((field, fIdx) => {
                    const isExpanded = expandedFieldId === field.id;
                    return (
                      <div
                        key={field.id}
                        className="rounded-lg border bg-background overflow-hidden"
                      >
                        <div
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-muted/30"
                          onClick={() =>
                            setExpandedFieldId(isExpanded ? null : field.id)
                          }
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Badge
                              variant="secondary"
                              className="text-[10px] shrink-0"
                            >
                              {FIELD_TYPE_LABEL[field.type] || field.type}
                            </Badge>
                            <span className="text-sm font-medium truncate">
                              {field.label ||
                                (field.type === "divider"
                                  ? "Divider line"
                                  : "Untitled field")}
                            </span>
                            {field.required && (
                              <span className="text-destructive text-xs">
                                *
                              </span>
                            )}
                            {field.include_in_student_view && (
                              <Badge
                                variant="outline"
                                className="text-[10px] py-0"
                              >
                                Student visible
                              </Badge>
                            )}
                            {field.hidden_by_default && (
                              <Badge
                                variant="outline"
                                className="text-[10px] py-0"
                              >
                                Conditional
                              </Badge>
                            )}
                          </div>
                          {!readOnly && (
                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                disabled={fIdx === 0}
                                onClick={() =>
                                  updateSection(secIdx, {
                                    fields: moveItem(sec.fields, fIdx, -1),
                                  })
                                }
                              >
                                <ChevronUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                disabled={fIdx === sec.fields.length - 1}
                                onClick={() =>
                                  updateSection(secIdx, {
                                    fields: moveItem(sec.fields, fIdx, 1),
                                  })
                                }
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                onClick={() => deleteField(secIdx, fIdx)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="p-4 border-t bg-muted/10">
                            {renderFieldSettings(field, secIdx, fIdx)}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!readOnly && (
                    <div className="pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-full border-dashed"
                        onClick={() => addField(secIdx)}
                      >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Add Field
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
