import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createPriceAdjustment,
  getStudentPriceAdjustments,
  togglePriceAdjustmentStatus,
  updatePriceAdjustment,
} from "@/api/priceAdjustmentApi";

export const useStudentPriceAdjustments = (applicationId) => {
  return useQuery({
    queryKey: ["studentPriceAdjustments", applicationId],
    queryFn: () => getStudentPriceAdjustments(applicationId),
    enabled: Boolean(applicationId),
  });
};

export const useCreatePriceAdjustment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPriceAdjustment,
    onSuccess: (res) => {
      toast.success(res?.message || "Pricing adjustment saved");
      queryClient.invalidateQueries({ queryKey: ["studentPriceAdjustments"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to save pricing adjustment");
    },
  });
};

export const useUpdatePriceAdjustment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updatePriceAdjustment(id, data),
    onSuccess: (res) => {
      toast.success(res?.message || "Pricing adjustment updated");
      queryClient.invalidateQueries({ queryKey: ["studentPriceAdjustments"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to update pricing adjustment");
    },
  });
};

export const useTogglePriceAdjustmentStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => togglePriceAdjustmentStatus(id, is_active),
    onSuccess: (res) => {
      toast.success(res?.message || "Status updated");
      queryClient.invalidateQueries({ queryKey: ["studentPriceAdjustments"] });
    },
    onError: (err) => {
      toast.error(err?.message || "Failed to update status");
    },
  });
};
