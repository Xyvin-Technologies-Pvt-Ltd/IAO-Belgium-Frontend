import axiosInstance from "./axiosintercepter";

export const getEligibleInvoicesForBulk = async (params) => {
  try {
    const response = await axiosInstance.get("/credit-notes/eligible-invoices", {
      params,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getCreditNotePreview = async (invoiceId) => {
  try {
    const response = await axiosInstance.get(
      `/credit-notes/invoice/${invoiceId}/preview`,
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createCreditNote = async (data) => {
  try {
    const response = await axiosInstance.post("/credit-notes", data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createBulkCreditNotes = async (data) => {
  try {
    const response = await axiosInstance.post("/credit-notes/bulk", data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getCreditNotes = async (params) => {
  try {
    const response = await axiosInstance.get("/credit-notes", { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getStudentCreditNoteDocuments = async (userId) => {
  try {
    const response = await axiosInstance.get(
      `/credit-notes/student/${userId}/documents`,
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
