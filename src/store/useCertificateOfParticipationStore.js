import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  bulkReissueCertificatesOfParticipation,
  getCertificateOfParticipationApplicationHistory,
  getCertificateOfParticipationCandidates,
  getCertificateOfParticipationEligibility,
  getCertificateOfParticipationList,
  getNotIssuedCertificatesOfParticipation,
  issueCertificateOfParticipation,
  reissueCertificateOfParticipation,
  revokeCertificateOfParticipation,
  runCertificateOfParticipationCron,
  updateCertificateOfParticipationDetails,
  updateCertificateOfParticipationEligibility,
} from "@/api/certificateOfParticipationApi";

const apiErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const useCertificateOfParticipationList = (
  params,
  { enabled = true } = {},
) =>
  useQuery({
    queryKey: ["certificateOfParticipationList", params],
    queryFn: () => getCertificateOfParticipationList(params),
    enabled,
  });

export const useNotIssuedCertificatesOfParticipation = (
  params,
  { enabled = true } = {},
) =>
  useQuery({
    queryKey: ["certificateOfParticipationNotIssued", params],
    queryFn: () => getNotIssuedCertificatesOfParticipation(params),
    enabled,
  });

export const useCertificateOfParticipationEligibility = (params) =>
  useQuery({
    queryKey: ["certificateOfParticipationEligibility", params],
    queryFn: () => getCertificateOfParticipationEligibility(params),
  });

export const useCertificateOfParticipationApplicationHistory = (
  applicationId,
  { enabled = true } = {},
) =>
  useQuery({
    queryKey: ["certificateOfParticipationHistory", applicationId],
    queryFn: () => getCertificateOfParticipationApplicationHistory(applicationId),
    enabled: Boolean(applicationId) && enabled,
  });

export const useCertificateOfParticipationCandidates = (
  params,
  { enabled = true } = {},
) =>
  useQuery({
    queryKey: ["certificateOfParticipationCandidates", params],
    queryFn: () => getCertificateOfParticipationCandidates(params),
    enabled,
  });

export const useUpdateCertificateOfParticipationEligibility = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCertificateOfParticipationEligibility,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationEligibility"],
      });
      toast.success("PAM Certificate of Participation eligibility updated");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to update eligibility"));
    },
  });
};

export const useIssueCertificateOfParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueCertificateOfParticipation,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationNotIssued"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationHistory"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationCandidates"],
      });
      toast.success(res?.message || "Certificate of Participation issued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to issue certificate"));
    },
  });
};

export const useRunCertificateOfParticipationCron = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runCertificateOfParticipationCron,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationNotIssued"],
      });
      toast.success(res?.message || "PAM certificate cron batch completed");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to run PAM certificate cron"));
    },
  });
};

export const useUpdateCertificateOfParticipationDetails = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) =>
      updateCertificateOfParticipationDetails(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationHistory"],
      });
      toast.success(res?.message || "Certificate details updated");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to update details"));
    },
  });
};

export const useReissueCertificateOfParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) =>
      reissueCertificateOfParticipation(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationHistory"],
      });
      toast.success("Certificate of Participation reissued");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to reissue certificate"));
    },
  });
};

export const useBulkReissueCertificatesOfParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bulkReissueCertificatesOfParticipation,
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      toast.success(res?.message || "Bulk reissue completed");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to bulk reissue"));
    },
  });
};

export const useRevokeCertificateOfParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) =>
      revokeCertificateOfParticipation(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationList"],
      });
      queryClient.invalidateQueries({
        queryKey: ["certificateOfParticipationHistory"],
      });
      toast.success("Certificate of Participation revoked");
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, "Failed to revoke certificate"));
    },
  });
};
