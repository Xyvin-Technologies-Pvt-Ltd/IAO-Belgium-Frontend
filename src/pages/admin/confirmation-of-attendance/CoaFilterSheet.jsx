import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export const FilterSection = ({ label, onReset, children }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-2">
      <label
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: "#94a3b8" }}
      >
        {label}
      </label>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-primary hover:underline"
        >
          Reset
        </button>
      )}
    </div>
    {children}
  </div>
);

export const CoaFilterSheet = ({
  isOpen,
  onOpenChange,
  activeFiltersCount,
  title,
  subtitle,
  onClearAll,
  onApply,
  applyDisabled = false,
  children,
}) => (
  <Sheet open={isOpen} onOpenChange={onOpenChange}>
    <SheetTrigger asChild>
      <Button
        variant={activeFiltersCount > 0 ? "default" : "outline"}
        className="relative gap-2"
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filters
        {activeFiltersCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -8,
              right: -8,
              background: "#ef4444",
              color: "#fff",
              fontSize: 11,
              fontWeight: 700,
              width: 20,
              height: 20,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #fff",
            }}
          >
            {activeFiltersCount}
          </span>
        )}
      </Button>
    </SheetTrigger>

    <SheetContent
      side="right"
      className="w-100 sm:w-120 p-0 bg-sidebar flex flex-col h-full max-h-screen"
    >
      <SheetHeader
        className="p-6 pb-5 shrink-0"
        style={{ borderBottom: "1px solid var(--sidebar-border, #e8edf3)" }}
      >
        <div className="flex items-center gap-3">
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "rgba(255,137,4,0.10)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <SlidersHorizontal size={18} color="#ff8904" />
          </div>
          <div>
            <SheetTitle className="text-base font-semibold text-sidebar-foreground">
              {title}
            </SheetTitle>
            <p className="text-xs mt-0.5" style={{ color: "#94a3b8" }}>
              {subtitle}
            </p>
          </div>
        </div>
      </SheetHeader>

      <div className="p-6 space-y-5 flex-1 overflow-y-auto">{children}</div>

      <SheetFooter
        className="mt-auto shrink-0"
        style={{
          background: "var(--sidebar, #fff)",
          borderTop: "1px solid var(--sidebar-border, #e8edf3)",
          padding: "16px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <Button
          variant="outline"
          className="w-full border-sidebar-border"
          onClick={onClearAll}
        >
          Clear all
        </Button>
        <Button
          className="w-full"
          onClick={onApply}
          disabled={applyDisabled}
        >
          Apply filters
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
);
