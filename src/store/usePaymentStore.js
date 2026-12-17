import { downloadCsv } from "@/utils/exportCsv";
import {
  getPayments,
  getAnalyticsByCity,
  getAnalyticsByCityList,
  getAnalyticsByProgram,
  getAnalyticsByProgramList,
  getAnalyticsByBatch,
  getAnalyticsByBatchList,
  getAnalyticsByModuleList,
  getAnalyticsByStudent,
  exportAnalyticsCityCsv,
  exportAnalyticsProgramCsv,
  exportAnalyticsBatchCsv,
  exportAnalyticsModuleCsv,
  exportInvoicesCsv,
  getUnpaidModulesByStudent,
  getUnpaidModulesStudentDetail,
  getUnpaidModulesByModule,
  getUnpaidModulesModuleDetail,
  exportUnpaidModulesReport,
  createPayment,
  getTransactionLogs,
  getKmoApplications,
  updateKmoStatus,
  updateKmoProjectNumber,
  getInvoicePrintHtml,
  getInvoicePdf,
} from "@/api/paymentApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n/config";

const triggerBlobDownload = (blobData, filename) => {
  const url = window.URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.parentNode.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const useGetPayments = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payments", filter],
    queryFn: () => getPayments(filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetTransactionLogs = (filter, options = {}) => {
  return useQuery({
    queryKey: ["transaction-logs", filter],
    queryFn: () => getTransactionLogs(filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetAnalyticsByCity = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-city", filter],
    queryFn: () => getAnalyticsByCity(filter),
    staleTime: 60000,
    ...options,
  });
};

export const useGetAnalyticsByCityList = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-city-list", filter],
    queryFn: () => getAnalyticsByCityList(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    retry: false,
    ...options,
  });
};

export const useGetAnalyticsByProgram = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-program", filter],
    queryFn: () => getAnalyticsByProgram(filter),
    staleTime: 60000,
    ...options,
  });
};

export const useGetAnalyticsByProgramList = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-program-list", filter],
    queryFn: () => getAnalyticsByProgramList(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    retry: false,
    ...options,
  });
};

export const useGetAnalyticsByBatch = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-batch", filter],
    queryFn: () => getAnalyticsByBatch(filter),
    staleTime: 60000,
    ...options,
  });
};

export const useGetAnalyticsByBatchList = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-batch-list", filter],
    queryFn: () => getAnalyticsByBatchList(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

//* IPB-151 Module Reports
export const useGetAnalyticsByModuleList = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-module-list", filter],
    queryFn: () => getAnalyticsByModuleList(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetAnalyticsByStudent = (filter, options = {}) => {
  return useQuery({
    queryKey: ["payment-analytics-student", filter],
    queryFn: () => getAnalyticsByStudent(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useCreatePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPayment,
    onSuccess: () => {
      toast.success(i18n.t("finance.toasts.manualCreated"));
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (error) => {
      toast.error(error?.message || i18n.t("finance.toasts.createFailed"));
    },
  });
};

export const useGetKmoApplications = (filter, options = {}) => {
  return useQuery({
    queryKey: ["kmo-applications", filter],
    queryFn: () => getKmoApplications(filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useUpdateKmoStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateKmoStatus(id, data),
    onSuccess: () => {
      toast.success("KMO application status updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["kmo-applications"] });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update KMO status");
    },
  });
};

//* IPB-147
export const useUpdateKmoProjectNumber = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, project_number }) => updateKmoProjectNumber(id, project_number),
    onSuccess: () => {
      toast.success("Project number updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["kmo-applications"] });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update the project number");
    },
  });
};

export const useGetThirdPartyApplications = (filter, options = {}) => {
  return useQuery({
    queryKey: ["third-party-applications", filter],
    queryFn: () => import("@/api/paymentApi").then(m => m.getThirdPartyApplications(filter)),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useAdminCancelThirdParty = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => import("@/api/paymentApi").then(m => m.adminCancelThirdParty(id)),
    onSuccess: () => {
      toast.success("Third-party payment application cancelled successfully.");
      queryClient.invalidateQueries({ queryKey: ["third-party-applications"] });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to cancel third-party payment application");
    },
  });
};

export const useAdminReconcileThirdParty = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) =>
      import("@/api/paymentApi").then((m) => m.adminReconcileThirdParty(id)),
    onSuccess: (data) => {
      if (data?.settled) {
        toast.success(
          data?.message || "Payment synced from Mollie and settled successfully.",
        );
      } else {
        toast.success(data?.message || "Application is already paid.");
      }
      queryClient.invalidateQueries({ queryKey: ["third-party-applications"] });
    },
    onError: (error) => {
      toast.error(
        error?.message || "Failed to sync payment from Mollie",
      );
    },
  });
};

export const useExportAnalyticsCityCsv = () => {
  return useMutation({
    mutationFn: exportAnalyticsCityCsv,
    onSuccess: (data, vars) => {
      triggerBlobDownload(data, `city-reports-${Date.now()}.${vars?.format === "xlsx" ? "xlsx" : "csv"}`);
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};

export const useExportAnalyticsProgramCsv = () => {
  return useMutation({
    mutationFn: exportAnalyticsProgramCsv,
    onSuccess: (data, vars) => {
      triggerBlobDownload(data, `program-reports-${Date.now()}.${vars?.format === "xlsx" ? "xlsx" : "csv"}`);
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};

export const useExportAnalyticsBatchCsv = () => {
  return useMutation({
    mutationFn: exportAnalyticsBatchCsv,
    onSuccess: (data, vars) => {
      triggerBlobDownload(data, `batch-reports-${Date.now()}.${vars?.format === "xlsx" ? "xlsx" : "csv"}`);
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};

export const useExportAnalyticsModuleCsv = () => {
  return useMutation({
    mutationFn: exportAnalyticsModuleCsv,
    onSuccess: (data, vars) => {
      triggerBlobDownload(data, `module-reports-${Date.now()}.${vars?.format === "xlsx" ? "xlsx" : "csv"}`);
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};

//* IPB-146: invoice print HTML + PDF download (KMO applications overview)
export const useGetInvoicePrintHtml = (id, options = {}) => {
  return useQuery({
    queryKey: ["invoice-print-html", id],
    queryFn: () => getInvoicePrintHtml(id),
    enabled: !!id,
    staleTime: 60000,
    ...options,
  });
};

export const useDownloadInvoicePdf = () => {
  return useMutation({
    mutationFn: ({ id }) => getInvoicePdf(id),
    onSuccess: (data, { filename }) => {
      triggerBlobDownload(data, filename || `invoice-${Date.now()}.pdf`);
    },
    onError: (error) => {
      toast.error(error?.message || "Could not download the invoice PDF");
    },
  });
};

export const useExportInvoicesCsv = () => {
  return useMutation({
    mutationFn: (vars = {}) => {
      const { format: _format, ...filter } = vars; //* format only picks the file type
      return exportInvoicesCsv(filter);
    },
    onSuccess: (data, vars) => {
      downloadCsv(data, "all-reports", vars?.format);
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};

export const useGetUnpaidModulesByStudent = (filter, options = {}) => {
  return useQuery({
    queryKey: ["unpaid-modules-by-student", filter],
    queryFn: () => getUnpaidModulesByStudent(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetUnpaidModulesStudentDetail = (studentId, filter, options = {}) => {
  return useQuery({
    queryKey: ["unpaid-modules-student-detail", studentId, filter],
    queryFn: () => getUnpaidModulesStudentDetail(studentId, filter),
    enabled: !!studentId,
    staleTime: 30000,
    ...options,
  });
};

export const useGetUnpaidModulesByModule = (filter, options = {}) => {
  return useQuery({
    queryKey: ["unpaid-modules-by-module", filter],
    queryFn: () => getUnpaidModulesByModule(filter),
    staleTime: 60000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetUnpaidModulesModuleDetail = (planningId, filter, options = {}) => {
  return useQuery({
    queryKey: ["unpaid-modules-module-detail", planningId, filter],
    queryFn: () => getUnpaidModulesModuleDetail(planningId, filter),
    enabled: !!planningId,
    staleTime: 30000,
    ...options,
  });
};

export const useExportUnpaidModulesReport = () => {
  return useMutation({
    mutationFn: exportUnpaidModulesReport,
    onSuccess: (data, vars) => {
      const prefix =
        vars?.view === "module"
          ? "unpaid-past-modules-by-module"
          : "unpaid-past-modules-by-student";
      triggerBlobDownload(
        data,
        `${prefix}-${Date.now()}.${vars?.format === "xlsx" ? "xlsx" : "csv"}`,
      );
      toast.success(
        i18n.t("finance.messages.csvExported", "Export downloaded successfully"),
      );
    },
    onError: (error) => {
      toast.error(
        error?.message ||
          i18n.t("finance.messages.csvExportFailed", "Failed to export"),
      );
    },
  });
};
