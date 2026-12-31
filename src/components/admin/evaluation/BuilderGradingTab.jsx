import { Plus, Trash2 } from "lucide-react";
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

export default function BuilderGradingTab({ template, onChange, readOnly }) {
  const cfg = template.grading_config || {
    enabled: false,
    override_requires_reason: true,
    tracks: [],
  };
  const tracks = cfg.tracks || [];

  const updateCfg = (patch) =>
    onChange({ ...template, grading_config: { ...cfg, ...patch } });

  const updateTrack = (tIdx, patch) =>
    updateCfg({
      tracks: tracks.map((t, i) => (i === tIdx ? { ...t, ...patch } : t)),
    });

  const addTrack = () =>
    updateCfg({
      tracks: [
        ...tracks,
        {
          key: `track_${tracks.length + 1}`,
          label: `Track ${tracks.length + 1}`,
          input_mode: "numeric",
          categorical_scale: [],
          learning_outcomes: [
            {
              key: "lo1",
              label: "Learning Outcome 1",
              field_key: "",
              weight: 50,
              pass_threshold: 50,
              safety_critical: true,
              fail_message: "LO1 failed: overall result is FAIL.",
            },
            {
              key: "lo2",
              label: "Learning Outcome 2",
              field_key: "",
              weight: 50,
              pass_threshold: 50,
              safety_critical: false,
              fail_message: "",
            },
          ],
          final_formula:
            "(lo1 * weight_lo1 + lo2 * weight_lo2) / (weight_lo1 + weight_lo2)",
          decimal_places: 2,
          pass_threshold: 50,
          safety_rules: [],
          classification_bands: [],
          allow_manual_override: true,
        },
      ],
    });

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold">
            Grading Tracks, Weights &amp; Safety Rules
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure IAO/BNU scales, learning outcome weights, formula, safety
            fail rules, and manual override policy. (Calculation engine activates
            in Phase 3.)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2 font-medium">
            <Switch
              disabled={readOnly}
              checked={Boolean(cfg.enabled)}
              onCheckedChange={(c) => updateCfg({ enabled: c })}
            />
            Enable grading
          </label>
          <label className="flex items-center gap-2 font-medium">
            <Switch
              disabled={readOnly}
              checked={cfg.override_requires_reason !== false}
              onCheckedChange={(c) =>
                updateCfg({ override_requires_reason: c })
              }
            />
            Require override reason
          </label>
          {!readOnly && (
            <Button type="button" size="sm" variant="outline" onClick={addTrack}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Track
            </Button>
          )}
        </div>
      </div>

      {tracks.map((track, tIdx) => (
        <div
          key={track.key || tIdx}
          className="rounded-xl border bg-card p-5 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Badge variant="outline" className="uppercase">
                {track.key}
              </Badge>
              <Input
                disabled={readOnly}
                value={track.label || ""}
                onChange={(e) =>
                  updateTrack(tIdx, { label: e.target.value })
                }
                className="h-8 font-semibold max-w-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Select
                disabled={readOnly}
                value={track.input_mode || "numeric"}
                onValueChange={(v) => updateTrack(tIdx, { input_mode: v })}
              >
                <SelectTrigger className="w-36 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="numeric">Numeric</SelectItem>
                  <SelectItem value="categorical">Categorical</SelectItem>
                </SelectContent>
              </Select>
              {!readOnly && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  onClick={() =>
                    updateCfg({ tracks: tracks.filter((_, i) => i !== tIdx) })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Final Grade Formula</Label>
              <Input
                disabled={readOnly}
                value={track.final_formula || ""}
                onChange={(e) =>
                  updateTrack(tIdx, { final_formula: e.target.value })
                }
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Pass Threshold</Label>
              <Input
                type="number"
                disabled={readOnly}
                value={track.pass_threshold ?? 50}
                onChange={(e) =>
                  updateTrack(tIdx, { pass_threshold: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1 flex items-end pb-1">
              <label className="flex items-center gap-2">
                <Switch
                  disabled={readOnly}
                  checked={track.allow_manual_override !== false}
                  onCheckedChange={(c) =>
                    updateTrack(tIdx, { allow_manual_override: c })
                  }
                />
                Allow manual override
              </label>
            </div>
          </div>

          {/* Learning outcomes */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Learning Outcomes</Label>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() =>
                    updateTrack(tIdx, {
                      learning_outcomes: [
                        ...(track.learning_outcomes || []),
                        {
                          key: `lo${(track.learning_outcomes || []).length + 1}`,
                          label: "New Learning Outcome",
                          field_key: "",
                          weight: 0,
                          pass_threshold: track.pass_threshold ?? 50,
                          safety_critical: false,
                          fail_message: "",
                        },
                      ],
                    })
                  }
                >
                  <Plus className="h-3 w-3 mr-1" /> Add LO
                </Button>
              )}
            </div>
            {(track.learning_outcomes || []).map((lo, loIdx) => (
              <div
                key={lo.key || loIdx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded border bg-muted/20"
              >
                <Input
                  disabled={readOnly}
                  className="sm:col-span-3 h-8"
                  placeholder="Label"
                  value={lo.label || ""}
                  onChange={(e) => {
                    const next = [...track.learning_outcomes];
                    next[loIdx] = { ...lo, label: e.target.value };
                    updateTrack(tIdx, { learning_outcomes: next });
                  }}
                />
                <Input
                  disabled={readOnly}
                  className="sm:col-span-2 h-8"
                  placeholder="Field key"
                  value={lo.field_key || ""}
                  onChange={(e) => {
                    const next = [...track.learning_outcomes];
                    next[loIdx] = { ...lo, field_key: e.target.value };
                    updateTrack(tIdx, { learning_outcomes: next });
                  }}
                />
                <Input
                  type="number"
                  disabled={readOnly}
                  className="sm:col-span-2 h-8"
                  title="Weight (%)"
                  placeholder="Weight"
                  value={lo.weight ?? 0}
                  onChange={(e) => {
                    const next = [...track.learning_outcomes];
                    next[loIdx] = { ...lo, weight: Number(e.target.value) };
                    updateTrack(tIdx, { learning_outcomes: next });
                  }}
                />
                <Input
                  type="number"
                  disabled={readOnly}
                  className="sm:col-span-2 h-8"
                  title="Pass threshold"
                  placeholder="Pass >="
                  value={lo.pass_threshold ?? 0}
                  onChange={(e) => {
                    const next = [...track.learning_outcomes];
                    next[loIdx] = {
                      ...lo,
                      pass_threshold: Number(e.target.value),
                    };
                    updateTrack(tIdx, { learning_outcomes: next });
                  }}
                />
                <label className="sm:col-span-2 flex items-center gap-1.5 text-[11px]">
                  <Switch
                    disabled={readOnly}
                    checked={Boolean(lo.safety_critical)}
                    onCheckedChange={(c) => {
                      const next = [...track.learning_outcomes];
                      next[loIdx] = { ...lo, safety_critical: c };
                      updateTrack(tIdx, { learning_outcomes: next });
                    }}
                  />
                  Safety fail
                </label>
                {!readOnly && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive sm:col-span-1"
                    onClick={() =>
                      updateTrack(tIdx, {
                        learning_outcomes: track.learning_outcomes.filter(
                          (_, i) => i !== loIdx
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

          {/* Classification bands */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-xs font-semibold">
                  Classification Bands ({(track.classification_bands || []).length})
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Shown automatically in the (i) scale popup on every linked grade field.
                </p>
              </div>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() =>
                    updateTrack(tIdx, {
                      classification_bands: [
                        ...(track.classification_bands || []),
                        { min: 0, max: 0, label: "New Band", status: "pass" },
                      ],
                    })
                  }
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Band
                </Button>
              )}
            </div>
            <div className="space-y-1.5">
              {(track.classification_bands || []).map((band, bIdx) => (
                <div
                  key={bIdx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded border bg-muted/20"
                >
                  <Input
                    disabled={readOnly}
                    className="sm:col-span-4 h-8"
                    placeholder="Label (e.g., Distinction)"
                    value={band.label || ""}
                    onChange={(e) => {
                      const next = [...(track.classification_bands || [])];
                      next[bIdx] = { ...band, label: e.target.value };
                      updateTrack(tIdx, { classification_bands: next });
                    }}
                  />
                  <Input
                    type="number"
                    disabled={readOnly}
                    className="sm:col-span-2 h-8"
                    placeholder="Min"
                    value={band.min ?? 0}
                    onChange={(e) => {
                      const next = [...(track.classification_bands || [])];
                      next[bIdx] = { ...band, min: Number(e.target.value) };
                      updateTrack(tIdx, { classification_bands: next });
                    }}
                  />
                  <Input
                    type="number"
                    disabled={readOnly}
                    className="sm:col-span-2 h-8"
                    placeholder="Max"
                    value={band.max ?? 0}
                    onChange={(e) => {
                      const next = [...(track.classification_bands || [])];
                      next[bIdx] = { ...band, max: Number(e.target.value) };
                      updateTrack(tIdx, { classification_bands: next });
                    }}
                  />
                  <Select
                    disabled={readOnly}
                    value={band.status || "pass"}
                    onValueChange={(v) => {
                      const next = [...(track.classification_bands || [])];
                      next[bIdx] = { ...band, status: v };
                      updateTrack(tIdx, { classification_bands: next });
                    }}
                  >
                    <SelectTrigger className="sm:col-span-3 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pass">Pass</SelectItem>
                      <SelectItem value="compensable_fail">
                        Compensable Fail
                      </SelectItem>
                      <SelectItem value="fail">Fail</SelectItem>
                    </SelectContent>
                  </Select>
                  {!readOnly && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive sm:col-span-1"
                      onClick={() =>
                        updateTrack(tIdx, {
                          classification_bands: (
                            track.classification_bands || []
                          ).filter((_, i) => i !== bIdx),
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

          {track.input_mode === "categorical" && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">
                Categorical scale configured with{" "}
                <strong>{(track.categorical_scale || []).length}</strong> values
                (e.g.,{" "}
                {(track.categorical_scale || [])
                  .slice(0, 5)
                  .map((s) => s.value)
                  .join(", ")}
                {" ... "}
                {(track.categorical_scale || []).slice(-2).map((s) => s.value).join(", ")}
                ).
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

