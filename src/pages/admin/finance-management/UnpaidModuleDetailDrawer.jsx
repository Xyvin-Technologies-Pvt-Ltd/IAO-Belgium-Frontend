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
import StatusBadge from "@/components/StatusBadge";
import { formatTZ } from "@/utils/dateUtils";
import { useGetUnpaidModulesModuleDetail } from "@/store/usePaymentStore";
import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";

const formatDate = (value) => (value ? formatTZ(value, "DD-MM-YYYY") : "-");

const formatMoney = (val, currency = "EUR") =>
  `${currency} ${Number(val || 0).toFixed(2)}`;

export default function UnpaidModuleDetailDrawer({
  moduleRow,
  queryFilters,
  open,
  onOpenChange,
}) {
  const { t } = useTranslation();
  const planningId = moduleRow?.planning_id;

  const { data, isLoading, error, refetch } = useGetUnpaidModulesModuleDetail(
    open ? planningId : null,
    queryFilters,
  );

  const detail = data?.data || moduleRow;
  const students = data?.data?.students || [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-5xl p-0 bg-sidebar flex flex-col h-full max-h-screen"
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
                  background: "rgba(14,165,233,0.10)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <BookOpen size={22} color="#0ea5e9" />
              </div>
              <div>
                <SheetTitle className="text-base font-semibold text-sidebar-foreground">
                  {detail?.module_name || "-"}
                </SheetTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {detail?.session_dates?.length
                    ? detail.session_dates.map(formatDate).join(", ")
                    : `${formatDate(detail?.module_date)}${
                        detail?.module_end_date && detail?.module_end_date !== detail?.module_date
                          ? ` – ${formatDate(detail.module_end_date)}`
                          : ""
                      }`}{" "}
                  • {detail?.campus_name || "-"} • {detail?.programme_name || "-"}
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
                <TableHead>{t("common.studentName", "Student Name")}</TableHead>
                <TableHead>{t("studentManagement.table.uid", "Student ID")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.programme", "Programme")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.cohort", "Cohort")}</TableHead>
                <TableHead className="text-right">{t("finance.unpaidModules.columns.amountDue", "Amount Due")}</TableHead>
                <TableHead className="text-right">{t("finance.unpaidModules.columns.amountPaid", "Amount Paid")}</TableHead>
                <TableHead className="text-right">{t("finance.unpaidModules.columns.amountOutstanding", "Outstanding")}</TableHead>
                <TableHead>{t("finance.unpaidModules.columns.dueDate", "Due Date")}</TableHead>
                <TableHead>{t("common.status.label", "Status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton rows={4} columns={9} />
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center p-6">
                    <ErrorMessage
                      message={error?.message || t("common.loadFailed", "Failed to load details")}
                      onRetry={refetch}
                      variant="inline"
                    />
                  </TableCell>
                </TableRow>
              ) : students.length > 0 ? (
                students.map((stu) => (
                  <TableRow key={`${stu.student_id}-${stu.application_id}`}>
                    <TableCell className="font-medium capitalize">
                      {stu.student_name || "-"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {stu.student_uid || "-"}
                    </TableCell>
                    <TableCell>{stu.programme_name || "-"}</TableCell>
                    <TableCell>{stu.cohort_name || "-"}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(stu.amount_due, stu.currency)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(stu.amount_paid, stu.currency)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap font-semibold text-red-600 dark:text-red-400">
                      {formatMoney(stu.amount_outstanding, stu.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(stu.due_date)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={stu.payment_status || "unpaid"} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                    {t("finance.unpaidModules.emptyStudents", "No owing students found")}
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
