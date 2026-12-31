import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TARGET_LANGS = [
  { code: "nl", label: "Nederlands (NL)" },
  { code: "fr", label: "Français (FR)" },
  { code: "de", label: "Deutsch (DE)" },
];

export default function BuilderTranslationsTab({
  template,
  onChange,
  readOnly,
}) {
  const [targetLang, setTargetLang] = useState("nl");

  const entries = useMemo(() => {
    const list = [];
    for (const step of template.steps || []) {
      if (step.title) {
        list.push({
          key: `step.${step.key}.title`,
          group: "Step",
          source: step.title,
        });
      }
      for (const sec of step.sections || []) {
        if (sec.title) {
          list.push({
            key: `section.${sec.key}.title`,
            group: "Section",
            source: sec.title,
          });
        }
        for (const f of sec.fields || []) {
          if (f.type === "divider") continue;
          if (f.label) {
            list.push({
              key: `field.${f.key}.label`,
              group: `Field`,
              source: f.label,
            });
          }
          for (const opt of f.options || []) {
            list.push({
              key: `field.${f.key}.option.${opt.value}`,
              group: `Option (${f.key})`,
              source: opt.label,
            });
          }
        }
      }
    }
    return list;
  }, [template]);

  const langMap = template.translations?.[targetLang] || {};
  const translatedCount = entries.filter((e) =>
    String(langMap[e.key] || "").trim()
  ).length;
  const pct = entries.length
    ? Math.round((translatedCount / entries.length) * 100)
    : 0;

  const setTranslation = (key, value) => {
    onChange({
      ...template,
      translations: {
        ...(template.translations || {}),
        [targetLang]: {
          ...(template.translations?.[targetLang] || {}),
          [key]: value,
        },
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Template Translations</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Missing translations automatically fall back to{" "}
            <strong>{(template.default_language || "en").toUpperCase()}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">
            {translatedCount} / {entries.length} translated ({pct}%)
          </Badge>
          <Select value={targetLang} onValueChange={setTargetLang}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TARGET_LANGS.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="grid grid-cols-12 gap-3 px-4 py-2.5 bg-muted/40 border-b text-xs font-semibold text-muted-foreground">
          <div className="col-span-2">Type</div>
          <div className="col-span-5">Default ({(template.default_language || "en").toUpperCase()})</div>
          <div className="col-span-5">{targetLang.toUpperCase()} Translation</div>
        </div>
        <div className="divide-y max-h-[60vh] overflow-y-auto">
          {entries.map((entry) => (
            <div
              key={entry.key}
              className="grid grid-cols-12 gap-3 px-4 py-2.5 items-center text-xs"
            >
              <div className="col-span-2 text-[11px] text-muted-foreground truncate">
                {entry.group}
              </div>
              <div className="col-span-5 text-foreground break-words">
                {entry.source}
              </div>
              <div className="col-span-5">
                <Input
                  disabled={readOnly}
                  className="h-8 text-xs"
                  placeholder={entry.source}
                  value={langMap[entry.key] || ""}
                  onChange={(e) => setTranslation(entry.key, e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

