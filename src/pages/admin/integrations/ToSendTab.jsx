import { useState } from "react";
import { AlertTriangle, Building2, CheckCircle2, Eye, RefreshCw, RotateCcw, Send, Square, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import ErrorMessage from "@/components/common/ErrorMessage";
import {
  useGetExactToSend,
  useGetExactToSendPreview,
  useSendExactJob,
  useRetryExactJobs,
  useSendExactJobsMany,
  useGetExactMissing,
  useStopExactJob,
  useRestartExactJob,
  useStopExactJobsMany,
} from "@/store/useExactStore";
import MissingList from "./MissingList";
import CompanyEditDialog from "@/components/admin/student/CompanyEditDialog";

//* Failed view: why it failed (backend failed_category), worst-known first.
const FAILURE_CATEGORIES = ["check_exact", "no_gl", "multi_application", "customer", "blocked", "exact_rejected", "pdf", "other"];

const STATE_STYLES = {
  held: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  sending: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function money(value, currency) {
  if (value === null || value === undefined || value === "") return "—";
  return `${Number(value).toFixed(2)} ${currency || ""}`.trim();
}

function Field({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1 border-b last:border-b-0 dark:border-white/10">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right break-all">{children}</span>
    </div>
  );
}

function PreviewBody({ preview, t }) {
  const { plan, ok, skip, errors = [], warnings = [] } = preview;
  const k = (key, opts) => t(`integrations.exact.toSend.${key}`, opts);

  return (
    <div className="space-y-4 text-sm">
      {skip ? (
        <div className="rounded-md border border-gray-200 dark:border-white/10 bg-muted/50 px-3 py-2">
          {k("skipped", { message: skip.message || skip.reason })}
        </div>
      ) : ok ? (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {k("ready")}
        </div>
      ) : (
        <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-red-800 dark:text-red-300">
          <div className="flex items-center gap-2 font-medium">
            <XCircle className="h-4 w-4" />
            {k("blocked")}
          </div>
          <ul className="list-disc ml-6 mt-1 space-y-0.5">
            {errors.map((e, i) => (
              <li key={`${e.field}-${i}`}>
                <span className="font-mono text-xs">{e.field}</span>: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {warnings.length ? (
        <div className="rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            {k("warnings")}
          </div>
          <ul className="list-disc ml-6 mt-1 space-y-0.5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {plan && !skip ? (
        <>
          <div>
            <div className="font-medium mb-1">{k("header")}</div>
            <div className="rounded-md border dark:border-white/10 px-3 py-1">
              <Field label={k("record")}>
                {plan.kind_label} · <span className="font-mono">{plan.record?.uid}</span>
              </Field>
              <Field label={k("customer")}>
                {plan.customer?.kind === "company" ? k("customerCompany") : k("customerStudent")}:{" "}
                {plan.customer?.name || "—"}
                {plan.customer?.email ? ` (${plan.customer.email})` : ""}
                {plan.customer?.in_exact === true ? ` · ${k("inExact")}` : ""}
                {plan.customer?.in_exact === false ? ` · ${k("newInExact")}` : ""}
              </Field>
              <Field label={k("journal")}>{plan.journal}</Field>
              <Field label={k("entryDate")}>
                {plan.entry_date || "—"}
                {plan.entry_date_source ? (
                  <span className="text-muted-foreground"> ({plan.entry_date_source})</span>
                ) : null}
              </Field>
              <Field label={k("entryType")}>
                {plan.type === 21 ? k("typeCredit") : k("typeSale")}
              </Field>
              <Field label={k("description")}>{plan.description || "—"}</Field>
              <Field label={k("yourRef")}>
                <span className="font-mono">{plan.your_ref || "—"}</span>
                {plan.your_ref_source ? (
                  <span className="text-muted-foreground"> ({plan.your_ref_source})</span>
                ) : null}
              </Field>
              <Field label={k("currency")}>{plan.currency}</Field>
              <Field label={k("pdf")}>{plan.pdf?.filename || "—"}</Field>
              <Field label={k("totals")}>
                {plan.totals
                  ? `${money(plan.totals.net)} / ${money(plan.totals.vat)} / ${money(plan.totals.gross)}`
                  : "—"}
              </Field>
            </div>
          </div>

          <div>
            <div className="font-medium mb-1">{k("lines")}</div>
            <div className="rounded-md border dark:border-white/10 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{k("lineDescription")}</TableHead>
                    <TableHead className="text-right">{k("lineAmount")}</TableHead>
                    <TableHead>{k("lineGl")}</TableHead>
                    <TableHead>{k("lineVat")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(plan.lines || []).map((line, i) => (
                    <TableRow key={`${line.gl_code}-${i}`}>
                      <TableCell>{line.description || "—"}</TableCell>
                      <TableCell
                        className={`text-right whitespace-nowrap ${
                          Number(line.amount) < 0 ? "text-red-600 dark:text-red-400" : ""
                        }`}
                      >
                        {money(line.amount, plan.currency)}
                      </TableCell>
                      <TableCell className="font-mono">{line.gl_code || "—"}</TableCell>
                      <TableCell className="font-mono">{line.vat_code || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

//* Sub-views: Waiting (held / sending), Failed, Missing (should be in Exact but isn't).
const VIEWS = ["waiting", "failed", "missing"];

function ViewChips({ view, onViewChange, counts, k }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={view === v}
          onClick={() => onViewChange(v)}
          className={`rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
            view === v
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-gray-200 dark:border-white/10 text-muted-foreground hover:text-gray-900 dark:hover:text-white"
          }`}
        >
          {k(`views.${v}`)}
          {counts[v] ? ` (${counts[v]})` : ""}
        </button>
      ))}
    </div>
  );
}

const ToSendTab = ({
  isConnected,
  canModify,
  mode,
  filters = {},
  filtersActive = false,
  view = "waiting",
  onViewChange = () => {},
}) => {
  const { t } = useTranslation();
  const k = (key, opts) => t(`integrations.exact.toSend.${key}`, opts);
  const [previewJob, setPreviewJob] = useState(null);
  const [failedFilter, setFailedFilter] = useState(null);
  const [editCompanyId, setEditCompanyId] = useState(null);

  const { data, isLoading, isFetching, error, refetch } = useGetExactToSend(filters);
  const {
    data: previewResponse,
    isLoading: isPreviewLoading,
    error: previewError,
    refetch: refetchPreview,
  } = useGetExactToSendPreview(previewJob?.job_id);
  const { mutate: sendJob, isPending: isSending, variables: sendingJobId } = useSendExactJob();
  const { mutate: retryJobs, isPending: isRetrying } = useRetryExactJobs();
  const { mutate: sendMany, isPending: isSendingMany } = useSendExactJobsMany();
  const { mutate: stopJob, isPending: isStopping, variables: stoppingJobId } = useStopExactJob();
  const { mutate: restartJob, isPending: isRestarting, variables: restartingJobId } = useRestartExactJob();
  const { mutate: stopMany, isPending: isStoppingMany } = useStopExactJobsMany();

  const { data: missingCountResponse } = useGetExactMissing({ count_only: true, ...filters });

  const allRows = data?.data ?? [];
  const counts = data?.counts ?? {};
  const waiting = (counts.held || 0) + (counts.failed || 0);
  const viewCounts = {
    waiting: (counts.held || 0) + (counts.sending || 0),
    failed: counts.failed || 0,
    missing: missingCountResponse?.total_count || 0,
  };
  const failedRows = allRows.filter((row) => row.state === "failed");
  const failedCounts = failedRows.reduce((acc, row) => {
    const key = row.failed_category || "other";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const rows =
    view === "failed"
      ? failedRows.filter((row) => !failedFilter || (row.failed_category || "other") === failedFilter)
      : allRows.filter((row) => row.state !== "failed");
  const preview = previewResponse?.data;
  //* Company-billed record blocked by its company data (e.g. country): offer Edit company.
  const previewCompanyId =
    preview?.plan?.customer?.kind === "company" && preview.plan.customer.company_id && !preview?.ok
      ? preview.plan.customer.company_id
      : null;

  //* Waiting → "Send all shown": only rows still waiting (held), at most 200 per click.
  const heldShown = view === "waiting" ? rows.filter((row) => row.state === "held") : [];
  const handleSendShown = () => {
    const ids = heldShown.slice(0, 200).map((row) => row.job_id);
    if (!ids.length || !window.confirm(k("confirmSendAll", { count: ids.length }))) return;
    sendMany(ids);
  };

  //* Waiting → records in Sending (incl. retrying after an Exact error): stop them all.
  const sendingShown = view === "waiting" ? rows.filter((row) => row.state === "sending") : [];
  const handleStopShown = () => {
    const ids = sendingShown.slice(0, 200).map((row) => row.job_id);
    if (!ids.length || !window.confirm(k("confirmStopAll", { count: ids.length }))) return;
    stopMany(ids);
  };

  const handleRetryShown = () => {
    const ids = rows.map((row) => row.job_id);
    if (!ids.length || !window.confirm(k("confirmRetryAll", { count: ids.length }))) return;
    retryJobs(ids);
  };

  const handleSend = (row) => {
    sendJob(row.job_id, {
      onSuccess: () => {
        toast.success(`${row.record_uid || row.job_id}: ${k("sent")}`);
        setPreviewJob(null);
      },
    });
  };

  const actionLabel = (row) => (row.state === "failed" ? k("retry") : k("send"));

  if (view === "missing") {
    return (
      <div className="space-y-4">
        <ViewChips view={view} onViewChange={onViewChange} counts={viewCounts} k={k} />
        <MissingList
          key={JSON.stringify(filters)}
          isConnected={isConnected}
          canModify={canModify}
          filters={filters}
          filtersActive={filtersActive}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ViewChips view={view} onViewChange={onViewChange} counts={viewCounts} k={k} />
      {view === "waiting" && canModify && (heldShown.length || sendingShown.length) ? (
        <div className="flex flex-wrap justify-end gap-2">
          {sendingShown.length ? (
            <Button size="sm" variant="outline" onClick={handleStopShown} disabled={isStoppingMany}>
              <Square className="h-4 w-4 mr-2" />
              {k("stopAllSending", { count: Math.min(sendingShown.length, 200) })}
            </Button>
          ) : null}
          {heldShown.length ? (
            <Button size="sm" onClick={handleSendShown} disabled={isSendingMany || !isConnected}>
              <Send className={`h-4 w-4 mr-2 ${isSendingMany ? "animate-pulse" : ""}`} />
              {k("sendAllShown", { count: Math.min(heldShown.length, 200) })}
            </Button>
          ) : null}
        </div>
      ) : null}
      {view === "failed" && failedRows.length ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFailedFilter(null)}
              className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                failedFilter ? "border-gray-200 dark:border-white/10 text-muted-foreground" : "border-red-600 bg-red-600 text-white"
              }`}
            >
              {k("failedCategory.all")} ({failedRows.length})
            </button>
            {FAILURE_CATEGORIES.filter((cat) => failedCounts[cat]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFailedFilter(cat)}
                title={k(`failedCategoryHint.${cat}`)}
                className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                  failedFilter === cat ? "border-red-600 bg-red-600 text-white" : "border-gray-200 dark:border-white/10 text-muted-foreground"
                }`}
              >
                {k(`failedCategory.${cat}`)} ({failedCounts[cat]})
              </button>
            ))}
          </div>
          {canModify ? (
            <Button size="sm" variant="outline" onClick={handleRetryShown} disabled={!rows.length || isRetrying || !isConnected}>
              <RotateCcw className={`h-4 w-4 mr-2 ${isRetrying ? "animate-spin" : ""}`} />
              {k("retryAllShown", { count: rows.length })}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div
          className={`rounded-lg border px-4 py-3 text-sm flex-1 ${
            mode === "auto"
              ? "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200"
              : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
          }`}
        >
          {mode === "auto" ? k("bannerAuto") : k("banner", { count: waiting })}
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
          {k("refresh")}
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={3} columns={7} />
      ) : error ? (
        <ErrorMessage message={error?.message || k("loadFailed")} onRetry={refetch} variant="inline" />
      ) : rows.length === 0 && filtersActive ? (
        <div className="rounded-lg bg-muted/50 border dark:border-white/10 px-4 py-3 text-sm text-muted-foreground">
          {t("integrations.exact.filters.noMatch")}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {view === "failed" ? k("emptyFailed") : k("empty")}
        </div>
      ) : (
        <div className="border dark:border-white/10 rounded-lg overflow-x-auto">
          <Table className="w-full min-w-[1000px]">
            <TableHeader>
              <TableRow>
                <TableHead>{k("type")}</TableHead>
                <TableHead>{k("record")}</TableHead>
                <TableHead>{k("name")}</TableHead>
                <TableHead className="text-right">{t("integrations.exact.table.amount")}</TableHead>
                <TableHead>{k("date")}</TableHead>
                <TableHead>{k("status")}</TableHead>
                <TableHead className="text-right">{t("integrations.exact.table.action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const isNegative = Number(row.amount) < 0;
                const canSend = canModify && isConnected && row.state !== "sending";
                return (
                  <TableRow key={row.job_id}>
                    <TableCell className="whitespace-nowrap">{row.kind_label || row.job_name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-mono text-sm">{row.record_uid || "—"}</div>
                      {row.invoice_uid && row.invoice_uid !== row.record_uid ? (
                        <div className="font-mono text-xs text-muted-foreground">{row.invoice_uid}</div>
                      ) : null}
                      {row.transaction_id ? (
                        <div
                          className="font-mono text-xs text-muted-foreground max-w-[220px] truncate"
                          title={row.transaction_id}
                        >
                          {row.transaction_id}
                        </div>
                      ) : null}
                      {row.summary_error ? (
                        <div className="text-xs text-red-600 dark:text-red-400">{row.summary_error}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      <div className="truncate" title={row.name || undefined}>{row.name || "—"}</div>
                      <div className="text-xs text-muted-foreground truncate" title={row.email || undefined}>
                        {row.email || "—"}
                      </div>
                    </TableCell>
                    <TableCell
                      className={`text-right whitespace-nowrap font-medium ${
                        isNegative ? "text-red-600 dark:text-red-400" : ""
                      }`}
                    >
                      {money(row.amount, row.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div>{formatDate(row.date)}</div>
                      <div className="text-xs text-muted-foreground">{formatDateTime(row.queued_at)}</div>
                    </TableCell>
                    <TableCell className="max-w-[320px]">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          STATE_STYLES[row.state] || STATE_STYLES.held
                        }`}
                      >
                        {row.retrying
                          ? k("retrying", { n: row.attempts_made, max: row.attempts_max || "?" })
                          : k(`state.${row.state}`)}
                      </span>
                      {row.state === "held" && row.stopped_at ? (
                        <div className="text-xs text-muted-foreground mt-1">{k("stoppedNote", { at: formatDateTime(row.stopped_at) })}</div>
                      ) : null}
                      {row.last_error ? (
                        <div className="text-xs text-red-700 dark:text-red-300 mt-1 break-words">
                          {k("lastError")}: {row.last_error}
                        </div>
                      ) : null}
                      {row.retrying && row.next_try_at ? (
                        <div className="text-xs text-muted-foreground mt-0.5">{k("nextTry", { at: formatDateTime(row.next_try_at) })}</div>
                      ) : null}
                      {row.failed_reason ? (
                        <div className="text-xs text-red-700 dark:text-red-300 mt-1 break-words">
                          {row.failed_reason}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap space-x-1">
                      {canModify && row.state === "sending" ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => stopJob(row.job_id)}
                            disabled={isStopping && stoppingJobId === row.job_id}
                            title={k("stopHint")}
                          >
                            <Square className="h-3.5 w-3.5 mr-1.5" />
                            {k("stop")}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => restartJob(row.job_id)}
                            disabled={!isConnected || (isRestarting && restartingJobId === row.job_id)}
                            title={k("sendAgainHint")}
                          >
                            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                            {k("sendAgain")}
                          </Button>
                        </>
                      ) : null}
                      {/* Send / Retry live in the preview, so every record is
                          looked at before it goes to Exact. */}
                      <Button
                        variant={canSend && row.state !== "sending" ? "outline" : "ghost"}
                        size="sm"
                        onClick={() => setPreviewJob(row)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1.5" />
                        {isSending && sendingJobId === row.job_id ? k("sendingNow") : k("preview")}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={Boolean(previewJob)} onOpenChange={(open) => !open && !isSending && setPreviewJob(null)}>
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{k("previewTitle")}</DialogTitle>
            <DialogDescription>
              {previewJob ? `${previewJob.kind_label || previewJob.job_name} · ${previewJob.record_uid || previewJob.job_id}` : null}
            </DialogDescription>
          </DialogHeader>

          {isPreviewLoading ? (
            <p className="text-sm text-muted-foreground">{k("previewLoading")}</p>
          ) : previewError ? (
            <ErrorMessage message={previewError?.message || k("previewFailed")} variant="inline" />
          ) : preview ? (
            <PreviewBody preview={preview} t={t} />
          ) : null}

          <div className="flex justify-end gap-3 mt-4">
            {canModify && previewCompanyId ? (
              <Button variant="outline" onClick={() => setEditCompanyId(previewCompanyId)} disabled={isSending}>
                <Building2 className="h-4 w-4 mr-2" />
                {k("editCompany")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setPreviewJob(null)} disabled={isSending}>
              {k("close")}
            </Button>
            {canModify && previewJob ? (
              <Button
                onClick={() => handleSend(previewJob)}
                disabled={
                  isSending ||
                  !isConnected ||
                  previewJob.state === "sending" ||
                  !preview?.ok
                }
              >
                <Send className="h-4 w-4 mr-2" />
                {isSending ? k("sendingNow") : actionLabel(previewJob)}
              </Button>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <CompanyEditDialog
        companyId={editCompanyId}
        onClose={() => setEditCompanyId(null)}
        onSaved={() => refetchPreview()}
      />
    </div>
  );
};

export default ToSendTab;
