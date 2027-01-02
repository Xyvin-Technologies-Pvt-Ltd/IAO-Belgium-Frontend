import { useState } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const STATUS_META = {
  pass: {
    label: "Pass",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  },
  compensable_fail: {
    label: "Comp. Fail",
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
  },
  fail: {
    label: "Fail",
    dot: "bg-red-500",
    text: "text-red-700 dark:text-red-300",
    pill: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
  },
};

function formatBandRange(band, mode) {
  const min = Number(band.min);
  const max = Number(band.max);
  if (mode === "categorical") {
    if (max <= 31.99 && min === 0) return "0–20 / NS";
    return `${Math.round(min)}–${Math.floor(max)}`;
  }
  const cleanMax = Number.isInteger(max) ? max : Math.floor(max);
  return `${min}–${cleanMax}`;
}

export function findMatchingTrack(template, field) {
  const tracks = template?.grading_config?.tracks || [];
  if (!tracks.length || !field?.grading_role) return null;
  if (field.track_key) {
    const byKey = tracks.find((t) => t.key === field.track_key);
    if (byKey) return byKey;
  }
  return tracks[0];
}

export function resolveClassification(value, track) {
  if (value === null || value === undefined || value === "" || !track) {
    return null;
  }

  let numericVal = null;
  let explicitLabel = "";

  if (track.input_mode === "categorical") {
    const item = (track.categorical_scale || []).find(
      (s) => String(s.value) === String(value)
    );
    if (item) {
      numericVal = Number(item.numeric_value);
      explicitLabel = item.classification || "";
    }
  }

  if (numericVal === null) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return null;
    numericVal = parsed;
  }

  const band = (track.classification_bands || []).find(
    (b) => numericVal >= Number(b.min) && numericVal <= Number(b.max)
  );

  if (band) {
    return {
      label: explicitLabel || band.label,
      status: band.status || "pass",
    };
  }
  if (explicitLabel) {
    return { label: explicitLabel, status: numericVal >= (track.pass_threshold ?? 50) ? "pass" : "fail" };
  }
  return null;
}

export function GradeScaleInfo({ bands = [], mode = "numeric" }) {
  const [open, setOpen] = useState(false);
  if (!Array.isArray(bands) || bands.length === 0) return null;

  return (
    <Tooltip open={open} onOpenChange={setOpen} delayDuration={100}>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setOpen((prev) => !prev);
          }}
          aria-label="View classification scale"
          className="inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-[#ff8904] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff8904]/40"
        >
          <Info className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 p-0 w-72 bg-popover text-popover-foreground border border-border shadow-xl ring-1 ring-black/5 dark:ring-white/10 rounded-xl overflow-hidden animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          <div className="px-3.5 py-2.5 bg-[#ff8904]/8 border-b border-border flex items-center justify-between">
            <span className="text-[11px] font-semibold text-foreground inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff8904]" />
              Classification Scale
            </span>
            <span className="text-[10px] font-medium text-[#ff8904] bg-[#ff8904]/10 px-1.5 py-0.5 rounded uppercase">
              {mode === "categorical" ? "Categorical" : "Numeric"}
            </span>
          </div>
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-border/70 text-muted-foreground bg-muted/20">
                <th className="text-left font-medium px-3.5 py-1.5">%</th>
                <th className="text-left font-medium px-2 py-1.5">Classification</th>
                <th className="text-right font-medium px-3.5 py-1.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {bands.map((band, idx) => {
                const meta = STATUS_META[band.status] || STATUS_META.pass;
                return (
                  <tr key={idx} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3.5 py-1.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground">
                      {formatBandRange(band, mode)}
                    </td>
                    <td className="px-2 py-1.5 font-medium text-foreground">
                      {band.label}
                    </td>
                    <td className="px-3.5 py-1.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium ${meta.text}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <TooltipPrimitive.Arrow
            width={12}
            height={6}
            className="fill-popover stroke-border"
          />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
}

export function FieldInfoTooltip({ text }) {
  const [open, setOpen] = useState(false);
  if (!text || !String(text).trim()) return null;

  return (
    <Tooltip open={open} onOpenChange={setOpen} delayDuration={100}>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setOpen((prev) => !prev);
          }}
          aria-label="More information"
          className="inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-[#ff8904] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff8904]/40"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 max-w-xs bg-popover text-popover-foreground border border-border shadow-xl ring-1 ring-black/5 dark:ring-white/10 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          <div className="flex items-start gap-2">
            <Info className="h-3.5 w-3.5 text-[#ff8904] shrink-0 mt-0.5" />
            <span className="text-foreground/90">{text}</span>
          </div>
          <TooltipPrimitive.Arrow
            width={12}
            height={6}
            className="fill-popover stroke-border"
          />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
}

export function ClassificationBadge({ value, track }) {
  const match = resolveClassification(value, track);
  if (!match) return null;
  const meta = STATUS_META[match.status] || STATUS_META.pass;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {match.label}
    </span>
  );
}
