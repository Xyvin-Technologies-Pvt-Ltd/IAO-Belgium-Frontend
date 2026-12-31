import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  archiveEvaluationTemplate,
  confirmPracticalEvaluation,
  createEvaluationTemplate,
  createNewEvaluationTemplateVersion,
  duplicateEvaluationTemplate,
  getEvaluationTemplateById,
  getEvaluationTemplates,
  getEvaluationTemplateVersions,
  getPracticalEvaluation,
  getPracticalEvaluationMeta,
  getPublishedEvaluationTemplatesDropdown,
  publishEvaluationTemplate,
  savePracticalEvaluationDraft,
  submitPracticalEvaluation,
  updateEvaluationTemplate,
} from "@/api/evaluationApi";

const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

export const useEvaluationTemplates = (params = {}, options = {}) =>
  useQuery({
    queryKey: ["evaluation-templates", params],
    queryFn: () => getEvaluationTemplates(params),
    ...options,
  });

export const usePublishedEvaluationTemplatesDropdown = (
  category = "practical_exam",
  options = {}
) =>
  useQuery({
    queryKey: ["evaluation-templates-dropdown", category],
    queryFn: () => getPublishedEvaluationTemplatesDropdown(category),
    ...options,
  });

export const useEvaluationTemplate = (id, options = {}) =>
  useQuery({
    queryKey: ["evaluation-template", id],
    queryFn: () => getEvaluationTemplateById(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });

export const useEvaluationTemplateVersions = (id, options = {}) =>
  useQuery({
    queryKey: ["evaluation-template-versions", id],
    queryFn: () => getEvaluationTemplateVersions(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });

export const useCreateEvaluationTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => createEvaluationTemplate(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      toast.success("Evaluation template created");
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to create template")),
  });
};

export const useUpdateEvaluationTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateEvaluationTemplate(id, data),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      qc.invalidateQueries({ queryKey: ["evaluation-template", vars.id] });
      toast.success("Template draft saved");
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to save template")),
  });
};

export const usePublishEvaluationTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => publishEvaluationTemplate(id),
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      qc.invalidateQueries({ queryKey: ["evaluation-templates-dropdown"] });
      qc.invalidateQueries({ queryKey: ["evaluation-template", id] });
      qc.invalidateQueries({ queryKey: ["evaluation-template-versions", id] });
      toast.success("Template published successfully");
    },
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to publish template")),
  });
};

export const useCreateNewTemplateVersion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => createNewEvaluationTemplateVersion(id),
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      qc.invalidateQueries({ queryKey: ["evaluation-template-versions", id] });
      toast.success("New draft version created");
    },
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to create new version")),
  });
};

export const useDuplicateEvaluationTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }) => duplicateEvaluationTemplate(id, { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      toast.success("Template duplicated");
    },
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to duplicate template")),
  });
};

export const useArchiveEvaluationTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => archiveEvaluationTemplate(id),
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ["evaluation-templates"] });
      qc.invalidateQueries({ queryKey: ["evaluation-templates-dropdown"] });
      qc.invalidateQueries({ queryKey: ["evaluation-template", id] });
      qc.invalidateQueries({ queryKey: ["evaluation-template-versions", id] });
      toast.success("Template archived");
    },
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to archive template")),
  });
};

// ---- Collaborative Teacher Evaluation Hooks (Phase 2) ----

export const usePracticalEvaluation = (
  plannedId,
  applicationId,
  lang = "en",
  options = {}
) =>
  useQuery({
    queryKey: ["practical-evaluation", plannedId, applicationId],
    queryFn: () => getPracticalEvaluation(plannedId, applicationId, lang),
    enabled: Boolean(plannedId && applicationId) && (options.enabled ?? true),
    ...options,
  });

export const usePracticalEvaluationMeta = (
  plannedId,
  applicationId,
  options = {}
) =>
  useQuery({
    queryKey: ["practical-evaluation-meta", plannedId, applicationId],
    queryFn: () => getPracticalEvaluationMeta(plannedId, applicationId),
    enabled: Boolean(plannedId && applicationId) && (options.enabled ?? true),
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
    ...options,
  });

export const useSavePracticalDraft = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ plannedId, applicationId, payload }) =>
      savePracticalEvaluationDraft(plannedId, applicationId, payload),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({
        queryKey: ["practical-evaluation-meta", vars.plannedId, vars.applicationId],
      });
      qc.invalidateQueries({ queryKey: ["practical-exam-students"] });
      toast.success("Draft saved");
    },
    onError: (err) => {
      if (err?.response?.status === 409) return; // Handled inline with Reload banner
      toast.error(errorMessage(err, "Failed to save draft"));
    },
  });
};

export const useConfirmPracticalEvaluation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ plannedId, applicationId }) =>
      confirmPracticalEvaluation(plannedId, applicationId),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({
        queryKey: ["practical-evaluation", vars.plannedId, vars.applicationId],
      });
      toast.success("Sign-off confirmed");
    },
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to confirm sign-off")),
  });
};

export const useSubmitPracticalEvaluation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ plannedId, applicationId, payload }) =>
      submitPracticalEvaluation(plannedId, applicationId, payload),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({
        queryKey: ["practical-evaluation", vars.plannedId, vars.applicationId],
      });
      qc.invalidateQueries({
        queryKey: ["practical-evaluation-meta", vars.plannedId, vars.applicationId],
      });
      qc.invalidateQueries({ queryKey: ["practical-exam-students"] });
      toast.success("Evaluation submitted for backoffice approval");
    },
    onError: (err) => {
      if (err?.response?.status === 409) return;
      toast.error(errorMessage(err, "Failed to submit evaluation"));
    },
  });
};

