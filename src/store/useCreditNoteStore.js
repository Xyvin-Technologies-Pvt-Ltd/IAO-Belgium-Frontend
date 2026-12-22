import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createBulkCreditNotes,
  createCreditNote,
  getCreditNotePreview,
  getCreditNotes,
  getEligibleInvoicesForBulk,
  getStudentCreditNoteDocuments,
} from "@/api/creditNoteApi";

export const useCreditNotePreview = (invoiceId, enabled = true) => {
  return useQuery({
    queryKey: ["creditNotePreview", invoiceId],
    queryFn: () => getCreditNotePreview(invoiceId),
    enabled: Boolean(invoiceId) && enabled,
  });
};

export const useEligibleInvoicesForBulk = (params, enabled = true) => {
  return useQuery({
    queryKey: ["eligibleInvoicesForBulk", params],
    queryFn: () => getEligibleInvoicesForBulk(params),
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useCreditNotes = (params) => {
  return useQuery({
    queryKey: ["creditNotes", params],
    queryFn: () => getCreditNotes(params),
    placeholderData: (prev) => prev,
  });
};

export const useStudentCreditNoteDocuments = (userId) => {
  return useQuery({
    queryKey: ["studentCreditNoteDocuments", userId],
    queryFn: () => getStudentCreditNoteDocuments(userId),
    enabled: Boolean(userId),
  });
};

export const useCreateCreditNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCreditNote,
    onSuccess: (res) => {
      toast.success(res?.message || "Credit note created successfully");
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["transactionLogs"] });
      queryClient.invalidateQueries({ queryKey: ["studentInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["studentCreditNoteDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["eligibleInvoicesForBulk"] });
      queryClient.invalidateQueries({ queryKey: ["creditNotes"] });
      queryClient.invalidateQueries({ queryKey: ["creditNotePreview"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to create credit note");
    },
  });
};

export const useCreateBulkCreditNotes = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBulkCreditNotes,
    onSuccess: (res) => {
      toast.success(res?.message || "Bulk credit notes processed");
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["transactionLogs"] });
      queryClient.invalidateQueries({ queryKey: ["studentInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["studentCreditNoteDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["eligibleInvoicesForBulk"] });
      queryClient.invalidateQueries({ queryKey: ["creditNotes"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to create bulk credit notes");
    },
  });
};
