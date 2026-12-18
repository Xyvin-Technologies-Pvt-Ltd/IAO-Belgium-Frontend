import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { SlidersHorizontal } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import SearchableMultiSelect from "@/components/ui/forms/SearchableMultiSelect";
import ClearableDateInput from "@/components/admin/ClearableDateInput";
import moment from "moment";

export const getTodayDateString = () => moment().format("YYYY-MM-DD");

export const createDefaultUnpaidModulesFilters = () => ({
  reference_date: getTodayDateString(),
  date_from: "",
  date_to: "",
  program_ids: [],
  module_ids: [],
  campus_ids: [],
  cohort_ids: [],
  student_ids: [],
  min_outstanding: "",
  match_mode: "and",
});

const FilterSection = ({ label, onReset, children }) => (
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

function MultiOptionSelect({ items = [], selectedIds = [], onChange, placeholder, searchPlaceholder }) {
  const [term, setTerm] = useState("");
  const handleSearch = useCallback((next) => setTerm(next || ""), []);

  const itemById = useMemo(
    () => new Map(items.map((it) => [String(it._id), it])),
    [items],
  );

  const selectedItems = useMemo(
    () =>
      (selectedIds || []).map((id) => itemById.get(String(id)) || { _id: String(id), name: String(id) }),
    [selectedIds, itemById],
  );

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return q ? items.filter((item) => item.name.toLowerCase().includes(q)) : items;
  }, [items, term]);

  return (
    <SearchableMultiSelect
      className="w-full"
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      items={filtered}
      selected={selectedItems}
      onChange={(nextSelected) => onChange(nextSelected.map((it) => String(it._id)))}
      onSearch={handleSearch}
    />
  );
}

export function countActiveUnpaidModuleFilters(appliedFilters = {}) {
  let count = 0;
  if (appliedFilters.date_from || appliedFilters.date_to) count += 1;
  if (appliedFilters.program_ids?.length) count += 1;
  if (appliedFilters.module_ids?.length) count += 1;
  if (appliedFilters.campus_ids?.length) count += 1;
  if (appliedFilters.cohort_ids?.length) count += 1;
  if (appliedFilters.student_ids?.length) count += 1;
  if (appliedFilters.min_outstanding !== "" && appliedFilters.min_outstanding != null) count += 1;
  return count;
}

export default function UnpaidModulesFilterDrawer({
  draftFilters,
  setDraftFilters,
  appliedFilters,
  setAppliedFilters,
  setPage,
  filterOptions = {},
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const activeFiltersCount = countActiveUnpaidModuleFilters(appliedFilters);
  const dateInvalid = Boolean(
    draftFilters.date_from &&
      draftFilters.date_to &&
      draftFilters.date_to < draftFilters.date_from,
  );
  const minInvalid = Boolean(
    draftFilters.min_outstanding !== "" &&
      draftFilters.min_outstanding != null &&
      (Number.isNaN(Number(draftFilters.min_outstanding)) || Number(draftFilters.min_outstanding) < 0),
  );

  const applyPatch = (patch) => {
    setDraftFilters((prev) => ({ ...prev, ...patch }));
    setAppliedFilters((prev) => ({ ...prev, ...patch }));
    setPage?.(1);
  };

  const handleClearAll = () => {
    const reset = createDefaultUnpaidModulesFilters();
    setDraftFilters(reset);
    setAppliedFilters(reset);
    setPage?.(1);
  };

  const handleApply = () => {
    if (dateInvalid || minInvalid) return;
    setAppliedFilters({
      ...draftFilters,
      reference_date: draftFilters.reference_date || getTodayDateString(),
    });
    setPage?.(1);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant={activeFiltersCount > 0 ? "default" : "outline"}
          className="relative gap-2"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {t("finance.filters.title", "Filters")}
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
                {t("finance.unpaidModules.filters.title", "Filter Unpaid Past Modules")}
              </SheetTitle>
              <p className="text-xs mt-0.5" style={{ color: "#94a3b8" }}>
                {t(
                  "finance.unpaidModules.filters.subtitle",
                  "Narrow down unpaid modules and students",
                )}
              </p>
            </div>
          </div>
        </SheetHeader>

        <div className="p-6 space-y-5 flex-1 overflow-y-auto">
          <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
            <FilterSection
              label={t("finance.unpaidModules.filters.combineLogic", "Filter Matching")}
            >
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={draftFilters.match_mode === "and" ? "default" : "outline"}
                  onClick={() =>
                    setDraftFilters((prev) => ({ ...prev, match_mode: "and" }))
                  }
                >
                  {t("finance.unpaidModules.filters.andLogic", "Match all filters")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={draftFilters.match_mode === "or" ? "default" : "outline"}
                  onClick={() =>
                    setDraftFilters((prev) => ({ ...prev, match_mode: "or" }))
                  }
                >
                  {t("finance.unpaidModules.filters.orLogic", "Match any filter")}
                </Button>
              </div>
            </FilterSection>

            <FilterSection
              label={t("finance.unpaidModules.filters.modulesEndedBefore", "Modules Ended Before")}
            >
              <Input
                type="date"
                className="bg-sidebar border-sidebar-border"
                value={draftFilters.reference_date || ""}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    reference_date: e.target.value || getTodayDateString(),
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                {t(
                  "finance.unpaidModules.filters.referenceDateHint",
                  "Only unpaid modules that finished before this date are shown.",
                )}
              </p>
            </FilterSection>
          </div>

          <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
            <FilterSection
              label={t("finance.unpaidModules.filters.dateRange", "Module Date Range")}
              onReset={
                draftFilters.date_from || draftFilters.date_to
                  ? () => applyPatch({ date_from: "", date_to: "" })
                  : null
              }
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <p className="text-xs" style={{ color: "#94a3b8" }}>
                    {t("finance.moduleReports.filters.from", "From")}
                  </p>
                  <ClearableDateInput
                    value={draftFilters.date_from}
                    onChange={(val) =>
                      setDraftFilters((prev) => ({ ...prev, date_from: val }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs" style={{ color: "#94a3b8" }}>
                    {t("finance.moduleReports.filters.to", "To")}
                  </p>
                  <ClearableDateInput
                    value={draftFilters.date_to}
                    min={draftFilters.date_from}
                    invalid={dateInvalid}
                    onChange={(val) =>
                      setDraftFilters((prev) => ({ ...prev, date_to: val }))
                    }
                  />
                </div>
              </div>
              {dateInvalid && (
                <p className="text-xs text-red-600">
                  {t(
                    "finance.moduleReports.filters.invalidRange",
                    "End date cannot be earlier than the start date.",
                  )}
                </p>
              )}
            </FilterSection>
          </div>

          <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
            <FilterSection
              label={t("finance.unpaidModules.filters.programme", "Programme")}
              onReset={
                draftFilters.program_ids?.length
                  ? () => applyPatch({ program_ids: [] })
                  : null
              }
            >
              <MultiOptionSelect
                items={filterOptions.programmes || []}
                selectedIds={draftFilters.program_ids}
                onChange={(ids) =>
                  setDraftFilters((prev) => ({ ...prev, program_ids: ids }))
                }
                placeholder={t("finance.unpaidModules.filters.allProgrammes", "All programmes")}
                searchPlaceholder={t("finance.moduleReports.filters.searchPrograms", "Search programmes...")}
              />
            </FilterSection>

            <FilterSection
              label={t("finance.unpaidModules.filters.module", "Module")}
              onReset={
                draftFilters.module_ids?.length
                  ? () => applyPatch({ module_ids: [] })
                  : null
              }
            >
              <MultiOptionSelect
                items={filterOptions.modules || []}
                selectedIds={draftFilters.module_ids}
                onChange={(ids) =>
                  setDraftFilters((prev) => ({ ...prev, module_ids: ids }))
                }
                placeholder={t("finance.unpaidModules.filters.allModules", "All modules")}
                searchPlaceholder={t("finance.moduleReports.search", "Search module name...")}
              />
            </FilterSection>

            <FilterSection
              label={t("finance.unpaidModules.filters.campus", "Campus")}
              onReset={
                draftFilters.campus_ids?.length
                  ? () => applyPatch({ campus_ids: [] })
                  : null
              }
            >
              <MultiOptionSelect
                items={filterOptions.campuses || []}
                selectedIds={draftFilters.campus_ids}
                onChange={(ids) =>
                  setDraftFilters((prev) => ({ ...prev, campus_ids: ids }))
                }
                placeholder={t("finance.unpaidModules.filters.allCampuses", "All campuses")}
                searchPlaceholder={t("finance.unpaidModules.filters.searchCampuses", "Search campuses...")}
              />
            </FilterSection>

            <FilterSection
              label={t("finance.unpaidModules.filters.cohort", "Cohort")}
              onReset={
                draftFilters.cohort_ids?.length
                  ? () => applyPatch({ cohort_ids: [] })
                  : null
              }
            >
              <MultiOptionSelect
                items={filterOptions.cohorts || []}
                selectedIds={draftFilters.cohort_ids}
                onChange={(ids) =>
                  setDraftFilters((prev) => ({ ...prev, cohort_ids: ids }))
                }
                placeholder={t("finance.unpaidModules.filters.allCohorts", "All cohorts")}
                searchPlaceholder={t("finance.unpaidModules.filters.searchCohorts", "Search cohorts...")}
              />
            </FilterSection>

            <FilterSection
              label={t("finance.unpaidModules.filters.student", "Student")}
              onReset={
                draftFilters.student_ids?.length
                  ? () => applyPatch({ student_ids: [] })
                  : null
              }
            >
              <MultiOptionSelect
                items={filterOptions.students || []}
                selectedIds={draftFilters.student_ids}
                onChange={(ids) =>
                  setDraftFilters((prev) => ({ ...prev, student_ids: ids }))
                }
                placeholder={t("finance.unpaidModules.filters.allStudents", "All students")}
                searchPlaceholder={t("studentManagement.search", "Search students...")}
              />
            </FilterSection>

            <FilterSection
              label={t(
                "finance.unpaidModules.filters.minOutstanding",
                "Minimum Amount Outstanding (EUR)",
              )}
              onReset={
                draftFilters.min_outstanding !== "" &&
                draftFilters.min_outstanding != null
                  ? () => applyPatch({ min_outstanding: "" })
                  : null
              }
            >
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className={`bg-sidebar border-sidebar-border ${minInvalid ? "border-red-500" : ""}`}
                value={draftFilters.min_outstanding}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    min_outstanding: e.target.value,
                  }))
                }
              />
              {minInvalid && (
                <p className="text-xs text-red-600">
                  {t(
                    "finance.unpaidModules.filters.invalidAmount",
                    "Minimum amount must be 0 or greater.",
                  )}
                </p>
              )}
            </FilterSection>
          </div>
        </div>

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
            onClick={handleClearAll}
          >
            {t("studentManagement.filters.clearAll", "Clear All")}
          </Button>
          <Button
            className="w-full"
            onClick={handleApply}
            disabled={dateInvalid || minInvalid}
          >
            {t("studentManagement.filters.apply", "Apply Filters")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
