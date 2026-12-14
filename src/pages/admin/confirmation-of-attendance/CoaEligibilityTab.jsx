import { useMemo, useState } from "react";
import { Ban, Check, CheckSquare, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import { Pagination } from "@/components/ui/table/Pagination";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useConfirmationOfAttendanceEligibility,
  useUpdateConfirmationOfAttendanceEligibility,
} from "@/store/useConfirmationOfAttendanceStore";
import CoaEligibilityFilterDrawer from "./CoaEligibilityFilterDrawer";
import {
  EMPTY_COA_ELIGIBILITY_FILTERS,
  countActiveEligibilityFilters,
} from "./coaFilters";

export default function CoaEligibilityTab() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [draftFilters, setDraftFilters] = useState({
    ...EMPTY_COA_ELIGIBILITY_FILTERS,
  });
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_COA_ELIGIBILITY_FILTERS,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedMap, setSelectedMap] = useState({});

  const activeFiltersCount = useMemo(
    () => countActiveEligibilityFilters(appliedFilters),
    [appliedFilters],
  );

  const params = useMemo(
    () => ({
      search: debouncedSearch,
      program_type:
        appliedFilters.program_type === "all" ? "" : appliedFilters.program_type,
      eligible: appliedFilters.eligible || "all",
      language:
        appliedFilters.language === "all" ? "" : appliedFilters.language,
      city: appliedFilters.city === "all" ? "" : appliedFilters.city,
      is_online:
        appliedFilters.is_online === "all" ? "" : appliedFilters.is_online,
      page,
      limit,
    }),
    [debouncedSearch, appliedFilters, page, limit],
  );

  const { data: res, isLoading } = useConfirmationOfAttendanceEligibility(params);
  const updateMutation = useUpdateConfirmationOfAttendanceEligibility();

  const items = res?.data || [];
  const totalCount = res?.total_count || 0;
  const enabledCount = res?.enabled_count || 0;

  const selectedItems = Object.values(selectedMap);
  const allOnPageSelected =
    items.length > 0 && items.every((i) => Boolean(selectedMap[i._id]));

  const toggleAllOnPage = (checked) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (checked) next[item._id] = item;
        else delete next[item._id];
      }
      return next;
    });
  };

  const toggleItem = (item, checked) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (checked) next[item._id] = item;
      else delete next[item._id];
      return next;
    });
  };

  const handleBulkSelected = (eligible) => {
    const program_ids = selectedItems
      .filter((i) => i.item_type === "program")
      .map((i) => i._id);
    const skill_day_ids = selectedItems
      .filter((i) => i.item_type === "standalone")
      .map((i) => i._id);
    if (program_ids.length === 0 && skill_day_ids.length === 0) return;

    updateMutation.mutate(
      { program_ids, skill_day_ids, eligible },
      { onSuccess: () => setSelectedMap({}) },
    );
  };

  const handleFilterWide = (eligible) => {
    updateMutation.mutate({
      eligible,
      apply_to_filter: true,
      filters: {
        source_type: "all",
        program_type:
          appliedFilters.program_type === "all"
            ? ""
            : appliedFilters.program_type,
        language:
          appliedFilters.language === "all" ? "" : appliedFilters.language,
        city: appliedFilters.city === "all" ? "" : appliedFilters.city,
        is_online:
          appliedFilters.is_online === "all" ? "" : appliedFilters.is_online,
        search: debouncedSearch,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search programmes or standalone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <CoaEligibilityFilterDrawer
            draftFilters={draftFilters}
            setDraftFilters={setDraftFilters}
            appliedFilters={appliedFilters}
            setAppliedFilters={setAppliedFilters}
            onAfterFilterChange={() => {
              setPage(1);
              setSelectedMap({});
            }}
          />

          {activeFiltersCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const resetObj = { ...EMPTY_COA_ELIGIBILITY_FILTERS };
                setDraftFilters(resetObj);
                setAppliedFilters(resetObj);
                setPage(1);
                setSelectedMap({});
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium bg-muted px-2.5 py-1.5 rounded-md">
            {enabledCount} enabled of {totalCount} matching
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={updateMutation.isPending || totalCount === 0}
            onClick={() => handleFilterWide(true)}
          >
            <CheckSquare className="h-3.5 w-3.5 mr-1" />
            Enable all
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={updateMutation.isPending || totalCount === 0}
            onClick={() => handleFilterWide(false)}
          >
            <Ban className="h-3.5 w-3.5 mr-1" />
            Disable all
          </Button>
        </div>
      </div>

      {selectedItems.length > 0 && (
        <div className="flex items-center justify-between bg-muted/60 border rounded-md px-4 py-2">
          <span className="text-sm font-medium">
            {selectedItems.length} selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => handleBulkSelected(true)}
            >
              <Check className="h-3.5 w-3.5 mr-1" />
              Enable selected
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={updateMutation.isPending}
              onClick={() => handleBulkSelected(false)}
            >
              Disable selected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedMap({})}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      <div className="border rounded-lg overflow-hidden bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allOnPageSelected}
                  onCheckedChange={toggleAllOnPage}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>City / Mode</TableHead>
              <TableHead className="text-right">Eligible</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton rows={limit} columns={6} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground"
                >
                  No programmes or standalone modules match the current filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const checked = Boolean(selectedMap[item._id]);
                const isEnabled = Boolean(item.confirmation_of_attendance_eligible);
                return (
                  <TableRow key={`${item.item_type}-${item._id}`}>
                    <TableCell>
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => toggleItem(item, Boolean(v))}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {item.program_code || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.item_type === "standalone"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {item.program_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.is_online ? (
                        <Badge variant="outline">Online</Badge>
                      ) : (
                        item.city?.name || "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={isEnabled}
                        disabled={updateMutation.isPending}
                        onCheckedChange={(val) =>
                          updateMutation.mutate({
                            program_ids:
                              item.item_type === "program" ? [item._id] : [],
                            skill_day_ids:
                              item.item_type === "standalone" ? [item._id] : [],
                            eligible: val,
                          })
                        }
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={limit}
        setRowsPerPage={setLimit}
        totalRows={totalCount}
        selected={selectedItems.length}
      />
    </div>
  );
}
