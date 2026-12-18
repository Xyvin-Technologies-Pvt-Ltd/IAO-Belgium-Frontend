import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import ErrorMessage from "@/components/common/ErrorMessage";
import { formatTZ } from "@/utils/dateUtils";
import { useGetUnpaidModulesStudentDetail } from "@/store/usePaymentStore";
import { useTranslation } from "react-i18next";
import { UserCircle } from "lucide-react";

const formatDate = (value) => (value ? formatTZ(value, "DD-MM-YYYY") : "-");

const formatSessionDates = (mod) => {
  const dates = mod?.session_dates?.length
    ? mod.session_dates
    : mod?.module_date
      ? [mod.module_date]
      : [];
  return dates.length ? dates.map(formatDate).join(", ") : "-";
};

const formatMoney = (val, currency = "EUR") =>
  `${currency} ${Number(val || 0).toFixed(2)}`;

export default function UnpaidStudentDetailDrawer({
  student,
  queryFilters,
  open,
  onOpenChange,
}) {
  const { t } = useTranslation();
  const studentId = student?.student_id;

  const { data, isLoading, error, refetch } = useGetUnpaidModulesStudentDetail(
    open ? studentId : null,
    queryFilters,
  );

  const detail = data?.data || student;
  const modules = data?.data?.modules || [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl p-0 bg-sidebar flex flex-col h-full max-h-screen"
      >
        <SheetHeader
          className="p-6 pb-5 pr-14 shrink-0"
          style={{ borderBottom: "1px solid var(--sidebar-border, #e8edf3)" }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: "rgba(239,68,68,0.10)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <UserCircle size={22} color="#ef4444" />
              </div>
              <div>
                <SheetTitle className="text-base font-semibold text-sidebar-foreground capitalize">
                  {detail?.student_name || "-"}
                </SheetTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {detail?.student_uid || "-"} • {detail?.programme_name || "-"} •{" "}
                  {detail?.campus_name || "-"}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {t("finance.unpaidModules.columns.totalOutstanding", "Total Outstanding")}
              </p>
              <p className="text-lg font-bold text-red-600 dark:text-red-400">
                {formatMoney(detail?.total_outstanding, detail?.currency)}
              </p>
            </div>
          </div>
        </SheetHeader>

        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("finance.unpaidModules.columns.moduleName", "Module Name")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.moduleDate", "Module Date")}</TableHead>
                <TableHead className="text-right">{t("common.amount", "Amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton rows={4} columns={3} />
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center p-6">
                    <ErrorMessage
                      message={error?.message || t("common.loadFailed", "Failed to load details")}
                      onRetry={refetch}
                      variant="inline"
                    />
                  </TableCell>
                </TableRow>
              ) : modules.length > 0 ? (
                modules.map((mod) => (
                  <TableRow key={`${mod.planning_id}-${mod.application_id}`}>
                    <TableCell className="font-medium">
                      {mod.module_name || "-"}
                      {mod.cohort_name && mod.cohort_name !== "-" && (
                        <span className="block text-xs text-muted-foreground font-normal">
                          {mod.cohort_name}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal">
                      {formatSessionDates(mod)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap font-semibold text-red-600 dark:text-red-400">
                      {formatMoney(mod.amount_outstanding, mod.currency)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                    {t("finance.unpaidModules.emptyDetail", "No unpaid modules found")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </SheetContent>
    </Sheet>
  );
}
