import axiosInstance from "./axiosintercepter";

export const getConfirmationOfAttendanceList = async (params = {}) => {
  const response = await axiosInstance.get("/confirmation-of-attendance", {
    params,
  });
  return response.data;
};

export const getNotIssuedConfirmations = async (params = {}) => {
  const response = await axiosInstance.get(
    "/confirmation-of-attendance/not-issued",
    { params },
  );
  return response.data;
};

export const getConfirmationOfAttendanceEligibility = async (params = {}) => {
  const response = await axiosInstance.get(
    "/confirmation-of-attendance/eligibility",
    { params },
  );
  return response.data;
};

export const updateConfirmationOfAttendanceEligibility = async (payload) => {
  const response = await axiosInstance.patch(
    "/confirmation-of-attendance/eligibility",
    payload,
  );
  return response.data;
};

export const getStudentEligibleModulesForCoa = async (applicationId) => {
  const response = await axiosInstance.get(
    `/confirmation-of-attendance/application/${applicationId}/modules`,
  );
  return response.data;
};

export const issueConfirmationOfAttendance = async (payload) => {
  const response = await axiosInstance.post(
    "/confirmation-of-attendance/issue",
    payload,
  );
  return response.data;
};

export const issueConfirmationOfAttendanceByPlanning = async (payload) => {
  const response = await axiosInstance.post(
    "/confirmation-of-attendance/issue-by-planning",
    payload,
  );
  return response.data;
};

export const updateConfirmationOfAttendanceDetails = async (id, payload) => {
  const response = await axiosInstance.patch(
    `/confirmation-of-attendance/${id}`,
    payload,
  );
  return response.data;
};

export const reissueConfirmationOfAttendance = async (id, payload = {}) => {
  const response = await axiosInstance.post(
    `/confirmation-of-attendance/${id}/reissue`,
    payload,
  );
  return response.data;
};

export const bulkReissueConfirmationOfAttendance = async (payload) => {
  const response = await axiosInstance.post(
    "/confirmation-of-attendance/bulk-reissue",
    payload,
  );
  return response.data;
};

export const revokeConfirmationOfAttendance = async (id, reason) => {
  const response = await axiosInstance.post(
    `/confirmation-of-attendance/${id}/revoke`,
    { reason },
  );
  return response.data;
};

export const getConfirmationOfAttendanceHtml = async (id) => {
  const response = await axiosInstance.get(
    `/confirmation-of-attendance/${id}/html`,
    { responseType: "text" },
  );
  return response.data;
};

export const getConfirmationOfAttendancePdf = async (id) => {
  const response = await axiosInstance.get(
    `/confirmation-of-attendance/${id}/pdf`,
    { responseType: "blob" },
  );
  return response.data;
};
