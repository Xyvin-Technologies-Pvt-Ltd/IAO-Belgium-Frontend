import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  bulkReissueConfirmationOfAttendance,
  getConfirmationOfAttendanceApplicationHistory,
  getConfirmationOfAttendanceEligibility,
  getConfirmationOfAttendanceList,
  getNotIssuedConfirmations,
  issueConfirmationOfAttendance,
  reissueConfirmationOfAttendance,
  revokeConfirmationOfAttendance,
  runConfirmationOfAttendanceCron,
  updateConfirmationOfAttendanceDetails,
  updateConfirmationOfAttendanceEligibility,
} from "@/api/confirmationOfAttendanceApi";

const apiErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const useConfirmationOfAttendanceList = (params, options = {}) => {
  return useQuery({
    queryKey: ["confirmationOfAttendanceList", params],
    queryFn: () => getConfirmationOfAttendanceList(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useNotIssuedConfirmations = (params, options = {}) => {
  return useQuery({
    queryKey: ["confirmationOfAttendanceNotIssued", params],
    queryFn: () => getNotIssuedConfirmations(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useConfirmationOfAttendanceEligibility = (
  params = {},
  options = {},
) => {
  return useQuery({
    queryKey: ["confirmationOfAttendanceEligibility", params],
    queryFn: () => getConfirmationOfAttendanceEligibility(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useConfirmationOfAttendanceApplicationHistory = (
  applicationId,
  { enabled = true } = {},
) =>
  useQuery({
    queryKey: ["confirmationOfAttendanceHistory", applicationId],
    queryFn: () => getConfirmationOfAttendanceApplicationHistory(applicationId),
    enabled: Boolean(applicationId) && enabled,
  });

export const useUpdateConfirmationOfAttendanceEligibility = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateConfirmationOfAttendanceEligibility,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceEligibility"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceNotIssued"],
      });
      const updatedTotal =
        (res?.data?.updated_programs || 0) +
        (res?.data?.updated_skill_days || 0);
      const eligible = res?.data?.eligible;
      if (updatedTotal > 0) {
        toast.success(
          `${updatedTotal} item${updatedTotal === 1 ? "" : "s"} ${eligible ? "enabled" : "disabled"}`,
        );
      } else {
        toast.success("Eligibility updated");
      }
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to update eligibility"));
    },
  });
};

export const useIssueConfirmationOfAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueConfirmationOfAttendance,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceNotIssued"],
      });
      toast.success(res?.message || "Confirmation of Attendance issued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to issue certificate"));
    },
  });
};

export const useRunConfirmationOfAttendanceCron = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runConfirmationOfAttendanceCron,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceNotIssued"],
      });
      toast.success(res?.message || "COA cron batch completed");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to run COA cron batch"));
    },
  });
};

export const useUpdateConfirmationOfAttendanceDetails = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) =>
      updateConfirmationOfAttendanceDetails(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceHistory"],
      });
      toast.success(res?.message || "Certificate details updated");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to update details"));
    },
  });
};

export const useReissueConfirmationOfAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) =>
      reissueConfirmationOfAttendance(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceHistory"],
      });
      toast.success("Confirmation of Attendance reissued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to reissue certificate"));
    },
  });
};

export const useBulkReissueConfirmationOfAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bulkReissueConfirmationOfAttendance,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceHistory"],
      });
      toast.success(res?.message || "Bulk reissue completed");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to bulk reissue"));
    },
  });
};

export const useRevokeConfirmationOfAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => revokeConfirmationOfAttendance(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceNotIssued"],
      });
      queryClient.invalidateQueries({
        queryKey: ["confirmationOfAttendanceHistory"],
      });
      toast.success("Confirmation of Attendance revoked");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to revoke certificate"));
    },
  });
};
