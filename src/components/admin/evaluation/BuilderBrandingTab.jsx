import { useRef } from "react";
import { ImageIcon, Plus, Trash2, Upload, X } from "lucide-react";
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
import SecureTemplateImage from "@/components/evaluation/SecureTemplateImage";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import { collectAllFields } from "@/utils/evaluationPreviewRules";

function LogoCard({
  logo,
  idx,
  pending,
  allFields,
  readOnly,
  onUpdate,
  onRemove,
  onStageFile,
  onClearStagedFile,
}) {
  const inputRef = useRef(null);
  const slotKey = `logo:${logo.id}`;
  const previewSrc = pending?.previewUrl || logo.file_url;
  const cond = logo.show_when?.conditions?.[0];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onStageFile?.(slotKey, file);
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col">
      {/* Card Header */}
      <div className="px-4 py-2.5 bg-muted/30 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="outline" className="capitalize text-[10px] shrink-0">
            {logo.alignment || "left"}
          </Badge>
          <span className="text-sm font-semibold text-foreground truncate">
            {logo.label || `Logo ${idx + 1}`}
          </span>
          {pending && (
            <Badge className="bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 text-[10px] shrink-0">
              Pending save
            </Badge>
          )}
        </div>
        {!readOnly && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
            onClick={onRemove}
            aria-label="Delete logo"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 space-y-4 flex-1">
        <div className="flex items-start gap-4">
          {/* Fixed Logo Preview Box */}
          <div
            className={`w-28 h-20 rounded-lg border shrink-0 flex items-center justify-center overflow-hidden ${
              previewSrc
                ? "bg-white border-border"
                : "bg-muted/20 border-dashed border-border"
            }`}
          >
            {previewSrc ? (
              <SecureTemplateImage
                fileUrl={previewSrc}
                alt={logo.label || "Logo"}
                className="max-h-full max-w-full object-contain p-1.5"
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-muted-foreground">
                <ImageIcon className="h-5 w-5 opacity-50" />
                <span className="text-[10px]">No logo</span>
              </div>
            )}
          </div>

          {/* Fields & Upload Actions */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Logo Name</Label>
                <Input
                  disabled={readOnly}
                  value={logo.label || ""}
                  onChange={(e) => onUpdate({ label: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Position</Label>
                <Select
                  disabled={readOnly}
                  value={logo.alignment || "left"}
                  onValueChange={(v) => onUpdate({ alignment: v })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {!readOnly && (
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => inputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  {previewSrc ? "Replace Logo" : "Upload Logo"}
                </Button>
                {previewSrc && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground hover:text-destructive px-2"
                    onClick={() => {
                      if (pending) {
                        onClearStagedFile?.(slotKey);
                      } else {
                        onUpdate({ file_url: "" });
                      }
                    }}
                  >
                    <X className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Compact Visibility Row */}
        <div className="pt-3 border-t border-border/70 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-muted-foreground shrink-0">
              Visibility
            </span>
            <div className="flex-1 min-w-[180px] max-w-xs">
              <SearchableSelect
                disabled={readOnly}
                triggerClassName="h-8 text-xs"
                value={cond?.field_key || "__always__"}
                items={[
                  { _id: "__always__", name: "Always show" },
                  ...allFields.map((f) => ({
                    _id: f.key,
                    name: f.label || f.key,
                  })),
                ]}
                onChange={(v) =>
                  onUpdate({
                    show_when:
                      v === "__always__"
                        ? null
                        : {
                            match: "any",
                            conditions: [
                              {
                                field_key: v,
                                operator: "in",
                                value: [],
                              },
                            ],
                          },
                  })
                }
              />
            </div>
          </div>

          {cond && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-0 sm:pl-[62px]">
              <Select
                disabled={readOnly}
                value={cond.operator || "in"}
                onValueChange={(v) =>
                  onUpdate({
                    show_when: {
                      ...logo.show_when,
                      conditions: [{ ...cond, operator: v }],
                    },
                  })
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equals">equals</SelectItem>
                  <SelectItem value="in">is one of (comma)</SelectItem>
                  <SelectItem value="contains">contains</SelectItem>
                </SelectContent>
              </Select>
              <Input
                disabled={readOnly}
                className="h-8 text-xs"
                placeholder="e.g., BNU 3 MSc, BNU 4 MSc"
                value={
                  Array.isArray(cond.value)
                    ? cond.value.join(", ")
                    : cond.value || ""
                }
                onChange={(e) => {
                  const raw = e.target.value;
                  onUpdate({
                    show_when: {
                      ...logo.show_when,
                      conditions: [
                        {
                          ...cond,
                          value:
                            cond.operator === "in"
                              ? raw
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                              : raw,
                        },
                      ],
                    },
                  });
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BuilderBrandingTab({
  template,
  onChange,
  readOnly,
  pendingFiles = {},
  onStageFile,
  onClearStagedFile,
}) {
  const branding = template.branding || { show_header_logos: true, logos: [] };
  const logos = branding.logos || [];
  const allFields = collectAllFields(template);

  const updateBranding = (patch) =>
    onChange({ ...template, branding: { ...branding, ...patch } });

  const addLogo = () =>
    updateBranding({
      logos: [
        ...logos,
        {
          id: `logo_${Date.now()}`,
          label: "New Logo",
          file_url: "",
          alignment: "left",
          show_when: null,
        },
      ],
    });

  const updateLogo = (idx, patch) =>
    updateBranding({
      logos: logos.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    });

  const removeLogo = (idx) => {
    const logo = logos[idx];
    if (logo?.id) onClearStagedFile?.(`logo:${logo.id}`);
    updateBranding({ logos: logos.filter((_, i) => i !== idx) });
  };

  const getPreviewSrc = (logo) =>
    pendingFiles[`logo:${logo.id}`]?.previewUrl || logo.file_url;

  const leftLogos = logos.filter(
    (l) => (l.alignment || "left") === "left" && getPreviewSrc(l)
  );
  const centerLogos = logos.filter(
    (l) => l.alignment === "center" && getPreviewSrc(l)
  );
  const rightLogos = logos.filter(
    (l) => l.alignment === "right" && getPreviewSrc(l)
  );
  const hasAnyPreview =
    branding.show_header_logos &&
    (leftLogos.length > 0 || centerLogos.length > 0 || rightLogos.length > 0);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h3 className="text-sm font-semibold">Header Branding &amp; Logos</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Upload IAO, BNU, or partner logos displayed at the top of every step.
            Changes upload when you click <strong>Save Draft</strong>.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              disabled={readOnly}
              checked={Boolean(branding.show_header_logos)}
              onCheckedChange={(c) => updateBranding({ show_header_logos: c })}
            />
            Show header logos
          </label>
          {!readOnly && (
            <Button type="button" size="sm" variant="outline" onClick={addLogo}>
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Logo
            </Button>
          )}
        </div>
      </div>

      {/* Live Header Preview Bar */}
      {hasAnyPreview && (
        <div className="rounded-xl border border-border bg-white dark:bg-card px-6 py-4 shadow-xs space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Header Preview
          </p>
          <div className="grid grid-cols-3 items-center gap-4 min-h-14">
            <div className="flex items-center gap-3 justify-start">
              {leftLogos.map((l) => (
                <SecureTemplateImage
                  key={l.id}
                  fileUrl={getPreviewSrc(l)}
                  alt={l.label}
                  className="h-12 w-auto object-contain"
                />
              ))}
            </div>
            <div className="flex items-center gap-3 justify-center">
              {centerLogos.map((l) => (
                <SecureTemplateImage
                  key={l.id}
                  fileUrl={getPreviewSrc(l)}
                  alt={l.label}
                  className="h-12 w-auto object-contain"
                />
              ))}
            </div>
            <div className="flex items-center gap-3 justify-end">
              {rightLogos.map((l) => (
                <SecureTemplateImage
                  key={l.id}
                  fileUrl={getPreviewSrc(l)}
                  alt={l.label}
                  className="h-12 w-auto object-contain"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {logos.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground bg-card">
          No logos configured yet. Click <strong>Add Logo</strong> to upload
          IAO / BNU branding.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {logos.map((logo, idx) => (
            <LogoCard
              key={logo.id || idx}
              logo={logo}
              idx={idx}
              pending={pendingFiles[`logo:${logo.id}`]}
              allFields={allFields}
              readOnly={readOnly}
              onUpdate={(patch) => updateLogo(idx, patch)}
              onRemove={() => removeLogo(idx)}
              onStageFile={onStageFile}
              onClearStagedFile={onClearStagedFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}
