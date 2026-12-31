import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Award,
  Eye,
  GitBranch,
  Layers,
  ListChecks,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Send,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingState, ErrorMessage } from "@/components/common";
import DashboardCard from "@/components/admin/dashboard/DashboardCard";
import StatusBadge from "@/components/StatusBadge";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import { useCanModify } from "@/hooks/useCanModify";
import { uploadFile } from "@/api/uploadApi";
import {
  useCreateNewTemplateVersion,
  useEvaluationTemplate,
  usePublishEvaluationTemplate,
  useUpdateEvaluationTemplate,
} from "@/store/useEvaluationStore";
import BuilderStructureTab from "@/components/admin/evaluation/BuilderStructureTab";
import BuilderBrandingTab from "@/components/admin/evaluation/BuilderBrandingTab";
import BuilderRulesTab from "@/components/admin/evaluation/BuilderRulesTab";
import BuilderGradingTab from "@/components/admin/evaluation/BuilderGradingTab";
import BuilderTranslationsTab from "@/components/admin/evaluation/BuilderTranslationsTab";
import BuilderVersionsTab from "@/components/admin/evaluation/BuilderVersionsTab";

const TABS = [
  { key: "structure", label: "Structure" },
  { key: "branding", label: "Branding & Logos" },
  { key: "rules", label: "Conditional Logic" },
  { key: "grading", label: "Grading & Safety" },
  { key: "translations", label: "Translations" },
  { key: "versions", label: "Versions" },
];

export default function EvaluationTemplateBuilderPage() {
  const { id } = useParams({ strict: false });
  const navigate = useNavigate();
  const { updateBreadcrumbs } = useBreadcrumb();
  const canModify = useCanModify("operations");

  const { data, isLoading, error, refetch } = useEvaluationTemplate(id);
  const saveMutation = useUpdateEvaluationTemplate();
  const publishMutation = usePublishEvaluationTemplate();
  const newVersionMutation = useCreateNewTemplateVersion();

  const serverTemplate = data?.data;
  const [draft, setDraft] = useState(null);
  const [pendingFiles, setPendingFiles] = useState({});
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [activeTab, setActiveTab] = useState("structure");
  const pendingFilesRef = useRef({});

  useEffect(() => {
    pendingFilesRef.current = pendingFiles;
  }, [pendingFiles]);

  const revokeAllPending = (map = pendingFilesRef.current) => {
    Object.values(map).forEach((entry) => {
      if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl);
    });
  };

  useEffect(() => {
    return () => revokeAllPending(pendingFilesRef.current);
  }, []);

  useEffect(() => {
    revokeAllPending(pendingFilesRef.current);
    setPendingFiles({});
    setDraft(null);
  }, [id]);

  const stageFile = (slotKey, file) => {
    if (!slotKey || !file) return;
    setPendingFiles((prev) => {
      if (prev[slotKey]?.previewUrl) {
        URL.revokeObjectURL(prev[slotKey].previewUrl);
      }
      return {
        ...prev,
        [slotKey]: {
          file,
          previewUrl: URL.createObjectURL(file),
          fileName: file.name,
        },
      };
    });
  };

  const clearStagedFile = (slotKey) => {
    if (!slotKey) return;
    setPendingFiles((prev) => {
      if (!prev[slotKey]) return prev;
      if (prev[slotKey].previewUrl) {
        URL.revokeObjectURL(prev[slotKey].previewUrl);
      }
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const resetPendingFiles = () => {
    revokeAllPending(pendingFilesRef.current);
    setPendingFiles({});
  };

  const template = draft ?? serverTemplate;
  const isDraft = template?.status === "draft";
  const readOnly = !isDraft || !canModify;
  const hasPendingFiles = Object.keys(pendingFiles).length > 0;
  const isBusy =
    isUploadingFiles || saveMutation.isPending || publishMutation.isPending;

  const isDirty = useMemo(() => {
    if (hasPendingFiles) return true;
    if (!draft || !serverTemplate) return false;
    return JSON.stringify(draft) !== JSON.stringify(serverTemplate);
  }, [hasPendingFiles, draft, serverTemplate]);

  const stats = useMemo(() => {
    const steps = template?.steps || [];
    const fieldCount = steps.reduce(
      (sum, s) =>
        sum +
        (s.sections || []).reduce(
          (ss, sec) => ss + (sec.fields || []).length,
          0
        ),
      0
    );
    const rulesCount = (template?.conditional_rules || []).length;
    const tracks = template?.grading_config?.tracks || [];
    return {
      stepCount: steps.length,
      fieldCount,
      rulesCount,
      tracksCount: tracks.length,
      tracksLabel: tracks.map((t) => t.key.toUpperCase()).join(" / ") || "—",
    };
  }, [template]);

  useEffect(() => {
    if (!serverTemplate) return;
    updateBreadcrumbs([
      {
        label: "Evaluation Templates",
        path: "/admin/examination/evaluation-templates",
        navigable: true,
      },
      {
        label: `${serverTemplate.name} (v${serverTemplate.version})`,
        path: "",
        navigable: false,
      },
    ]);
    return () => updateBreadcrumbs([]);
  }, [serverTemplate?.name, serverTemplate?.version, updateBreadcrumbs]);

  const buildCleanPayload = (tpl) => ({
    name: tpl.name,
    description: tpl.description || "",
    category: tpl.category || "practical_exam",
    default_language: tpl.default_language || "en",
    supported_languages: tpl.supported_languages || ["en", "nl", "fr", "de"],
    translations: tpl.translations || {},
    branding: tpl.branding || { show_header_logos: true, logos: [] },
    collaboration: tpl.collaboration || {
      allow_co_examiner_edit: true,
      require_all_examiners_confirm: false,
    },
    steps: tpl.steps || [],
    conditional_rules: tpl.conditional_rules || [],
    grading_config: tpl.grading_config || {
      enabled: false,
      override_requires_reason: true,
      tracks: [],
    },
  });

  const uploadPendingFilesAndBuildPayload = async (baseTemplate) => {
    const payload = JSON.parse(JSON.stringify(buildCleanPayload(baseTemplate)));
    const targets = [];

    for (const logo of payload.branding?.logos || []) {
      const key = `logo:${logo.id}`;
      if (pendingFiles[key]?.file) {
        targets.push({ key, file: pendingFiles[key].file, apply: (url) => { logo.file_url = url; } });
      }
    }
    for (const step of payload.steps || []) {
      for (const sec of step.sections || []) {
        for (const field of sec.fields || []) {
          if (field.type === "image") {
            const key = `field:${field.id}`;
            if (pendingFiles[key]?.file) {
              targets.push({ key, file: pendingFiles[key].file, apply: (url) => { field.media_url = url; } });
            }
          }
          if (field.type === "pdf_embed") {
            for (const doc of field.documents || []) {
              const key = `doc:${doc.id}`;
              if (pendingFiles[key]?.file) {
                targets.push({ key, file: pendingFiles[key].file, apply: (url) => { doc.file_url = url; } });
              }
            }
          }
        }
      }
    }

    if (targets.length === 0) return payload;

    setIsUploadingFiles(true);
    try {
      for (const target of targets) {
        const res = await uploadFile(target.file);
        const uploadedUrl = res?.data?.key || res?.data?.file_url || "";
        if (!uploadedUrl) {
          throw new Error(`Upload failed for ${target.file.name}`);
        }
        target.apply(uploadedUrl);
      }
      return payload;
    } finally {
      setIsUploadingFiles(false);
    }
  };

  const handleSave = async () => {
    if (!template || readOnly) return;
    try {
      const payload = await uploadPendingFilesAndBuildPayload(template);
      await saveMutation.mutateAsync({ id, data: payload });
      resetPendingFiles();
      setDraft(null);
      refetch();
    } catch (err) {
      toast.error(err?.message || "Failed to upload files or save draft");
    }
  };

  const handlePublish = async () => {
    if (!template || readOnly) return;
    try {
      if (isDirty) {
        const payload = await uploadPendingFilesAndBuildPayload(template);
        await saveMutation.mutateAsync({ id, data: payload });
        resetPendingFiles();
        setDraft(null);
      }
      publishMutation.mutate(id);
    } catch (err) {
      toast.error(err?.message || "Failed to upload files before publishing");
    }
  };

  const handleCreateNewVersion = () => {
    newVersionMutation.mutate(id, {
      onSuccess: (res) => {
        const nextId = res?.data?._id;
        if (nextId) {
          navigate({
            to: "/admin/examination/evaluation-templates/$id",
            params: { id: nextId },
          });
        }
      },
    });
  };

  if (isLoading) {
    return <LoadingState text="Loading evaluation template..." fullHeight />;
  }

  if (error || !template) {
    return (
      <div className="p-6">
        <ErrorMessage
          message={error?.message || "Failed to load evaluation template"}
          onRetry={refetch}
          variant="card"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-4 pb-12">
      {/* 1. Header Banner & Action Bar (matches MarkingSchemePage.jsx) */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              {template.uid && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ff8904]/10 text-[#ff8904] border border-[#ff8904]/20">
                  {template.uid}
                </span>
              )}
              {readOnly ? (
                <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">
                  {template.name}
                </h1>
              ) : (
                <Input
                  value={template.name || ""}
                  onChange={(e) =>
                    setDraft({ ...template, name: e.target.value })
                  }
                  className="h-9 text-lg font-bold max-w-lg"
                />
              )}
              <Badge variant="outline">v{template.version}</Badge>
              <StatusBadge status={template.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="capitalize">
                {String(template.category || "").replace("_", " ")}
              </span>
              {" · "}
              {template.linked_exams_count || 0} linked exam(s)
              {template.description ? ` · ${template.description}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center flex-wrap shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                navigate({
                  to: "/admin/examination/evaluation-templates/$id/preview",
                  params: { id },
                })
              }
            >
              <Eye className="h-4 w-4 mr-1.5" />
              Preview Form
            </Button>
            {!isDraft && canModify && (
              <Button
                type="button"
                size="sm"
                disabled={newVersionMutation.isPending}
                onClick={handleCreateNewVersion}
              >
                {newVersionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <GitBranch className="h-4 w-4 mr-1.5" />
                )}
                Create New Draft Version
              </Button>
            )}
            {!readOnly && (
              <>
                {isDirty && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      resetPendingFiles();
                      setDraft(null);
                    }}
                    disabled={isBusy}
                    className="gap-1.5"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Discard
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!isDirty || isBusy}
                  onClick={handleSave}
                >
                  {isUploadingFiles || saveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-1.5" />
                  )}
                  {isUploadingFiles ? "Uploading files..." : "Save Draft"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isBusy}
                  onClick={handlePublish}
                >
                  {publishMutation.isPending || isUploadingFiles ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-1.5" />
                  )}
                  {isUploadingFiles ? "Uploading..." : "Publish"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Overview Stat Cards Grid (matches MarkingSchemePage.jsx) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          title="Steps"
          value={String(stats.stepCount)}
          subtitle="Evaluation workflow pages"
          icon={Layers}
        />
        <DashboardCard
          title="Fields"
          value={String(stats.fieldCount)}
          subtitle="Inputs, PDFs, instructions & signatures"
          icon={ListChecks}
        />
        <DashboardCard
          title="Conditional Rules"
          value={String(stats.rulesCount)}
          subtitle="Dynamic show/hide rules"
          icon={SlidersHorizontal}
        />
        <DashboardCard
          title="Grading Tracks"
          value={String(stats.tracksCount)}
          subtitle={stats.tracksLabel}
          icon={Award}
        />
      </div>

      {!isDraft && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            This version is <strong>{template.status}</strong> and read-only so
            existing evaluations remain protected. Click{" "}
            <strong>Create New Draft Version</strong> to customize it.
          </span>
        </div>
      )}

      {/* 3. Orange-Underline Tabs (matches pages/admin/results/index.jsx) */}
      <div className="border-b border-gray-200 dark:border-gray-700 flex gap-6 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? "border-[#ff8904] text-[#ff8904]"
                : "border-transparent text-gray-500 dark:text-white/70 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/30"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Tab Contents */}
      <div>
        {activeTab === "structure" && (
          <BuilderStructureTab
            template={template}
            onChange={setDraft}
            readOnly={readOnly}
            pendingFiles={pendingFiles}
            onStageFile={stageFile}
            onClearStagedFile={clearStagedFile}
          />
        )}
        {activeTab === "branding" && (
          <BuilderBrandingTab
            template={template}
            onChange={setDraft}
            readOnly={readOnly}
            pendingFiles={pendingFiles}
            onStageFile={stageFile}
            onClearStagedFile={clearStagedFile}
          />
        )}
        {activeTab === "rules" && (
          <BuilderRulesTab
            template={template}
            onChange={setDraft}
            readOnly={readOnly}
          />
        )}
        {activeTab === "grading" && (
          <BuilderGradingTab
            template={template}
            onChange={setDraft}
            readOnly={readOnly}
          />
        )}
        {activeTab === "translations" && (
          <BuilderTranslationsTab
            template={template}
            onChange={setDraft}
            readOnly={readOnly}
          />
        )}
        {activeTab === "versions" && (
          <BuilderVersionsTab
            templateId={id}
            canModify={canModify}
            onCreateNewVersion={handleCreateNewVersion}
          />
        )}
      </div>
    </div>
  );
}
