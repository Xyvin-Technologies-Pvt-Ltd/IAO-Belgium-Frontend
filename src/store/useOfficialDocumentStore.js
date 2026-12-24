import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createOfficialDocument,
  getOfficialDocuments,
  getOfficialDocumentsPicker,
  toggleOfficialDocumentStatus,
  updateOfficialDocument,
} from "@/api/officialDocumentApi";

export const useOfficialDocuments = (params) => {
  return useQuery({
    queryKey: ["officialDocuments", params],
    queryFn: () => getOfficialDocuments(params),
    placeholderData: (prev) => prev,
  });
};

export const useOfficialDocumentsPicker = (enabled = true, search = "") => {
  return useQuery({
    queryKey: ["officialDocumentsPicker", search],
    queryFn: () =>
      getOfficialDocumentsPicker(search ? { search } : undefined),
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useCreateOfficialDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOfficialDocument,
    onSuccess: (res) => {
      toast.success(res?.message || "Official document added");
      queryClient.invalidateQueries({ queryKey: ["officialDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["officialDocumentsPicker"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to add official document");
    },
  });
};

export const useUpdateOfficialDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateOfficialDocument(id, data),
    onSuccess: (res) => {
      toast.success(res?.message || "Official document updated");
      queryClient.invalidateQueries({ queryKey: ["officialDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["officialDocumentsPicker"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to update official document");
    },
  });
};

export const useToggleOfficialDocumentStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => toggleOfficialDocumentStatus(id, is_active),
    onSuccess: (res) => {
      toast.success(res?.message || "Status updated");
      queryClient.invalidateQueries({ queryKey: ["officialDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["officialDocumentsPicker"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to update status");
    },
  });
};
