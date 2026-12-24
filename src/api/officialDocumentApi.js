import axiosInstance from "./axiosintercepter";

export const getOfficialDocuments = async (params) => {
  try {
    const response = await axiosInstance.get("/official-documents", { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getOfficialDocumentsPicker = async (params) => {
  try {
    const response = await axiosInstance.get("/official-documents/picker", {
      params,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createOfficialDocument = async (data) => {
  try {
    const response = await axiosInstance.post("/official-documents", data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateOfficialDocument = async (id, data) => {
  try {
    const response = await axiosInstance.patch(`/official-documents/${id}`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const toggleOfficialDocumentStatus = async (id, is_active) => {
  try {
    const response = await axiosInstance.patch(
      `/official-documents/${id}/status`,
      { is_active },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
