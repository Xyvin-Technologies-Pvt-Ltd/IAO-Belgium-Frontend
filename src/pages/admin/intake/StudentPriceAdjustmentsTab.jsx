import { useState } from "react";
import moment from "moment";
import { ExternalLink, Eye, FileText, Lock, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { openSecureFile } from "@/utils/secureFile";
import {
  useStudentPriceAdjustments,
  useTogglePriceAdjustmentStatus,
} from "@/store/usePriceAdjustmentStore";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import LoadingState from "@/components/common/LoadingState";
import ErrorMessage from "@/components/common/ErrorMessage";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import PriceAdjustmentDialog from "./PriceAdjustmentDialog";

const formatAdjustmentValue = (adj) => {
  if (adj.adjustment_type === "percentage_off") return `${adj.value}% off`;
  if (adj.adjustment_type === "fixed_off") return `EUR ${Number(adj.value).toFixed(2)} off`;
  return `EUR ${Number(adj.value).toFixed(2)}`;
};

const StudentPriceAdjustmentsTab = ({ applicationId, durationUnit = "Year" }) => {
  const { data, isLoading, error, refetch } =
    useStudentPriceAdjustments(applicationId);
  const toggleMutation = useTogglePriceAdjustmentStatus();

  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);

  const adjustments = data?.data || [];

  const handleOpen = async (fileUrl, name) => {
    try {
      await openSecureFile(fileUrl, name || "document");
    } catch (err) {
      toast.error(err?.message || "Failed to open document");
    }
  };

  if (isLoading) return <LoadingState text="Loading..." />;
  if (error) {
    return (
      <ErrorMessage
        message={error?.message || "Failed to load pricing adjustments"}
        onRetry={refetch}
        variant="card"
      />
    );
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Target</TableHead>
            <TableHead>Adjustment</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Created By</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Status</TableHead>
            <TableHead className="text-right w-[90px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {adjustments.length > 0 ? (
            adjustments.map((adj) => {
              const target =
                adj.scope === "module"
                  ? adj.component?.name || "Module"
                  : `${durationUnit} ${adj.year} (All Modules)`;
              const creator = adj.created_by
                ? `${adj.created_by.last_name || ""} ${adj.created_by.first_name || ""}`.trim() ||
                  adj.created_by.email
                : "-";
              return (
                <TableRow key={adj._id}>
                  <TableCell className="font-medium max-w-[200px] truncate" title={target}>
                    {target}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {formatAdjustmentValue(adj)}
                  </TableCell>
                  <TableCell
                    className="max-w-[240px] truncate text-sm text-muted-foreground"
                    title={adj.reason_text || ""}
                  >
                    {adj.reason_text || "-"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap capitalize">
                    {creator}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {moment(adj.createdAt).format("DD-MM-YYYY")}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end">
                      <Switch
                        checked={Boolean(adj.is_active)}
                        disabled={toggleMutation.isPending}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({
                            id: adj._id,
                            is_active: checked,
                          })
                        }
                        title={adj.is_active ? "Active" : "Inactive"}
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewing(adj)}
                        title="View details"
                        className="p-1.5 rounded-md text-sidebar-foreground/60 hover:text-green-500 hover:bg-green-500/10 transition-colors cursor-pointer"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(adj)}
                        title="Edit adjustment"
                        className="p-1.5 rounded-md text-sidebar-foreground/60 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                      >
                        <Pencil size={15} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                No pricing adjustments yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {viewing && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
          <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Pricing Adjustment Details
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {viewing.scope === "module"
                    ? viewing.component?.name || "Module"
                    : `${durationUnit} ${viewing.year} (All Modules)`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="text-muted-foreground hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Adjustment</p>
                  <p className="font-semibold">{formatAdjustmentValue(viewing)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <p className="font-medium">
                    {viewing.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Created By</p>
                  <p className="font-medium">
                    {viewing.created_by
                      ? `${viewing.created_by.last_name || ""} ${viewing.created_by.first_name || ""}`.trim() ||
                        viewing.created_by.email
                      : "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {moment(viewing.createdAt).format("DD-MM-YYYY")}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground mb-1">Reason</p>
                <p className="whitespace-pre-wrap break-words text-gray-900 dark:text-white">
                  {viewing.reason_text || "-"}
                </p>
              </div>

              {viewing.attachments?.length > 0 && (
                <div className="border-t pt-4 space-y-2">
                  <p className="text-xs text-muted-foreground">Documents</p>
                  {viewing.attachments.map((att, idx) => (
                    <button
                      key={att._id || idx}
                      type="button"
                      onClick={() => handleOpen(att.file_url, att.name)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border hover:bg-muted transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText size={14} className="text-[#ff8904] shrink-0" />
                        <span className="truncate font-medium">{att.name}</span>
                      </span>
                      <ExternalLink size={13} className="text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {viewing.reference_document?.file_url && (
                <div className="border-t pt-4 space-y-2">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Lock size={11} /> Official Document
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpen(
                        viewing.reference_document.file_url,
                        viewing.reference_document.name,
                      )
                    }
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border bg-muted/40 hover:bg-muted transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Lock size={13} className="text-muted-foreground shrink-0" />
                      <span className="truncate font-medium">
                        {viewing.reference_document.name}
                      </span>
                    </span>
                    <ExternalLink size={13} className="text-muted-foreground shrink-0" />
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 border-t dark:border-white/20 flex justify-end">
              <Button variant="outline" onClick={() => setViewing(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <PriceAdjustmentDialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        applicationId={applicationId}
        editing={editing}
        durationUnit={durationUnit}
        onDone={() => refetch()}
      />
    </div>
  );
};

export default StudentPriceAdjustmentsTab;
