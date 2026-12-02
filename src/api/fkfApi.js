import axiosInstance from "./axiosintercepter";

export const getFkfConfig = async () => {
  const response = await axiosInstance.get("/fkf/config");
  return response.data;
};

export const updateFkfConfig = async (data) => {
  const response = await axiosInstance.put("/fkf/config", data);
  return response.data;
};

export const getFkfStudentModules = async (studentId, params = {}) => {
  const response = await axiosInstance.get(
    `/fkf/students/${studentId}/modules`,
    {
      params: params.application_id
        ? { application_id: params.application_id }
        : undefined,
    },
  );
  return response.data;
};

export const getFkfModules = async (params = {}) => {
  const response = await axiosInstance.get("/fkf/modules", { params });
  return response.data;
};

export const getFkfStudents = async (params = {}) => {
  const response = await axiosInstance.get("/fkf/students", { params });
  return response.data;
};

export const getFkfEligibleStudents = async (params = {}) => {
  const response = await axiosInstance.get("/fkf/students/eligible", {
    params,
  });
  return response.data;
};

export const markFkfEligible = async (data) => {
  const response = await axiosInstance.post("/fkf/students/mark-eligible", data);
  return response.data;
};

export const unmarkFkfEligible = async (data) => {
  const response = await axiosInstance.post(
    "/fkf/students/unmark-eligible",
    data,
  );
  return response.data;
};

export const exportFkfStudents = async (params = {}) => {
  const response = await axiosInstance.get("/fkf/students/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const getFkfInvoices = async (params = {}) => {
  const response = await axiosInstance.get("/fkf/invoices", { params });
  return response.data;
};

export const createFkfInvoice = async (data) => {
  const response = await axiosInstance.post("/fkf/invoices", data);
  return response.data;
};

export const cancelFkfInvoice = async (paymentId) => {
  const response = await axiosInstance.post(
    `/fkf/invoices/${paymentId}/cancel`,
  );
  return response.data;
};

export const previewFkfBulkInvoices = async (data) => {
  const response = await axiosInstance.post("/fkf/invoices/bulk/preview", data);
  return response.data;
};

export const createFkfBulkInvoices = async (data) => {
  const response = await axiosInstance.post("/fkf/invoices/bulk", data);
  return response.data;
};
