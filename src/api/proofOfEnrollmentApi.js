import axiosInstance from "./axiosintercepter";

export const getProofOfEnrollmentList = async (params = {}) => {
  const response = await axiosInstance.get("/proof-of-enrollment", { params });
  return response.data;
};

export const getProofOfEnrollmentEligibility = async (params = {}) => {
  const response = await axiosInstance.get("/proof-of-enrollment/eligibility", {
    params,
  });
  return response.data;
};

export const updateProofOfEnrollmentEligibility = async (payload) => {
  const response = await axiosInstance.put(
    "/proof-of-enrollment/eligibility",
    payload,
  );
  return response.data;
};

export const issueProofOfEnrollment = async (application_id) => {
  const response = await axiosInstance.post("/proof-of-enrollment/issue", {
    application_id,
  });
  return response.data;
};

export const revokeProofOfEnrollment = async (id, reason) => {
  const response = await axiosInstance.post(
    `/proof-of-enrollment/${id}/revoke`,
    { reason },
  );
  return response.data;
};

export const reissueProofOfEnrollment = async (id) => {
  const response = await axiosInstance.post(
    `/proof-of-enrollment/${id}/reissue`,
  );
  return response.data;
};

export const getProofOfEnrollmentHtml = async (id) => {
  const response = await axiosInstance.get(`/proof-of-enrollment/${id}/html`, {
    responseType: "text",
  });
  return response.data;
};

export const getProofOfEnrollmentPdf = async (id) => {
  const response = await axiosInstance.get(`/proof-of-enrollment/${id}/pdf`, {
    responseType: "blob",
  });
  return response.data;
};

export const getProofOfEnrollmentApplicationHistory = async (
  applicationId,
) => {
  const response = await axiosInstance.get(
    `/proof-of-enrollment/application/${applicationId}/history`,
  );
  return response.data;
};
