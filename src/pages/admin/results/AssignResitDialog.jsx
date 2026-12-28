import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import {
  useGetResitPlannings,
  useAssignResitStudents,
  useAssignLegacyResitStudents,
} from "@/store/useResitStore";
import { formatInstant } from "@/utils/dateUtils";
import { toast } from "sonner";

const AssignResitDialog = ({
  open,
  onOpenChange,
  parentExamId,
  applicationIds = [],
  legacyResultIds = [],
  parentLegacyExamName = "",
  onAssigned,
}) => {
  const { t } = useTranslation();
  const [planningId, setPlanningId] = useState("");
  const isLegacy = legacyResultIds.length > 0;
  const { data, isLoading } = useGetResitPlannings(
    isLegacy
      ? { parent_legacy_exam_name: parentLegacyExamName, page: 1, limit: 50 }
      : { parent_exam: parentExamId, page: 1, limit: 50 },
    { enabled: open && (isLegacy ? !!parentLegacyExamName : !!parentExamId) },
  );
  const assign = useAssignResitStudents();
  const assignLegacy = useAssignLegacyResitStudents();
  const activeMutation = isLegacy ? assignLegacy : assign;

  const items = (data?.data || []).map((row) => ({
    _id: row._id,
    name: `${row.exam?.name || "Resit"} — ${
      row.exam_date ? formatInstant(row.exam_date, "DD-MM-YYYY") : ""
    } ${row.location || ""}`.trim(),
  }));

  const handleAssign = () => {
    if (!planningId) {
      toast.error(t("resultsManagement.resit.selectPlanning", "Select a resit planning"));
      return;
    }
    const payload = isLegacy
      ? { resit_planning_id: planningId, legacy_result_ids: legacyResultIds }
      : { resit_planning_id: planningId, application_ids: applicationIds };

    activeMutation.mutate(payload, {
      onSuccess: () => {
        setPlanningId("");
        onOpenChange(false);
        onAssigned?.();
      },
    });
  };

  const selectedCount = isLegacy ? legacyResultIds.length : applicationIds.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("resultsManagement.resit.assignTitle", "Assign resit exam")}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t("resultsManagement.resit.assignHint", {
            count: selectedCount,
            defaultValue: "Assign {{count}} selected student(s) to a planned resit.",
          })}
        </p>
        <SearchableSelect
          label={t("resultsManagement.resit.planning", "Resit planning")}
          placeholder={t("resultsManagement.resit.planningPlaceholder", "Select planning")}
          items={items}
          value={planningId}
          onChange={(value) => setPlanningId(value || "")}
          isLoading={isLoading}
          required
        />
        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            type="button"
            onClick={handleAssign}
            disabled={activeMutation.isPending}
          >
            {activeMutation.isPending
              ? t("common.saving", "Saving...")
              : t("resultsManagement.resit.assignBtn", "Assign resit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AssignResitDialog;
