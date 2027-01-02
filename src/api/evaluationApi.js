import axiosInstance from "./axiosintercepter";

export const getEvaluationTemplates = async (params = {}) => {
  const response = await axiosInstance.get("/evaluation/templates", { params });
  return response.data;
};

export const getPublishedEvaluationTemplatesDropdown = async (
  category = "practical_exam"
) => {
  const response = await axiosInstance.get("/evaluation/templates/dropdown", {
    params: { category },
  });
  return response.data;
};

export const getEvaluationTemplateById = async (id) => {
  const response = await axiosInstance.get(`/evaluation/templates/${id}`);
  return response.data;
};

export const getEvaluationTemplateVersions = async (id) => {
  const response = await axiosInstance.get(
    `/evaluation/templates/${id}/versions`
  );
  return response.data;
};

export const createEvaluationTemplate = async (data) => {
  const response = await axiosInstance.post("/evaluation/templates", data);
  return response.data;
};

export const updateEvaluationTemplate = async (id, data) => {
  const response = await axiosInstance.put(`/evaluation/templates/${id}`, data);
  return response.data;
};

export const publishEvaluationTemplate = async (id) => {
  const response = await axiosInstance.post(
    `/evaluation/templates/${id}/publish`
  );
  return response.data;
};

export const createNewEvaluationTemplateVersion = async (id) => {
  const response = await axiosInstance.post(
    `/evaluation/templates/${id}/new-version`
  );
  return response.data;
};

export const duplicateEvaluationTemplate = async (id, data = {}) => {
  const response = await axiosInstance.post(
    `/evaluation/templates/${id}/duplicate`,
    data
  );
  return response.data;
};

export const archiveEvaluationTemplate = async (id) => {
  const response = await axiosInstance.post(
    `/evaluation/templates/${id}/archive`
  );
  return response.data;
};

// ---- Collaborative Teacher Evaluation APIs (Phase 2) ----

export const getPracticalEvaluation = async (
  plannedId,
  applicationId,
  lang = "en"
) => {
  const response = await axiosInstance.get(
    `/evaluation/practical-exams/${plannedId}/students/${applicationId}`,
    { params: { lang } }
  );
  return response.data;
};

export const getPracticalEvaluationMeta = async (plannedId, applicationId) => {
  const response = await axiosInstance.get(
    `/evaluation/practical-exams/${plannedId}/students/${applicationId}/meta`
  );
  return response.data;
};

export const savePracticalEvaluationDraft = async (
  plannedId,
  applicationId,
  payload
) => {
  const response = await axiosInstance.put(
    `/evaluation/practical-exams/${plannedId}/students/${applicationId}/draft`,
    payload
  );
  return response.data;
};

export const confirmPracticalEvaluation = async (plannedId, applicationId) => {
  const response = await axiosInstance.post(
    `/evaluation/practical-exams/${plannedId}/students/${applicationId}/confirm`
  );
  return response.data;
};

export const submitPracticalEvaluation = async (
  plannedId,
  applicationId,
  payload
) => {
  const response = await axiosInstance.post(
    `/evaluation/practical-exams/${plannedId}/students/${applicationId}/submit`,
    payload
  );
  return response.data;
};

