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
  useCertificateOfParticipationEligibility,
  useUpdateCertificateOfParticipationEligibility,
} from "@/store/useCertificateOfParticipationStore";
import CopEligibilityFilterDrawer from "./CopEligibilityFilterDrawer";
import {
  EMPTY_COP_ELIGIBILITY_FILTERS,
  countActiveCopEligibilityFilters,
} from "./copFilters";

export default function CopEligibilityTab() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [draftFilters, setDraftFilters] = useState({
    ...EMPTY_COP_ELIGIBILITY_FILTERS,
  });
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_COP_ELIGIBILITY_FILTERS,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);

  const activeFiltersCount = useMemo(
    () => countActiveCopEligibilityFilters(appliedFilters),
    [appliedFilters],
  );

  const params = useMemo(
    () => ({
      search: debouncedSearch,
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

  const { data: res, isLoading } =
    useCertificateOfParticipationEligibility(params);
  const updateMutation = useUpdateCertificateOfParticipationEligibility();

  const items = res?.data || [];
  const totalCount = res?.total_count || 0;
  const counts = res?.counts || { total: 0, enabled: 0, disabled: 0 };

  const allOnPageSelected =
    items.length > 0 && items.every((i) => selectedIds.includes(i._id));

  const toggleAllOnPage = (checked) => {
    setSelectedIds((prev) => {
      if (checked) {
        return [...new Set([...prev, ...items.map((i) => i._id)])];
      }
      const pageSet = new Set(items.map((i) => i._id));
      return prev.filter((id) => !pageSet.has(id));
    });
  };

  const toggleItem = (id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  };

  const handleBulkSelected = (eligible) => {
    if (selectedIds.length === 0) return;
    updateMutation.mutate(
      { program_ids: selectedIds, eligible },
      { onSuccess: () => setSelectedIds([]) },
    );
  };

  const handleFilterWide = (eligible) => {
    updateMutation.mutate({
      eligible,
      apply_to_filter: true,
      filters: {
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
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckSquare className="h-4 w-4 text-primary" />
          <span>
            {counts.enabled} of {counts.total} Post Academic Modules enabled (
            {counts.disabled} excluded)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={updateMutation.isPending}
                onClick={() => handleBulkSelected(true)}
              >
                <Check className="h-4 w-4 mr-1" />
                Enable Selected ({selectedIds.length})
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={updateMutation.isPending}
                onClick={() => handleBulkSelected(false)}
              >
                <Ban className="h-4 w-4 mr-1" />
                Disable Selected ({selectedIds.length})
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="secondary"
            disabled={updateMutation.isPending || items.length === 0}
            onClick={() => handleFilterWide(true)}
          >
            Enable All Matching
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={updateMutation.isPending || items.length === 0}
            onClick={() => handleFilterWide(false)}
          >
            Disable All Matching
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-72">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search PAM name or code..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <CopEligibilityFilterDrawer
          draftFilters={draftFilters}
          setDraftFilters={setDraftFilters}
          appliedFilters={appliedFilters}
          setAppliedFilters={setAppliedFilters}
          onAfterFilterChange={() => {
            setPage(1);
            setSelectedIds([]);
          }}
        />

        {activeFiltersCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const resetObj = { ...EMPTY_COP_ELIGIBILITY_FILTERS };
              setDraftFilters(resetObj);
              setAppliedFilters(resetObj);
              setPage(1);
              setSelectedIds([]);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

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
              <TableHead>Post Academic Module</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Program Mode</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>City</TableHead>
              <TableHead className="text-right">Certificate Eligible</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton rows={limit} columns={7} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  No Post Academic Modules found.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item._id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.includes(item._id)}
                      onCheckedChange={(checked) =>
                        toggleItem(item._id, Boolean(checked))
                      }
                    />
                  </TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-xs font-mono">
                    {item.program_code || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        item.is_online
                          ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50"
                          : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }
                    >
                      {item.is_online ? "Online" : "Offline"}
                    </Badge>
                  </TableCell>
                  <TableCell className="uppercase text-xs">
                    {item.language || "—"}
                  </TableCell>
                  <TableCell className="text-sm">{item.city || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Switch
                      checked={item.eligible}
                      disabled={updateMutation.isPending}
                      onCheckedChange={(checked) =>
                        updateMutation.mutate({
                          program_ids: [item._id],
                          eligible: checked,
                        })
                      }
                    />
                  </TableCell>
                </TableRow>
              ))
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
        selected={selectedIds.length}
      />
    </div>
  );
}
