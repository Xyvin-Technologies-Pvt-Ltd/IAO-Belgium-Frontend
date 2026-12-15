import { useCallback, useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import ClearableDateInput from "@/components/admin/ClearableDateInput";
import {
  CoaFilterSheet,
  FilterSection,
} from "@/pages/admin/confirmation-of-attendance/CoaFilterSheet";
import {
  useGetAllAcademicYears,
  useGetAllCities,
  useGetAllLanguages,
  useGetAllPrograms,
  useGetBatches,
  useGetComponents,
} from "@/store/useDropdownStore";
import { EMPTY_COP_FILTERS, countActiveCopFilters } from "./copFilters";

const PAM_PROGRAM_TYPE = "Post Academic Module";

const formatBatchLabel = (batch) => {
  const name = batch?.name || "Untitled group";
  const status = batch?.status;
  if (status === "open" || status === "closed") {
    return `${name} (${status})`;
  }
  return name;
};

const CopFilterDrawer = ({
  draftFilters,
  setDraftFilters,
  appliedFilters,
  setAppliedFilters,
  isNotIssuedSegment = false,
  onAfterFilterChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [programSearchTerm, setProgramSearchTerm] = useState("");
  const [componentSearchTerm, setComponentSearchTerm] = useState("");
  const [citySearchTerm, setCitySearchTerm] = useState("");

  const selectedProgramId =
    draftFilters?.program && draftFilters.program !== "all"
      ? draftFilters.program
      : null;

  const activeFiltersCount = useMemo(
    () => countActiveCopFilters(appliedFilters, isNotIssuedSegment),
    [appliedFilters, isNotIssuedSegment],
  );

  const issuedRangeInvalid = Boolean(
    !isNotIssuedSegment &&
      draftFilters.issued_from &&
      draftFilters.issued_to &&
      draftFilters.issued_to < draftFilters.issued_from,
  );

  const endRangeInvalid = Boolean(
    isNotIssuedSegment &&
      draftFilters.end_from &&
      draftFilters.end_to &&
      draftFilters.end_to < draftFilters.end_from,
  );

  const hasInvalidDateRange = issuedRangeInvalid || endRangeInvalid;

  const draftLanguage = draftFilters?.language;
  const draftCity = draftFilters?.city;
  const draftIsOnline = draftFilters?.is_online;

  const programFilter = useMemo(() => {
    const f = { program_type: PAM_PROGRAM_TYPE };
    if (draftLanguage && draftLanguage !== "all") {
      f.language = draftLanguage;
    }
    if (draftCity && draftCity !== "all") {
      f.city = draftCity;
    }
    if (draftIsOnline === "true" || draftIsOnline === "false") {
      f.is_online = draftIsOnline;
    }
    if (programSearchTerm) {
      f.search = programSearchTerm;
    }
    return f;
  }, [draftLanguage, draftCity, draftIsOnline, programSearchTerm]);

  const { data: programsData, isLoading: programsLoading } = useGetAllPrograms(
    programFilter,
    { enabled: isOpen },
  );

  const { data: batchesData, isLoading: batchesLoading } = useGetBatches(
    selectedProgramId,
    { include_closed: true },
    { enabled: isOpen && !!selectedProgramId },
  );

  const { data: componentsData, isLoading: componentsLoading } = useGetComponents(
    {
      program: selectedProgramId,
      type: "module",
      status: true,
      ...(componentSearchTerm ? { search: componentSearchTerm } : {}),
    },
    { enabled: isOpen && !!selectedProgramId },
  );

  const { data: academicYearsData } = useGetAllAcademicYears(
    {},
    { enabled: isOpen },
  );
  const { data: languagesData } = useGetAllLanguages({}, { enabled: isOpen });
  const { data: citiesData, isLoading: citiesLoading } = useGetAllCities(
    citySearchTerm ? { search: citySearchTerm } : {},
    { enabled: isOpen },
  );

  const rawPrograms = programsData?.data;
  const programItems = useMemo(() => {
    const items = [{ _id: "all", name: "All PAM programmes" }];
    if (Array.isArray(rawPrograms)) {
      for (const p of rawPrograms) {
        const details = [p.name, p.city?.name, p.language?.name]
          .filter(Boolean)
          .join(" - ");
        items.push({
          _id: p._id,
          name: details || p.name,
        });
      }
    }
    return items;
  }, [rawPrograms]);

  const rawComponents = componentsData?.data;
  const componentItems = useMemo(() => {
    const items = [{ _id: "all", name: "All modules" }];
    if (Array.isArray(rawComponents)) {
      for (const c of rawComponents) {
        items.push({
          _id: c._id,
          name: c.year ? `${c.name} (Year ${c.year})` : c.name,
        });
      }
    }
    return items;
  }, [rawComponents]);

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

  const handleProgramChange = (val) => {
    setDraftFilters((prev) => ({
      ...prev,
      program: val || "all",
      batch: "all",
      component: "all",
    }));
  };

  const handleClearAll = () => {
    const resetObj = { ...EMPTY_COP_FILTERS };
    setDraftFilters(resetObj);
    setAppliedFilters(resetObj);
    onAfterFilterChange?.();
  };

  const handleApply = () => {
    if (hasInvalidDateRange) return;
    setAppliedFilters(draftFilters);
    onAfterFilterChange?.();
    setIsOpen(false);
  };

  return (
    <CoaFilterSheet
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      activeFiltersCount={activeFiltersCount}
      title="Filter Certificates"
      subtitle="Narrow down by PAM programme, batch, and more"
      onClearAll={handleClearAll}
      onApply={handleApply}
      applyDisabled={hasInvalidDateRange}
    >
      <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
        <FilterSection
          label="PAM Programme"
          onReset={
            isSet("program")
              ? () =>
                  applyPatch({
                    program: "all",
                    batch: "all",
                    component: "all",
                  })
              : null
          }
        >
          <SearchableSelect
            placeholder="All PAM programmes"
            searchPlaceholder="Search PAM programmes..."
            items={programItems}
            value={draftFilters?.program === "all" ? "" : draftFilters?.program || ""}
            onChange={handleProgramChange}
            onSearch={setProgramSearchTerm}
            isLoading={programsLoading}
            className="w-full"
          />
        </FilterSection>

        <FilterSection
          label="Batch / Group"
          onReset={isSet("batch") ? () => applyPatch({ batch: "all" }) : null}
        >
          <Select
            value={draftFilters?.batch || "all"}
            onValueChange={(val) => applyPatch({ batch: val })}
            disabled={!selectedProgramId}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue
                placeholder={
                  selectedProgramId ? "All batches" : "Select a PAM programme first"
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All batches</SelectItem>
              {batchesLoading ? (
                <SelectItem value="__loading" disabled>
                  Loading...
                </SelectItem>
              ) : (
                (batchesData?.data || []).map((batch) => (
                  <SelectItem key={batch._id} value={batch._id}>
                    {formatBatchLabel(batch)}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </FilterSection>

        <FilterSection
          label="Module"
          onReset={isSet("component") ? () => applyPatch({ component: "all" }) : null}
        >
          <SearchableSelect
            placeholder={
              selectedProgramId ? "All modules" : "Select a PAM programme first"
            }
            searchPlaceholder="Search modules..."
            items={componentItems}
            value={
              draftFilters?.component === "all" ? "" : draftFilters?.component || ""
            }
            onChange={(val) => applyPatch({ component: val || "all" })}
            onSearch={setComponentSearchTerm}
            isLoading={componentsLoading}
            disabled={!selectedProgramId}
            className="w-full"
          />
        </FilterSection>
      </div>

      <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
        <FilterSection
          label="Academic year"
          onReset={
            isSet("academic_year")
              ? () => applyPatch({ academic_year: "all" })
              : null
          }
        >
          <Select
            value={draftFilters?.academic_year || "all"}
            onValueChange={(val) => applyPatch({ academic_year: val })}
          >
            <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
              <SelectValue placeholder="All academic years" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All academic years</SelectItem>
              {(academicYearsData?.data || []).map((acad) => (
                <SelectItem key={acad._id} value={acad.name}>
                  {acad.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterSection>

        <FilterSection
          label="Language"
          onReset={isSet("language") ? () => applyPatch({ language: "all" }) : null}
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
          onReset={isSet("is_online") ? () => applyPatch({ is_online: "all" }) : null}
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

      {!isNotIssuedSegment ? (
        <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
          <FilterSection
            label="Issued date"
            onReset={
              draftFilters.issued_from ||
              draftFilters.issued_to ||
              appliedFilters.issued_from ||
              appliedFilters.issued_to
                ? () => applyPatch({ issued_from: "", issued_to: "" })
                : null
            }
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  From
                </p>
                <ClearableDateInput
                  value={draftFilters.issued_from}
                  onChange={(val) => applyPatch({ issued_from: val })}
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  To
                </p>
                <ClearableDateInput
                  value={draftFilters.issued_to}
                  min={draftFilters.issued_from}
                  invalid={issuedRangeInvalid}
                  onChange={(val) => applyPatch({ issued_to: val })}
                />
                {issuedRangeInvalid && (
                  <p className="text-xs text-red-600">
                    End date cannot be earlier than the start date.
                  </p>
                )}
              </div>
            </div>
          </FilterSection>
        </div>
      ) : (
        <div className="bg-sidebar rounded-xl p-5 border border-sidebar-border space-y-4">
          <FilterSection
            label="Attendance"
            onReset={
              isSet("has_present_attendance")
                ? () => applyPatch({ has_present_attendance: "all" })
                : null
            }
          >
            <Select
              value={draftFilters?.has_present_attendance || "all"}
              onValueChange={(val) => applyPatch({ has_present_attendance: val })}
            >
              <SelectTrigger className="w-full bg-sidebar border-sidebar-border">
                <SelectValue placeholder="All attendance states" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All attendance states</SelectItem>
                <SelectItem value="true">Marked present</SelectItem>
                <SelectItem value="false">Not marked</SelectItem>
              </SelectContent>
            </Select>
          </FilterSection>

          <FilterSection
            label="PAM end date"
            onReset={
              draftFilters.end_from ||
              draftFilters.end_to ||
              appliedFilters.end_from ||
              appliedFilters.end_to
                ? () => applyPatch({ end_from: "", end_to: "" })
                : null
            }
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  From
                </p>
                <ClearableDateInput
                  value={draftFilters.end_from}
                  onChange={(val) => applyPatch({ end_from: val })}
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  To
                </p>
                <ClearableDateInput
                  value={draftFilters.end_to}
                  min={draftFilters.end_from}
                  invalid={endRangeInvalid}
                  onChange={(val) => applyPatch({ end_to: val })}
                />
                {endRangeInvalid && (
                  <p className="text-xs text-red-600">
                    End date cannot be earlier than the start date.
                  </p>
                )}
              </div>
            </div>
          </FilterSection>
        </div>
      )}
    </CoaFilterSheet>
  );
};

export default CopFilterDrawer;
