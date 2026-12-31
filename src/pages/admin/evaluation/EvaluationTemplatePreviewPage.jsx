import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe,
  RotateCcw,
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
import { LoadingState, ErrorMessage } from "@/components/common";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import { useEvaluationTemplate } from "@/store/useEvaluationStore";
import PdfDocumentEmbed from "@/components/evaluation/PdfDocumentEmbed";
import SecureTemplateImage from "@/components/evaluation/SecureTemplateImage";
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
} from "@/utils/evaluationPreviewRules";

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

export default function EvaluationTemplatePreviewPage() {
  const { id } = useParams({ strict: false });
  const navigate = useNavigate();
  const { updateBreadcrumbs } = useBreadcrumb();
  const { data, isLoading, error, refetch } = useEvaluationTemplate(id);
  const template = data?.data;

  const [stepIdx, setStepIdx] = useState(0);
  const [lang, setLang] = useState("en");
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    if (template?.default_language) setLang(template.default_language);
  }, [template?.default_language]);

  useEffect(() => {
    if (!template) return;
    updateBreadcrumbs([
      {
        label: "Evaluation Templates",
        path: "/admin/examination/evaluation-templates",
        navigable: true,
      },
      {
        label: `${template.name} (v${template.version})`,
        path: `/admin/examination/evaluation-templates/${id}`,
        navigable: true,
      },
      { label: "Preview", path: "", navigable: false },
    ]);
    return () => updateBreadcrumbs([]);
  }, [template, id, updateBreadcrumbs]);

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

  const setFieldValue = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const toggleMultiValue = (key, optVal) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[key]) ? prev[key] : [];
      return {
        ...prev,
        [key]: current.includes(optVal)
          ? current.filter((v) => v !== optVal)
          : [...current, optVal],
      };
    });
  };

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
      return (
        <div key={field.id || field.key} className="flex justify-center">
          {field.media_url ? (
            <SecureTemplateImage
              fileUrl={field.media_url}
              alt={label}
              className="rounded-md max-w-xl w-full h-auto"
            />
          ) : (
            <div className="w-full rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
              {label || "Image"} (no image uploaded yet)
            </div>
          )}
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
      return (
        <div key={field.id || field.key} className="space-y-1.5">
          <Label className="text-sm font-medium">{label}</Label>
          {field.media_url ? (
            <div className="aspect-video max-w-2xl rounded-lg overflow-hidden border bg-black">
              <iframe
                src={field.media_url}
                title={label}
                className="w-full h-full border-0"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="rounded-md border border-dashed p-4 text-xs text-muted-foreground">
              Video embed URL not configured yet.
            </div>
          )}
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
          {field.include_in_student_view && (
            <Badge variant="outline" className="text-[10px] py-0 px-1.5">
              Student visible
            </Badge>
          )}
          {field.prefill_source && (
            <Badge
              variant="outline"
              className="text-[10px] py-0 px-1.5 bg-[#ff8904]/10 text-[#ff8904] border-[#ff8904]/25"
            >
              Auto-filled (Read-only in exam)
            </Badge>
          )}
        </div>

        {field.type === "full_name" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <Input
              placeholder="First Name"
              value={val?.first_name || ""}
              onChange={(e) =>
                setFieldValue(field.key, { ...val, first_name: e.target.value })
              }
            />
            <Input
              placeholder="Last Name"
              value={val?.last_name || ""}
              onChange={(e) =>
                setFieldValue(field.key, { ...val, last_name: e.target.value })
              }
            />
          </div>
        )}

        {(field.type === "text" || field.type === "email") && (
          <Input
            type={field.type === "email" ? "email" : "text"}
            value={val ?? ""}
            readOnly={field.readonly}
            onChange={(e) => setFieldValue(field.key, e.target.value)}
            className="max-w-xl"
          />
        )}

        {field.type === "date" && (
          <Input
            type="date"
            value={val ?? ""}
            onChange={(e) => setFieldValue(field.key, e.target.value)}
            className="max-w-xs"
          />
        )}

        {field.type === "number" && (
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              type="number"
              min={field.validation?.min ?? undefined}
              max={field.validation?.max ?? undefined}
              step={field.validation?.step ?? "any"}
              value={val ?? ""}
              onChange={(e) => setFieldValue(field.key, e.target.value)}
              className="max-w-xs"
            />
            {hasGradeScale && (
              <ClassificationBadge value={val} track={matchingTrack} />
            )}
          </div>
        )}

        {field.type === "textarea" && (
          <Textarea
            rows={4}
            value={val ?? ""}
            onChange={(e) => setFieldValue(field.key, e.target.value)}
          />
        )}

        {field.type === "dropdown" && (
          <SearchableSelect
            className="max-w-md"
            value={val ? String(val) : ""}
            placeholder="Select an option"
            searchPlaceholder="Search..."
            items={(field.options || []).map((opt) => ({
              _id: opt.value,
              name: getLocalizedText(
                template,
                lang,
                `field.${field.key}.option.${opt.value}`,
                opt.label
              ),
              classification: opt.classification || "",
              searchText: opt.classification || "",
            }))}
            onChange={(v) => setFieldValue(field.key, v)}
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
                className="flex items-center gap-2 text-sm cursor-pointer rounded-md border px-3.5 py-2 hover:bg-muted/40"
              >
                <input
                  type="radio"
                  name={`preview_${field.key}`}
                  checked={val === opt.value}
                  onChange={() => setFieldValue(field.key, opt.value)}
                />
                {getLocalizedText(
                  template,
                  lang,
                  `field.${field.key}.option.${opt.value}`,
                  opt.label
                )}
              </label>
            ))}
          </div>
        )}

        {field.type === "checkbox" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-64 overflow-y-auto rounded-lg border p-3 bg-muted/10">
            {(field.options || []).map((opt) => {
              const checked = Array.isArray(val) && val.includes(opt.value);
              return (
                <label
                  key={opt.id || opt.value}
                  className="flex items-start gap-2.5 text-sm cursor-pointer py-1"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleMultiValue(field.key, opt.value)}
                  />
                  <span>
                    {getLocalizedText(
                      template,
                      lang,
                      `field.${field.key}.option.${opt.value}`,
                      opt.label
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {field.type === "multi_select" && (() => {
          const items = (field.options || []).map((opt) => ({
            _id: opt.value,
            name: getLocalizedText(
              template,
              lang,
              `field.${field.key}.option.${opt.value}`,
              opt.label
            ),
          }));
          const selectedIds = new Set(Array.isArray(val) ? val : []);
          const selectedItems = items.filter((item) => selectedIds.has(item._id));
          return (
            <SearchableMultiSelect
              items={items}
              selected={selectedItems}
              wrapItems
              placeholder="Select options..."
              searchPlaceholder="Search options..."
              onChange={(nextItems) =>
                setFieldValue(
                  field.key,
                  nextItems.map((i) => i._id)
                )
              }
            />
          );
        })()}

        {field.type === "confirmation" && (
          <label className="flex items-start gap-2.5 text-sm cursor-pointer rounded-lg border p-3.5 bg-muted/20">
            <Checkbox
              checked={Boolean(val)}
              onCheckedChange={(c) => setFieldValue(field.key, Boolean(c))}
            />
            <span>{label}</span>
          </label>
        )}

        {field.type === "signature" && (
          <div className="rounded-lg border border-dashed bg-muted/20 h-24 flex items-center justify-center text-xs text-muted-foreground max-w-md">
            Signature Pad (active in Teacher Evaluation — Phase 2)
          </div>
        )}

        {field.type === "calculated" && (
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              value={
                field.mirror_of
                  ? mirroredValues[field.key] || "—"
                  : val ?? "(Calculated automatically in Phase 3)"
              }
              readOnly={field.readonly || Boolean(field.mirror_of)}
              onChange={(e) => setFieldValue(field.key, e.target.value)}
              className="max-w-md bg-muted/30"
            />
            {hasGradeScale && !field.mirror_of && (
              <ClassificationBadge value={val} track={matchingTrack} />
            )}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return <LoadingState text="Loading template preview..." fullHeight />;
  }

  if (error || !template) {
    return (
      <div className="p-6">
        <ErrorMessage
          message={error?.message || "Failed to load template preview"}
          onRetry={refetch}
          variant="card"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-4 pb-16">
      {/* Header Banner Card (matches MarkingSchemePage.jsx) */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              {template.uid && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ff8904]/10 text-[#ff8904] border border-[#ff8904]/20">
                  {template.uid}
                </span>
              )}
              <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">
                {template.name}
              </h1>
              <Badge variant="outline">v{template.version}</Badge>
              <Badge variant="secondary">Preview Mode</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Interactive preview — test conditional rules, logos, PDF
              guidelines, and translations. Nothing is saved.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <Select value={lang} onValueChange={setLang}>
                <SelectTrigger className="w-36 h-9 text-xs bg-sidebar border-sidebar-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(template.supported_languages || ["en", "nl", "fr", "de"]).map(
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
              onClick={() => {
                setAnswers({});
                setStepIdx(0);
              }}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Reset
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                navigate({
                  to: "/admin/examination/evaluation-templates/$id",
                  params: { id },
                })
              }
            >
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Builder
            </Button>
          </div>
        </div>
      </div>

      {/* Dynamic Branding Logos */}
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

      {/* Step Navigation Tabs */}
      {steps.length > 0 && (
        <div className="border-b border-gray-200 dark:border-gray-700 flex gap-6 overflow-x-auto">
          {steps.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`py-2.5 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                idx === stepIdx
                  ? "border-[#ff8904] text-[#ff8904]"
                  : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
              }`}
            >
              {idx + 1}.{" "}
              {getLocalizedText(template, lang, `step.${s.key}.title`, s.title)}
            </button>
          ))}
        </div>
      )}

      {/* Step Sections */}
      {currentStep ? (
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
      ) : (
        <div className="bg-card border border-border rounded-xl p-10 text-center text-sm text-muted-foreground">
          Add a step in the builder to preview this template.
        </div>
      )}

      {/* Bottom Stepper Navigation Bar */}
      <div className="sticky bottom-4 bg-card/95 backdrop-blur border border-border rounded-xl px-5 py-3 shadow-sm flex items-center justify-between gap-4">
        <Button
          type="button"
          variant="outline"
          disabled={stepIdx === 0}
          onClick={() => {
            setStepIdx((i) => Math.max(0, i - 1));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <span className="text-xs font-medium text-muted-foreground">
          Step {steps.length ? stepIdx + 1 : 0} of {steps.length}
        </span>
        <Button
          type="button"
          disabled={stepIdx >= steps.length - 1}
          onClick={() => {
            setStepIdx((i) => Math.min(steps.length - 1, i + 1));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
