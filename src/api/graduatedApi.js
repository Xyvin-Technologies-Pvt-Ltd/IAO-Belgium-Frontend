import axiosInstance from "./axiosintercepter";

export const getAdminGraduatedResults = async (params) => {
  const response = await axiosInstance.get("/graduated/admin/results", {
    params,
  });
  return response.data;
};

export const exportAdminGraduatedResults = async (params) => {
  const response = await axiosInstance.get("/graduated/admin/results/export", {
    params,
  });
  return response.data;
};
