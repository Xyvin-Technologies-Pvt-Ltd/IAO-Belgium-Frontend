import { useCallback, useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import {
  useGetAllCities,
  useGetAllLanguages,
} from "@/store/useDropdownStore";
import {
  COA_PROGRAM_TYPE_OPTIONS,
  EMPTY_COA_ELIGIBILITY_FILTERS,
  countActiveEligibilityFilters,
} from "./coaFilters";
import { CoaFilterSheet, FilterSection } from "./CoaFilterSheet";

const CoaEligibilityFilterDrawer = ({
  draftFilters,
  setDraftFilters,
  appliedFilters,
  setAppliedFilters,
  onAfterFilterChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [citySearchTerm, setCitySearchTerm] = useState("");

  const activeFiltersCount = useMemo(
    () => countActiveEligibilityFilters(appliedFilters),
    [appliedFilters],
  );

  const { data: languagesData } = useGetAllLanguages({}, { enabled: isOpen });
  const { data: citiesData, isLoading: citiesLoading } = useGetAllCities(
    citySearchTerm ? { search: citySearchTerm } : {},
    { enabled: isOpen },
  );

  const rawCities = citiesData?.data;
  const cityItems = useMemo(() => {
    const items = [{ _id: "all", name: "All cities" }];
    if (Array.isArray(rawCities)) {
      for (const c of rawCities) {
        items.push({ _id: c._id, name: c.name });
      }
    }
    return items;
  }, [rawCities]);

  const isSet = useCallback(
    (key) =>
      Boolean(
        (draftFilters?.[key] && draftFilters[key] !== "all") ||
          (appliedFilters?.[key] && appliedFilters[key] !== "all"),
      ),
    [draftFilters, appliedFilters],
  );

  const applyPatch = (patch) => {
    setDraftFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenChange = (open) => {
    setIsOpen(open);
    if (open) {
      setDraftFilters(appliedFilters);
    }
  };

  const handleClearAll = () => {
    const resetObj = { ...EMPTY_COA_ELIGIBILITY_FILTERS };
    setDraftFilters(resetObj);
    setAppliedFilters(resetObj);
    onAfterFilterChange?.();
  };

  const handleApply = () => {
    setAppliedFilters(draftFilters);
    onAfterFilterChange?.();
    setIsOpen(false);
  };

  return (
    <CoaFilterSheet
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      activeFiltersCount={activeFiltersCount}
      title="Filter Eligibility"
      subtitle="Narrow down programmes and standalone modules"
      onClearAll={handleClearAll}
      onApply={handleApply}
    >
      <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
        <FilterSection
          label="Programme type"
          onReset={
            isSet("program_type")
              ? () => applyPatch({ program_type: "all" })
              : null
          }
        >
          <Select
            value={draftFilters?.program_type || "all"}
            onValueChange={(val) => applyPatch({ program_type: val })}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue placeholder="All programme types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All programme types</SelectItem>
              {COA_PROGRAM_TYPE_OPTIONS.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterSection>

        <FilterSection
          label="Eligibility status"
          onReset={
            isSet("eligible") ? () => applyPatch({ eligible: "all" }) : null
          }
        >
          <Select
            value={draftFilters?.eligible || "all"}
            onValueChange={(val) => applyPatch({ eligible: val })}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="true">Enabled</SelectItem>
              <SelectItem value="false">Disabled</SelectItem>
            </SelectContent>
          </Select>
        </FilterSection>

        <FilterSection
          label="Language"
          onReset={
            isSet("language") ? () => applyPatch({ language: "all" }) : null
          }
        >
          <Select
            value={draftFilters?.language || "all"}
            onValueChange={(val) => applyPatch({ language: val })}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue placeholder="All languages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All languages</SelectItem>
              {(languagesData?.data || []).map((lang) => (
                <SelectItem key={lang._id} value={lang._id}>
                  {lang.name}
                  {lang.code ? ` (${String(lang.code).toUpperCase()})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterSection>

        <FilterSection
          label="City"
          onReset={isSet("city") ? () => applyPatch({ city: "all" }) : null}
        >
          <SearchableSelect
            placeholder="All cities"
            searchPlaceholder="Search cities..."
            items={cityItems}
            value={draftFilters?.city === "all" ? "" : draftFilters?.city || ""}
            onChange={(val) => applyPatch({ city: val || "all" })}
            onSearch={setCitySearchTerm}
            isLoading={citiesLoading}
            className="w-full"
          />
        </FilterSection>

        <FilterSection
          label="Program mode"
          onReset={
            isSet("is_online") ? () => applyPatch({ is_online: "all" }) : null
          }
        >
          <Select
            value={draftFilters?.is_online || "all"}
            onValueChange={(val) => applyPatch({ is_online: val })}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue placeholder="All modes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modes</SelectItem>
              <SelectItem value="true">Online</SelectItem>
              <SelectItem value="false">Offline</SelectItem>
            </SelectContent>
          </Select>
        </FilterSection>
      </div>
    </CoaFilterSheet>
  );
};

export default CoaEligibilityFilterDrawer;
