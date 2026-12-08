import axiosInstance from "./axiosintercepter";

export const getCertificateOfParticipationList = async (params = {}) => {
  const response = await axiosInstance.get("/certificate-of-participation", {
    params,
  });
  return response.data;
};

export const getNotIssuedCertificatesOfParticipation = async (params = {}) => {
  const response = await axiosInstance.get(
    "/certificate-of-participation/not-issued",
    { params },
  );
  return response.data;
};

export const getCertificateOfParticipationEligibility = async (params = {}) => {
  const response = await axiosInstance.get(
    "/certificate-of-participation/eligibility",
    { params },
  );
  return response.data;
};

export const updateCertificateOfParticipationEligibility = async (payload) => {
  const response = await axiosInstance.patch(
    "/certificate-of-participation/eligibility",
    payload,
  );
  return response.data;
};

export const getCertificateOfParticipationCandidates = async (params = {}) => {
  const response = await axiosInstance.get(
    "/certificate-of-participation/candidates",
    { params },
  );
  return response.data;
};

export const getCertificateOfParticipationApplicationHistory = async (
  applicationId,
) => {
  const response = await axiosInstance.get(
    `/certificate-of-participation/application/${applicationId}/history`,
  );
  return response.data;
};

export const issueCertificateOfParticipation = async (payload) => {
  const response = await axiosInstance.post(
    "/certificate-of-participation/issue",
    payload,
  );
  return response.data;
};

export const runCertificateOfParticipationCron = async () => {
  const response = await axiosInstance.post(
    "/certificate-of-participation/cron/run",
  );
  return response.data;
};

export const updateCertificateOfParticipationDetails = async (id, payload) => {
  const response = await axiosInstance.patch(
    `/certificate-of-participation/${id}`,
    payload,
  );
  return response.data;
};

export const reissueCertificateOfParticipation = async (id, payload = {}) => {
  const response = await axiosInstance.post(
    `/certificate-of-participation/${id}/reissue`,
    payload,
  );
  return response.data;
};

export const bulkReissueCertificatesOfParticipation = async (payload) => {
  const response = await axiosInstance.post(
    "/certificate-of-participation/bulk-reissue",
    payload,
  );
  return response.data;
};

export const revokeCertificateOfParticipation = async (id, reason) => {
  const response = await axiosInstance.post(
    `/certificate-of-participation/${id}/revoke`,
    { reason },
  );
  return response.data;
};

export const getCertificateOfParticipationHtml = async (id) => {
  const response = await axiosInstance.get(
    `/certificate-of-participation/${id}/html`,
    { responseType: "text" },
  );
  return response.data;
};

export const getCertificateOfParticipationPdf = async (id) => {
  const response = await axiosInstance.get(
    `/certificate-of-participation/${id}/pdf`,
    { responseType: "blob" },
  );
  return response.data;
};
