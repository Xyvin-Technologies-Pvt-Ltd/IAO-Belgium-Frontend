import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { collectAllFields } from "@/utils/evaluationPreviewRules";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import SearchableMultiSelect from "@/components/ui/forms/SearchableMultiSelect";

const OPERATOR_LABELS = {
  equals: "is equal to",
  not_equals: "is not equal to",
  in: "is any of",
  not_in: "is none of",
  contains: "includes",
  not_contains: "does not include",
  gt: "is greater than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  is_filled: "has an answer",
  is_empty: "is empty",
};

const OPERATORS = Object.keys(OPERATOR_LABELS);

const ACTION_LABELS = {
  show: "Show",
  hide: "Hide",
  require: "Make required",
  unrequire: "Make optional",
};

const ACTION_TYPES = Object.keys(ACTION_LABELS);

const NO_VALUE_OPERATORS = new Set(["is_filled", "is_empty"]);
const MULTI_VALUE_OPERATORS = new Set(["in", "not_in"]);

const fieldDisplayName = (field) => {
  if (!field) return "Untitled field";
  if (field.label) {
    return field.label.length > 52 ? `${field.label.slice(0, 52)}…` : field.label;
  }
  return field.type === "divider" ? "Divider line" : "Untitled field";
};

const formatConditionValue = (value) => {
  if (Array.isArray(value)) return value.join(", ");
  return String(value ?? "");
};

export default function BuilderRulesTab({ template, onChange, readOnly }) {
  const rules = template.conditional_rules || [];
  const allFields = collectAllFields(template);
  const fieldByKey = Object.fromEntries(allFields.map((f) => [f.key, f]));

  const updateRules = (next) =>
    onChange({ ...template, conditional_rules: next });

  const addRule = () =>
    updateRules([
      ...rules,
      {
        id: `rule_${Date.now()}`,
        name: `Rule ${rules.length + 1}`,
        enabled: true,
        priority: rules.length + 1,
        match: "all",
        conditions: [
          {
            field_key: allFields[0]?.key || "",
            operator: "equals",
            value: "",
          },
        ],
        actions: [{ type: "show", target_keys: [] }],
      },
    ]);

  const updateRule = (idx, patch) =>
    updateRules(rules.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const removeRule = (idx) =>
    updateRules(rules.filter((_, i) => i !== idx));

  const getLabelByKey = (key) => {
    const f = fieldByKey[key];
    return f ? fieldDisplayName(f) : key;
  };

  const toggleMultiOption = (rIdx, cIdx, cond, optValue) => {
    const rule = rules[rIdx];
    const current = Array.isArray(cond.value)
      ? cond.value.map(String)
      : String(cond.value ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    const nextVal = current.includes(optValue)
      ? current.filter((v) => v !== optValue)
      : [...current, optValue];
    const nextConds = [...rule.conditions];
    nextConds[cIdx] = { ...cond, value: nextVal };
    updateRule(rIdx, { conditions: nextConds });
  };

  const addTargetField = (rIdx, aIdx, act, key) => {
    if (!key) return;
    const rule = rules[rIdx];
    const current = act.target_keys || [];
    if (current.includes(key)) return;
    const nextActs = [...rule.actions];
    nextActs[aIdx] = { ...act, target_keys: [...current, key] };
    updateRule(rIdx, { actions: nextActs });
  };

  const removeTargetField = (rIdx, aIdx, act, key) => {
    const rule = rules[rIdx];
    const nextActs = [...rule.actions];
    nextActs[aIdx] = {
      ...act,
      target_keys: (act.target_keys || []).filter((k) => k !== key),
    };
    updateRule(rIdx, { actions: nextActs });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">
            Conditional Logic ({rules.length})
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automatically show, hide, or require fields based on what the
            examiner selects.
          </p>
        </div>
        {!readOnly && (
          <Button type="button" size="sm" variant="outline" onClick={addRule}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Rule
          </Button>
        )}
      </div>

      {rules.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          No rules added yet. Every field will be shown normally.
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule, rIdx) => {
            const isEnabled = rule.enabled !== false;

            // Clean plain-English summary view for published/archived templates
            if (readOnly) {
              return (
                <div
                  key={rule.id || rIdx}
                  className={`rounded-xl border bg-card p-4 space-y-2.5 shadow-xs ${
                    isEnabled ? "" : "opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {rule.name || `Rule ${rIdx + 1}`}
                    </span>
                    <Badge variant="outline" className="text-[11px]">
                      {isEnabled ? "Active" : "Paused"}
                    </Badge>
                  </div>

                  <div className="text-sm text-muted-foreground space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
                        When
                      </span>
                      {(rule.conditions || []).map((cond, cIdx) => (
                        <span
                          key={cIdx}
                          className="inline-flex flex-wrap items-center gap-1.5"
                        >
                          {cIdx > 0 && (
                            <span className="text-xs font-medium uppercase text-[#ff8904]">
                              {rule.match === "any" ? "or" : "and"}
                            </span>
                          )}
                          <Badge variant="secondary" className="font-medium">
                            {getLabelByKey(cond.field_key)}
                          </Badge>
                          <span className="text-xs">
                            {OPERATOR_LABELS[cond.operator] || cond.operator}
                          </span>
                          {!NO_VALUE_OPERATORS.has(cond.operator) && (
                            <Badge variant="outline" className="font-normal">
                              {formatConditionValue(cond.value) || "—"}
                            </Badge>
                          )}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
                        Then
                      </span>
                      {(rule.actions || []).map((act, aIdx) => (
                        <span
                          key={aIdx}
                          className="inline-flex flex-wrap items-center gap-1.5"
                        >
                          {aIdx > 0 && <span className="text-xs">and</span>}
                          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0 text-xs">
                            {ACTION_LABELS[act.type] || act.type}
                          </Badge>
                          {(act.target_keys || []).map((key) => (
                            <Badge
                              key={key}
                              variant="outline"
                              className="font-medium"
                            >
                              {getLabelByKey(key)}
                            </Badge>
                          ))}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            // Friendly visual editor for draft templates
            return (
              <div
                key={rule.id || rIdx}
                className="rounded-xl border bg-card p-4 space-y-4 shadow-xs text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(c) => updateRule(rIdx, { enabled: c })}
                    />
                    <Input
                      value={rule.name || ""}
                      placeholder="Short name for this rule"
                      onChange={(e) =>
                        updateRule(rIdx, { name: e.target.value })
                      }
                      className="h-8 text-sm font-medium max-w-md"
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    onClick={() => removeRule(rIdx)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* WHEN conditions */}
                <div className="space-y-2.5 pl-3 border-l-2 border-[#ff8904]/50">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase text-foreground">
                      When
                    </span>
                    <Select
                      value={rule.match || "all"}
                      onValueChange={(v) => updateRule(rIdx, { match: v })}
                    >
                      <SelectTrigger className="w-48 h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          ALL of these are true
                        </SelectItem>
                        <SelectItem value="any">
                          ANY of these is true
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(rule.conditions || []).map((cond, cIdx) => {
                    const sourceField = fieldByKey[cond.field_key];
                    const hasOptions = (sourceField?.options || []).length > 0;
                    const isNoVal = NO_VALUE_OPERATORS.has(cond.operator);
                    const isMulti = MULTI_VALUE_OPERATORS.has(cond.operator);
                    const selectedMulti = Array.isArray(cond.value)
                      ? cond.value.map(String)
                      : String(cond.value ?? "")
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);

                    return (
                      <div
                        key={cIdx}
                        className="rounded-lg border bg-muted/20 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <SearchableSelect
                            className="min-w-[200px] flex-1"
                            triggerClassName="h-8 bg-background"
                            value={cond.field_key || ""}
                            placeholder="Choose a field..."
                            searchPlaceholder="Search fields..."
                            items={allFields
                              .filter((f) => f.type !== "divider")
                              .map((f) => ({
                                _id: f.key,
                                name: fieldDisplayName(f),
                              }))}
                            onChange={(v) => {
                              const next = [...rule.conditions];
                              next[cIdx] = {
                                ...cond,
                                field_key: v,
                                value: isMulti ? [] : "",
                              };
                              updateRule(rIdx, { conditions: next });
                            }}
                          />

                          <Select
                            value={cond.operator}
                            onValueChange={(v) => {
                              const next = [...rule.conditions];
                              next[cIdx] = {
                                ...cond,
                                operator: v,
                                value: MULTI_VALUE_OPERATORS.has(v)
                                  ? selectedMulti
                                  : Array.isArray(cond.value)
                                    ? cond.value[0] || ""
                                    : cond.value,
                              };
                              updateRule(rIdx, { conditions: next });
                            }}
                          >
                            <SelectTrigger className="w-40 h-8 bg-background">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {OPERATORS.map((op) => (
                                <SelectItem key={op} value={op}>
                                  {OPERATOR_LABELS[op]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          {!isNoVal && !isMulti && hasOptions && (
                            <SearchableSelect
                              className="min-w-[180px] flex-1"
                              triggerClassName="h-8 bg-background"
                              value={cond.value ? String(cond.value) : ""}
                              placeholder="Choose an answer..."
                              searchPlaceholder="Search answers..."
                              items={sourceField.options.map((opt) => ({
                                _id: opt.value,
                                name: opt.label,
                              }))}
                              onChange={(v) => {
                                const next = [...rule.conditions];
                                next[cIdx] = { ...cond, value: v };
                                updateRule(rIdx, { conditions: next });
                              }}
                            />
                          )}

                          {!isNoVal && !hasOptions && (
                            <Input
                              className="min-w-[160px] flex-1 h-8 bg-background"
                              placeholder={
                                isMulti ? "Value 1, Value 2..." : "Enter answer"
                              }
                              value={formatConditionValue(cond.value)}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const next = [...rule.conditions];
                                next[cIdx] = {
                                  ...cond,
                                  value: isMulti
                                    ? raw
                                        .split(",")
                                        .map((s) => s.trim())
                                        .filter(Boolean)
                                    : raw,
                                };
                                updateRule(rIdx, { conditions: next });
                              }}
                            />
                          )}

                          {rule.conditions.length > 1 && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-destructive shrink-0"
                              onClick={() =>
                                updateRule(rIdx, {
                                  conditions: rule.conditions.filter(
                                    (_, i) => i !== cIdx
                                  ),
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>

                        {!isNoVal && isMulti && hasOptions && (() => {
                          const optItems = sourceField.options.map((opt) => ({
                            _id: opt.value,
                            name: opt.label,
                          }));
                          const selectedItems = optItems.filter((item) =>
                            selectedMulti.includes(item._id)
                          );
                          return (
                            <SearchableMultiSelect
                              items={optItems}
                              selected={selectedItems}
                              wrapItems
                              placeholder="Select answers..."
                              searchPlaceholder="Search answers..."
                              onChange={(nextItems) => {
                                const next = [...rule.conditions];
                                next[cIdx] = {
                                  ...cond,
                                  value: nextItems.map((i) => i._id),
                                };
                                updateRule(rIdx, { conditions: next });
                              }}
                            />
                          );
                        })()}
                      </div>
                    );
                  })}

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() =>
                      updateRule(rIdx, {
                        conditions: [
                          ...(rule.conditions || []),
                          { field_key: "", operator: "equals", value: "" },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add another condition
                  </Button>
                </div>

                {/* THEN actions */}
                <div className="space-y-2.5 pl-3 border-l-2 border-emerald-500/50">
                  <span className="text-[11px] font-bold uppercase text-foreground block">
                    Then
                  </span>
                  {(rule.actions || []).map((act, aIdx) => (
                    <div
                      key={aIdx}
                      className="rounded-lg border bg-muted/20 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          value={act.type}
                          onValueChange={(v) => {
                            const next = [...rule.actions];
                            next[aIdx] = { ...act, type: v };
                            updateRule(rIdx, { actions: next });
                          }}
                        >
                          <SelectTrigger className="w-40 h-8 bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ACTION_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {ACTION_LABELS[t]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <div className="min-w-[220px] flex-1">
                          <SearchableMultiSelect
                            items={allFields.map((f) => ({
                              _id: f.key,
                              name: fieldDisplayName(f),
                            }))}
                            selected={(act.target_keys || []).map((key) => ({
                              _id: key,
                              name: getLabelByKey(key),
                            }))}
                            wrapItems
                            placeholder="Pick fields to affect..."
                            searchPlaceholder="Search fields..."
                            onChange={(nextItems) => {
                              const next = [...rule.actions];
                              next[aIdx] = {
                                ...act,
                                target_keys: nextItems.map((i) => i._id),
                              };
                              updateRule(rIdx, { actions: next });
                            }}
                          />
                        </div>

                        {rule.actions.length > 1 && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive shrink-0"
                            onClick={() =>
                              updateRule(rIdx, {
                                actions: rule.actions.filter(
                                  (_, i) => i !== aIdx
                                ),
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() =>
                      updateRule(rIdx, {
                        actions: [
                          ...(rule.actions || []),
                          { type: "show", target_keys: [] },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add another action
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
