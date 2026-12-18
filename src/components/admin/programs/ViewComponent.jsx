import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  X,
  FileText,
  CheckCircle,
  XCircle,
  Eye,
  ChevronDown,
  ChevronUp,
  Layers,
  Unlink2,
  Link2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatTZ } from "@/utils/dateUtils";
import { openSecureFile, getFileExtension } from "@/utils/secureFile";
import { useSecureHtml } from "@/hooks/useSecureHtml";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useGetComponentById,
  useLinkComponentSystemId,
  useUnlinkComponentSystemId,
} from "@/store/useComponentStore";
import { useGetComponents } from "@/store/useDropdownStore";
import { toast } from "sonner";
import moment from "moment";

const ViewComponent = ({ open, onClose, componentData, program }) => {
  const { t, i18n } = useTranslation();
  const [isSharedProgramsOpen, setIsSharedProgramsOpen] = useState(false);
  const [linkSearch, setLinkSearch] = useState("");
  const [showLinkSuggestions, setShowLinkSuggestions] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const debouncedLinkSearch = useDebounce(linkSearch, 200);

  const componentId = open ? componentData?._id : null;
  const { data: componentResponse } = useGetComponentById(componentId);
  const fetchedComponent = componentResponse?.data;
  const viewData = fetchedComponent
    ? { ...componentData, ...fetchedComponent }
    : componentData;

  const programLanguageId =
    program?.language?._id || program?.language || null;

  const { data: linkModulesData } = useGetComponents(
    {
      type: "module",
      search: debouncedLinkSearch,
      ...(programLanguageId && { language: programLanguageId }),
    },
    {
      enabled:
        open &&
        viewData?.type === "module" &&
        debouncedLinkSearch.length > 2,
    },
  );

  const linkMutation = useLinkComponentSystemId();
  const unlinkMutation = useUnlinkComponentSystemId();

  useMemo(() => {
    if (i18n.language) {
      moment.locale(i18n.language);
    }
  }, [i18n.language]);

  //* Rewrite embedded private-file references in rich text to presigned URLs.
  const secureAdditionalContext = useSecureHtml(viewData?.additional_context);
  const secureInstruction = useSecureHtml(viewData?.instruction);

  const linkSuggestions = (() => {
    const modules = linkModulesData?.data || [];
    const unique = [];
    const currentId = viewData?._id?.toString();
    const currentSystemId = viewData?.system_id;

    //* List every matching programme (master + lateral entry); picking any still links the whole family.
    for (const module of modules) {
      if (module._id?.toString() === currentId) continue;
      if (currentSystemId && module.system_id === currentSystemId) continue;
      unique.push(module);
    }
    return unique;
  })();

  if (!open || !componentData) return null;

  const getTypeLabel = (type) => {
    const typeLabels = {
      module: t("componentManagement.types.module"),
      app: t("componentManagement.types.app"),
      resource: t("componentManagement.types.resource"),
      exam: t("componentManagement.types.exam"),
    };
    return typeLabels[type] || type;
  };

  const formatProgramLabel = (program) => {
    if (!program) return "";
    const parts = [program.name].filter(Boolean);
    const city = program.city?.name;
    const language = program.language?.name;
    if (city || language) {
      parts.push([city, language].filter(Boolean).join(" · "));
    }
    return parts.join(" — ");
  };

  const formatSharedSiblingLabel = (sibling) => {
    const moduleParts = [sibling.name].filter(Boolean);
    if (sibling.uid) moduleParts.push(`(${sibling.uid})`);
    const moduleLabel = moduleParts.join(" ");
    const program = sibling.program || sibling;
    const programLabel = formatProgramLabel(program);
    const programUid = program?.uid;
    const programParts = [programLabel].filter(Boolean);
    if (programUid) programParts.push(`(${programUid})`);
    return [moduleLabel, programParts.join(" ")].filter(Boolean).join(" — ");
  };

  const getResourceMeta = (file) => {
    if (file?.type === "link") {
      try {
        const normalized = /^https?:\/\//i.test(file.url)
          ? file.url
          : `https://${file.url}`;
        return new URL(normalized).hostname.replace(/^www\./, "");
      } catch {
        return t("resourceModule.resources.linkFallback", "External link");
      }
    }
    const ext = getFileExtension(file?.url);
    return ext ? ext.toUpperCase() : t("resourceModule.resources.fileFallback", "File");
  };

  const handleView = async (file) => {
    const rawUrl = file?.url?.trim();
    if (!rawUrl) return;

    //* External links open directly; uploaded files go through a short-lived presigned URL.
    if (file.type === "link") {
      const targetUrl = /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : `https://${rawUrl}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }

    try {
      await openSecureFile(rawUrl);
    } catch (error) {
      toast.error(error?.message || t("common.error", "Failed to open file"));
    }
  };

  const sharedPrograms =
    viewData?.type === "module" && Array.isArray(viewData.shared_programs)
      ? viewData.shared_programs
      : [];

  const isLinking = linkMutation.isPending;
  const isUnlinking = unlinkMutation.isPending;
  const isBusy = isLinking || isUnlinking;

  const formatFlags = (flags = {}) =>
    t("componentManagement.financialFlagsSummary", {
      paid: flags.paid || 0,
      pendingFkf: flags.pending_fkf || 0,
      kmo: flags.kmo || 0,
    });

  const showBlockErrorToast = (error) => {
    const sharedCount = error?.data?.shared_plannings || 0;
    if (sharedCount > 0) {
      toast.error(
        t("componentManagement.sharedPlanningsWarning", {
          count: sharedCount,
        }),
      );
      return;
    }
    toast.error(error?.message || t("common.error", "Something went wrong"));
  };

  const runLink = (module, force = false) => {
    if (!viewData?._id || !module?._id) return;
    setLinkSearch(module.name);
    setShowLinkSuggestions(false);
    linkMutation.mutate(
      {
        id: viewData._id,
        target_component_id: module._id,
        force,
      },
      {
        onSuccess: (response) => {
          setLinkSearch("");
          setConfirmAction(null);
          toast.success(response?.message || t("common.success", "Success"));
        },
        onError: (error) => {
          if (error?.status === 409 || error?.code === "SYSTEM_ID_LINK_BLOCKED") {
            showBlockErrorToast(error);
            setConfirmAction({
              type: "link_force",
              module,
              block: error.data || {},
            });
            return;
          }
          setConfirmAction(null);
          toast.error(error?.message || t("componentManagement.linkFailed"));
        },
      },
    );
  };

  const runUnlink = (force = false) => {
    if (!viewData?._id) return;
    unlinkMutation.mutate(
      { id: viewData._id, force },
      {
        onSuccess: (response) => {
          setConfirmAction(null);
          toast.success(response?.message || t("common.success", "Success"));
        },
        onError: (error) => {
          if (error?.status === 409 || error?.code === "SYSTEM_ID_UNLINK_BLOCKED") {
            showBlockErrorToast(error);
            setConfirmAction({
              type: "unlink_force",
              block: error.data || {},
            });
            return;
          }
          setConfirmAction(null);
          toast.error(error?.message || t("componentManagement.unlinkFailed"));
        },
      },
    );
  };

  const handleLinkSelect = (module) => {
    if (!viewData?._id || !module?._id || isBusy) return;
    setLinkSearch(module.name);
    setShowLinkSuggestions(false);
    setConfirmAction({
      type: "link",
      module,
      familyCount: sharedPrograms.length,
    });
  };

  const handleUnlink = () => {
    if (!viewData?._id || isBusy) return;
    setConfirmAction({ type: "unlink" });
  };

  const closeConfirm = () => {
    if (isBusy) return;
    setConfirmAction(null);
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "link") {
      runLink(confirmAction.module, false);
      return;
    }
    if (confirmAction.type === "link_force") {
      runLink(confirmAction.module, true);
      return;
    }
    if (confirmAction.type === "unlink") {
      runUnlink(false);
      return;
    }
    if (confirmAction.type === "unlink_force") {
      runUnlink(true);
    }
  };

  const confirmTitle = (() => {
    switch (confirmAction?.type) {
      case "unlink":
      case "unlink_force":
        return t("componentManagement.unlinkConfirmTitle");
      case "link_force":
        return t("componentManagement.linkForceTitle");
      default:
        return t("componentManagement.linkConfirmTitle");
    }
  })();

  const confirmDescription = (() => {
    if (!confirmAction) return null;
    if (confirmAction.type === "unlink") {
      return t("componentManagement.unlinkConfirm");
    }
    if (confirmAction.type === "link") {
      return confirmAction.familyCount > 0
        ? t("componentManagement.linkConfirmFamily", {
            count: confirmAction.familyCount,
          })
        : t("componentManagement.linkConfirm");
    }
    if (confirmAction.type === "link_force") {
      const block = confirmAction.block || {};
      return (
        <>
          <p>{t("componentManagement.linkForceIntro")}</p>
          {block.name_mismatch && (
            <p className="mt-2">{t("componentManagement.linkNameMismatch")}</p>
          )}
          <p className="mt-2">
            {t("componentManagement.linkForceSource", {
              summary: formatFlags(block.source),
            })}
          </p>
          <p className="mt-1">
            {t("componentManagement.linkForceTarget", {
              summary: formatFlags(block.target),
            })}
          </p>
          {(block.shared_plannings || 0) > 0 && (
            <p className="mt-2">
              {t("componentManagement.sharedPlanningsWarning", {
                count: block.shared_plannings,
              })}
            </p>
          )}
        </>
      );
    }
    if (confirmAction.type === "unlink_force") {
      const block = confirmAction.block || {};
      return (
        <>
          <p>{t("componentManagement.unlinkForceIntro")}</p>
          <p className="mt-2">
            {t("componentManagement.unlinkForceFamily", {
              summary: formatFlags(block.family),
            })}
          </p>
          {(block.shared_plannings || 0) > 0 && (
            <p className="mt-2">
              {t("componentManagement.sharedPlanningsWarning", {
                count: block.shared_plannings,
              })}
            </p>
          )}
        </>
      );
    }
    return null;
  })();

  const confirmButtonLabel = (() => {
    if (confirmAction?.type === "unlink" || confirmAction?.type === "unlink_force") {
      if (isUnlinking) return t("componentManagement.unlinking");
      if (confirmAction.type === "unlink_force") {
        return t("componentManagement.forceContinue");
      }
      return t("componentManagement.unlinkLabel");
    }
    if (isLinking) return t("componentManagement.linking");
    if (confirmAction?.type === "link_force") {
      return t("componentManagement.forceContinue");
    }
    return t("common.confirm");
  })();

  return (
    <>
      <style jsx>{`
        .instruction-content p {
          margin: 0.25rem 0;
        }
        .instruction-content p:first-child {
          margin-top: 0;
        }
        .instruction-content p:last-child {
          margin-bottom: 0;
        }
        .instruction-content ul {
          margin: 0.5rem 0;
          padding-left: 1.5rem;
          list-style-type: disc;
        }
        .instruction-content ol {
          margin: 0.5rem 0;
          padding-left: 1.5rem;
          list-style-type: decimal;
        }
        .instruction-content li {
          margin: 0.125rem 0;
        }
        .instruction-content strong {
          font-weight: 600;
        }
        .instruction-content ul ul,
        .instruction-content ol ol,
        .instruction-content ul ol,
        .instruction-content ol ul {
          margin: 0.25rem 0;
        }
      `}</style>
      <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
        <div className="bg-white dark:bg-black border rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b">
            <div>
              <h2 className="text-xl font-bold">
                {viewData.name || viewData.linked_exam?.name} -{" "}
                {viewData.uid}
              </h2>
              <p className="text-sm text-muted-foreground">
                {getTypeLabel(viewData.type)}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium text-sm text-muted-foreground">
                  {program?.duration_unit && program.duration_unit !== "years"
                    ? t("componentManagement.levelLabel", "Level")
                    : t("componentManagement.year")}
                </h3>
                <p className="text-lg">{viewData.year}</p>
              </div>

              {viewData.submission_deadline && (
                <div>
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {t("componentManagement.submissionDeadlineLabel")}
                  </h3>
                  <p className="text-lg">
                    {formatTZ(viewData.submission_deadline, "DD-MM-YYYY")}
                  </p>
                </div>
              )}

              {viewData.amount !== undefined &&
                viewData.type === "module" && (
                  <div>
                    <h3 className="font-medium text-sm text-muted-foreground">
                      {t("componentManagement.amountLabel")}
                    </h3>
                    <p className="text-lg">
                      {viewData.currency
                        ? `${viewData.currency} ${viewData.amount || 0}`
                        : viewData.amount || 0}
                    </p>
                  </div>
                )}
            </div>

            {viewData.type === "exam" && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg border border-dashed border-muted-foreground/30">
                <div>
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {t("componentManagement.linkedModuleLabel")}
                  </h3>
                  <p className="text-base font-semibold">
                    {viewData.linked_module?.name || t("common.notAvailable")}
                    {viewData.linked_module?.module_number &&
                      ` (${
                        program?.duration_unit && program.duration_unit !== "years"
                          ? t("componentManagement.levelLabel", "Level")
                          : t("componentManagement.year")
                      } ${viewData.linked_module.module_number})`}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 italic">
                    {t("componentManagement.linkedModuleHint")}
                  </p>
                </div>
                <div>
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {t("componentManagement.linkedExamLabel")}
                  </h3>
                  <p className="text-base font-semibold">
                    {viewData.linked_exam?.name || t("common.notAvailable")}
                    {viewData.linked_exam?.uid &&
                      ` (${viewData.linked_exam.uid})`}
                  </p>
                </div>
              </div>
            )}

            {viewData.type === "module" && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-sm text-muted-foreground">
                      {t("componentManagement.sharedProgramsLabel")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("componentManagement.sharedProgramsHint")}
                    </p>
                  </div>
                  {sharedPrograms.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleUnlink}
                      disabled={isUnlinking || isLinking}
                      className="shrink-0 text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Unlink2 className="h-4 w-4 mr-1.5" />
                      {isUnlinking
                        ? t("componentManagement.unlinking")
                        : t("componentManagement.unlinkLabel")}
                    </Button>
                  )}
                </div>

                {sharedPrograms.length > 0 ? (
                  <Collapsible
                    open={isSharedProgramsOpen}
                    onOpenChange={setIsSharedProgramsOpen}
                    className="border rounded-xl bg-muted/30 border-border/60 overflow-hidden transition-all duration-200"
                  >
                    <CollapsibleTrigger asChild>
                      <button
                        type="button"
                        className="w-full flex items-center justify-between p-3.5 text-left font-medium hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Layers className="h-4 w-4 text-orange-500 flex-shrink-0" />
                          <span className="text-sm font-semibold">
                            {t("componentManagement.sharedProgramsLabel")}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 rounded-full">
                            {sharedPrograms.length}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                          <span>
                            {isSharedProgramsOpen
                              ? t("common.hideDetails", "Hide details")
                              : t("common.showDetails", "Show details")}
                          </span>
                          {isSharedProgramsOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </div>
                      </button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="px-4 pb-4 pt-1 space-y-3 border-t border-border/40 bg-background/50">
                      <p className="text-xs text-muted-foreground pt-2">
                        {t("componentManagement.sharedProgramsHint")}
                      </p>
                      <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {sharedPrograms.map((sharedSibling) => (
                          <li
                            key={sharedSibling._id}
                            className="text-sm bg-muted/50 hover:bg-muted/80 border border-border/40 rounded-lg px-3 py-2 flex items-center justify-between transition-colors"
                          >
                            <span className="font-medium text-foreground">
                              {formatSharedSiblingLabel(sharedSibling)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    {t("componentManagement.sharedProgramsEmpty")}
                  </p>
                )}

                <div className="relative pt-2">
                  <label className="font-medium text-sm text-muted-foreground mb-2 flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5" />
                    {t("componentManagement.linkToModuleLabel")}
                  </label>
                  <Input
                    value={linkSearch}
                    placeholder={t("componentManagement.linkToModulePlaceholder")}
                    disabled={isLinking || isUnlinking}
                    onChange={(e) => {
                      setLinkSearch(e.target.value);
                      setShowLinkSuggestions(true);
                    }}
                    onFocus={() => {
                      if (linkSearch.length > 2) setShowLinkSuggestions(true);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowLinkSuggestions(false), 150);
                    }}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("componentManagement.linkToModuleHint")}
                  </p>
                  {showLinkSuggestions &&
                    debouncedLinkSearch.length > 2 &&
                    linkSuggestions.length > 0 && (
                      <div className="absolute z-50 w-full mt-1 bg-popover text-popover-foreground border rounded-md shadow-md max-h-60 overflow-y-auto">
                        {linkSuggestions.map((module) => (
                          <button
                            type="button"
                            key={module._id}
                            className="w-full text-left p-3 hover:bg-accent hover:text-accent-foreground cursor-pointer border-b last:border-b-0"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleLinkSelect(module)}
                            disabled={isLinking}
                          >
                            <p className="font-medium text-sm">{module.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {[
                                module.program?.name,
                                module.program?.city?.name,
                                module.uid || module.program?.uid,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  {isLinking && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {t("componentManagement.linking")}
                    </p>
                  )}
                </div>
              </div>
            )}

            {viewData.type === "module" && viewData.additional_context && (
              <div>
                <h3 className="font-medium text-sm text-muted-foreground mb-2">
                  {t("componentManagement.additionalContextLabel", "Additional Context")}
                </h3>
                <div className="bg-muted rounded-lg p-4">
                  <div
                    className="text-sm leading-relaxed instruction-content"
                    dangerouslySetInnerHTML={{
                      __html: secureAdditionalContext,
                    }}
                  />
                </div>
              </div>
            )}

            {viewData.instruction && (
              <div>
                <h3 className="font-medium text-sm text-muted-foreground mb-2">
                  {t("componentManagement.instructionsLabel")}
                </h3>
                <div className="bg-muted rounded-lg p-4">
                  <div
                    className="text-sm leading-relaxed instruction-content"
                    dangerouslySetInnerHTML={{
                      __html: secureInstruction,
                    }}
                  />
                </div>
              </div>
            )}
            {viewData.files && viewData.files.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {t("resourceModule.resources.title")}
                  </h3>
                  <span className="px-2 py-0.5 text-xs font-semibold bg-muted text-muted-foreground border border-border/60 rounded-full">
                    {viewData.files.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {viewData.files.map((file, index) => {
                    const isLink = file.type === "link";
                    const metaLabel = getResourceMeta(file);
                    return (
                      <button
                        key={file._id || index}
                        type="button"
                        onClick={() => handleView(file)}
                        title={file.name || file.url}
                        className="group flex items-center justify-between gap-3 w-full min-w-0 text-left p-3 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/60 hover:border-border transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                              isLink
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                : "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20"
                            }`}
                          >
                            {isLink ? (
                              <Link2 className="h-4 w-4" />
                            ) : (
                              <FileText className="h-4 w-4" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-foreground truncate">
                              {file.name || file.url}
                            </p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {metaLabel}
                            </p>
                          </div>
                        </div>
                        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-muted-foreground group-hover:text-foreground group-hover:bg-background border border-transparent group-hover:border-border/60 transition-colors">
                          {isLink ? (
                            <ExternalLink className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {viewData.submissions && viewData.type === "app" && (
              <div>
                <h3 className="font-medium text-sm text-muted-foreground mb-3">
                  {t("componentManagement.submissionTypesLabel")}
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {viewData.submissions.onboarding ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.onboarding")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewData.submissions.scientific_research_intro ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.scientificResearchIntro")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewData.submissions.peer_groups ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.peerGroups")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewData.submissions.internships ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.internships")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewData.submissions.essays ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.essays")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewData.submissions.case_studies ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm">{t("componentManagement.caseStudies")}</span>
                  </div>
                </div>
              </div>
            )}

            <Separator />

            <div className="flex items-center justify-between">
              <span className="font-medium text-sm text-muted-foreground">
                {t("componentManagement.activeStatus")}
              </span>
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${viewData.status ? "bg-green-500" : "bg-red-500"}`}
                />
                <span className="text-sm font-medium">
                  {viewData.status ? t("common.active") : t("common.inactive")}
                </span>
              </div>
            </div>
          </div>
          <div className="flex justify-end p-6 border-t">
            <Button variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={!!confirmAction} onOpenChange={(isOpen) => !isOpen && closeConfirm()}>
        <DialogContent
          className="z-[100] sm:max-w-md"
          overlayClassName="z-[100]"
          showCloseButton={!isBusy}
          onPointerDownOutside={(e) => {
            if (isBusy) e.preventDefault();
          }}
          onEscapeKeyDown={(e) => {
            if (isBusy) e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>{confirmTitle}</DialogTitle>
            <DialogDescription asChild>
              <div className="text-sm text-muted-foreground space-y-1">
                {confirmDescription}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={closeConfirm} disabled={isBusy}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleConfirm} disabled={isBusy}>
              {confirmButtonLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ViewComponent;
