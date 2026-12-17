import axiosInstance from "./axiosintercepter";

export const getPayments = async (filter) => {
  try {
    const response = await axiosInstance.get(`/invoice`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getTransactionLogs = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByCity = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/city`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByCityList = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/city/list`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByProgram = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/program`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByProgramList = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/program/list`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByBatch = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/batch`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByBatchList = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/batch/list`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAnalyticsByModuleList = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/module/list`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getAnalyticsByStudent = async (filter) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/student`, {
      params: filter,
    });
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const exportAnalyticsCityCsv = async (filter) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/city/export-csv`,
      { params: filter, responseType: "blob" },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const exportAnalyticsProgramCsv = async (filter) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/program/export-csv`,
      { params: filter, responseType: "blob" },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const exportAnalyticsBatchCsv = async (filter) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/batch/export-csv`,
      { params: filter, responseType: "blob" },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const exportAnalyticsModuleCsv = async (filter) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/module/export-csv`,
      { params: filter, responseType: "blob" },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const exportInvoicesCsv = async (filter) => {
  try {
    const response = await axiosInstance.get(`/invoice/export-csv`, {
      params: filter,
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getInvoiceHtml = async (id) => {
  try {
    const response = await axiosInstance.get(`/payment/invoice/${id}`, { responseType: "text" });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getInvoicePrintHtml = async (id) => {
  try {
    const response = await axiosInstance.get(`/invoice/${id}/html`, { responseType: "text" });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

//* IPB-146: invoice as PDF (same document as /html)
export const getInvoicePdf = async (id) => {
  try {
    const response = await axiosInstance.get(`/invoice/${id}/pdf`, { responseType: "blob" });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createPayment = async (data) => {
  try {
    const response = await axiosInstance.post(`/payment`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getKmoApplications = async (filter) => {
  try {
    const response = await axiosInstance.get(`/kmo/applications`, { params: filter });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateKmoStatus = async (id, data) => {
  try {
    const response = await axiosInstance.put(`/kmo/applications/${id}/status`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

//* IPB-147: edit the Project Number of a paid KMO application
export const updateKmoProjectNumber = async (id, project_number) => {
  try {
    const response = await axiosInstance.put(`/kmo/applications/${id}/project-number`, { project_number });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getThirdPartyApplications = async (filter) => {
  try {
    const response = await axiosInstance.get(`/third-party-payment/applications`, { params: filter });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const adminCancelThirdParty = async (id) => {
  try {
    const response = await axiosInstance.put(`/third-party-payment/${id}/admin-cancel`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const adminReconcileThirdParty = async (id) => {
  try {
    const response = await axiosInstance.post(`/third-party-payment/${id}/admin-reconcile`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

const serializeUnpaidModulesParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val === undefined || val === null || val === "" || val === "all") return;
    if (Array.isArray(val)) {
      if (val.length > 0) out[key] = val.join(",");
    } else {
      out[key] = val;
    }
  });
  return out;
};

export const getUnpaidModulesByStudent = async (params) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/unpaid-modules/students`, {
      params: serializeUnpaidModulesParams(params),
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getUnpaidModulesStudentDetail = async (studentId, params) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/unpaid-modules/students/${studentId}`,
      { params: serializeUnpaidModulesParams(params) },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getUnpaidModulesByModule = async (params) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/unpaid-modules/modules`, {
      params: serializeUnpaidModulesParams(params),
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getUnpaidModulesModuleDetail = async (planningId, params) => {
  try {
    const response = await axiosInstance.get(
      `/payment/analytics/unpaid-modules/modules/${planningId}`,
      { params: serializeUnpaidModulesParams(params) },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const exportUnpaidModulesReport = async (params) => {
  try {
    const response = await axiosInstance.get(`/payment/analytics/unpaid-modules/export`, {
      params: serializeUnpaidModulesParams(params),
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};