import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getProofOfEnrollmentApplicationHistory,
  getProofOfEnrollmentEligibility,
  getProofOfEnrollmentList,
  issueProofOfEnrollment,
  reissueProofOfEnrollment,
  revokeProofOfEnrollment,
  updateProofOfEnrollmentEligibility,
} from "@/api/proofOfEnrollmentApi";

const apiErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const useProofOfEnrollmentList = (params, options = {}) => {
  return useQuery({
    queryKey: ["proofOfEnrollmentList", params],
    queryFn: () => getProofOfEnrollmentList(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useProofOfEnrollmentApplicationHistory = (
  applicationId,
  options = {},
) => {
  return useQuery({
    queryKey: ["proofOfEnrollmentHistory", applicationId],
    queryFn: () => getProofOfEnrollmentApplicationHistory(applicationId),
    enabled: Boolean(applicationId),
    ...options,
  });
};

export const useProofOfEnrollmentEligibility = (params = {}, options = {}) => {
  return useQuery({
    queryKey: ["proofOfEnrollmentEligibility", params],
    queryFn: () => getProofOfEnrollmentEligibility(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useUpdateProofOfEnrollmentEligibility = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProofOfEnrollmentEligibility,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["proofOfEnrollmentEligibility"],
      });
      const modified = res?.data?.modified;
      const eligible = res?.data?.eligible;
      if (typeof modified === "number") {
        toast.success(
          modified > 0
            ? `${modified} programme${modified === 1 ? "" : "s"} ${eligible ? "enabled" : "disabled"}`
            : "No programmes changed",
        );
        return;
      }
      toast.success("Programme eligibility updated");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to update eligibility"));
    },
  });
};

export const useIssueProofOfEnrollment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueProofOfEnrollment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proofOfEnrollmentList"] });
      queryClient.invalidateQueries({
        queryKey: ["proofOfEnrollmentHistory"],
      });
      toast.success("Proof of enrolment issued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to issue document"));
    },
  });
};

export const useRevokeProofOfEnrollment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => revokeProofOfEnrollment(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proofOfEnrollmentList"] });
      queryClient.invalidateQueries({
        queryKey: ["proofOfEnrollmentHistory"],
      });
      toast.success("Proof of enrolment revoked");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to revoke document"));
    },
  });
};

export const useReissueProofOfEnrollment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => reissueProofOfEnrollment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proofOfEnrollmentList"] });
      queryClient.invalidateQueries({
        queryKey: ["proofOfEnrollmentHistory"],
      });
      toast.success("Proof of enrolment reissued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to reissue document"));
    },
  });
};
