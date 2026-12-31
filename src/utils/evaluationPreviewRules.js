/**
 * Lightweight conditional rule & translation helper for the Phase 1 Builder Preview.
 * Expanded into the full grading/validation engine in Phase 3.
 */
export const isValueFilled = (val) => {
  if (val === null || val === undefined) return false;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "object") {
    return Object.values(val).some((v) => String(v ?? "").trim() !== "");
  }
  return String(val).trim() !== "";
};

export const evaluateSingleCondition = (cond, answers) => {
  const actual = answers?.[cond.field_key];
  const expected = cond.value;

  switch (cond.operator) {
    case "is_filled":
      return isValueFilled(actual);
    case "is_empty":
      return !isValueFilled(actual);
    case "equals":
      return String(actual ?? "") === String(expected ?? "");
    case "not_equals":
      return String(actual ?? "") !== String(expected ?? "");
    case "in": {
      const list = Array.isArray(expected)
        ? expected.map(String)
        : String(expected ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
      return list.includes(String(actual ?? ""));
    }
    case "not_in": {
      const list = Array.isArray(expected)
        ? expected.map(String)
        : String(expected ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
      return !list.includes(String(actual ?? ""));
    }
    case "contains":
      if (Array.isArray(actual)) return actual.map(String).includes(String(expected ?? ""));
      return String(actual ?? "").toLowerCase().includes(String(expected ?? "").toLowerCase());
    case "not_contains":
      if (Array.isArray(actual)) return !actual.map(String).includes(String(expected ?? ""));
      return !String(actual ?? "").toLowerCase().includes(String(expected ?? "").toLowerCase());
    case "gt":
      return Number(actual) > Number(expected);
    case "gte":
      return Number(actual) >= Number(expected);
    case "lt":
      return Number(actual) < Number(expected);
    case "lte":
      return Number(actual) <= Number(expected);
    default:
      return false;
  }
};

export const evaluateConditionGroup = (group, answers) => {
  if (!group || !Array.isArray(group.conditions) || group.conditions.length === 0) {
    return true;
  }
  const results = group.conditions.map((c) => evaluateSingleCondition(c, answers));
  return group.match === "any" ? results.some(Boolean) : results.every(Boolean);
};

export const computePreviewFieldState = (template, answers = {}) => {
  const visibleMap = {};
  const requiredMap = {};
  const fieldByKey = {};

  for (const step of template?.steps || []) {
    for (const sec of step.sections || []) {
      for (const f of sec.fields || []) {
        visibleMap[f.key] = !f.hidden_by_default;
        requiredMap[f.key] = Boolean(f.required);
        fieldByKey[f.key] = f;
      }
    }
  }

  const rules = [...(template?.conditional_rules || [])]
    .filter((r) => r.enabled !== false)
    .sort((a, b) => (a.priority || 0) - (b.priority || 0));

  for (const rule of rules) {
    const matched = evaluateConditionGroup(rule, answers);
    if (!matched) continue;
    for (const act of rule.actions || []) {
      for (const key of act.target_keys || []) {
        if (act.type === "show") visibleMap[key] = true;
        if (act.type === "hide") visibleMap[key] = false;
        if (act.type === "require") requiredMap[key] = true;
        if (act.type === "unrequire") requiredMap[key] = false;
      }
    }
  }

  const mirroredValues = {};
  for (const [key, field] of Object.entries(fieldByKey)) {
    if (field.mirror_of) {
      const srcVal = answers[field.mirror_of];
      if (srcVal && typeof srcVal === "object" && !Array.isArray(srcVal)) {
        mirroredValues[key] = `${srcVal.first_name || ""} ${srcVal.last_name || ""}`.trim();
      } else {
        mirroredValues[key] = srcVal ?? "";
      }
    }
  }

  return { visibleMap, requiredMap, mirroredValues };
};

export const getLocalizedText = (template, lang, key, fallback = "") => {
  if (!lang || lang === (template?.default_language || "en")) return fallback;
  const val = template?.translations?.[lang]?.[key];
  return val && String(val).trim() ? val : fallback;
};

export const collectAllFields = (template) => {
  const fields = [];
  for (const step of template?.steps || []) {
    for (const sec of step.sections || []) {
      for (const f of sec.fields || []) {
        fields.push({ ...f, step_title: step.title, section_title: sec.title });
      }
    }
  }
  return fields;
};

