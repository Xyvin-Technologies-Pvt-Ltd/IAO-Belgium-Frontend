import axiosInstance from "./axiosintercepter";

export const getStudentPriceAdjustments = async (applicationId) => {
  try {
    const response = await axiosInstance.get(
      `/price-adjustments/student/${applicationId}`,
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createPriceAdjustment = async (data) => {
  try {
    const response = await axiosInstance.post(`/price-adjustments`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updatePriceAdjustment = async (id, data) => {
  try {
    const response = await axiosInstance.patch(`/price-adjustments/${id}`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const togglePriceAdjustmentStatus = async (id, is_active) => {
  try {
    const response = await axiosInstance.patch(
      `/price-adjustments/${id}/status`,
      { is_active },
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
