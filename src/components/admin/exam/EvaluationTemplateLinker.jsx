import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ExternalLink, FileCheck2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import { useUpdateExam } from "@/store/useExamStore";
import { usePublishedEvaluationTemplatesDropdown } from "@/store/useEvaluationStore";

const NONE_VALUE = "__none__";

export default function EvaluationTemplateLinker({ exam, onSaved }) {
  const navigate = useNavigate();
  const updateExam = useUpdateExam();
  const { data: dropdownRes, isLoading } =
    usePublishedEvaluationTemplatesDropdown("practical_exam");

  const templates = dropdownRes?.data || [];
  const currentId =
    exam?.evaluation_template?._id || exam?.evaluation_template || NONE_VALUE;
  const [selectedId, setSelectedId] = useState(currentId);

  useEffect(() => {
    setSelectedId(
      exam?.evaluation_template?._id || exam?.evaluation_template || NONE_VALUE
    );
  }, [exam?._id, exam?.evaluation_template]);

  const linkedTemplate = templates.find((t) => t._id === selectedId) ||
    (typeof exam?.evaluation_template === "object"
      ? exam.evaluation_template
      : null);

  const isDirty = selectedId !== currentId;

  const handleSave = () => {
    updateExam.mutate(
      {
        id: exam._id,
        data: {
          evaluation_template: selectedId === NONE_VALUE ? null : selectedId,
        },
      },
      {
        onSuccess: () => onSaved?.(),
      }
    );
  };

  return (
    <div className="p-5 border rounded-lg bg-card text-card-foreground shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-primary" />
            Evaluation Form Template
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Link a published customizable VIVA evaluation template to this
            practical exam. Leave unset to keep using the legacy feedback form.
          </p>
        </div>
        {linkedTemplate?._id && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              navigate({
                to: "/admin/examination/evaluation-templates/$id",
                params: { id: linkedTemplate._id },
              })
            }
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Open Builder
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SearchableSelect
          className="sm:max-w-md w-full"
          value={selectedId}
          placeholder="Select published template"
          searchPlaceholder="Search templates..."
          disabled={isLoading || updateExam.isPending}
          isLoading={isLoading}
          items={[
            { _id: NONE_VALUE, name: "None (use legacy feedback form)" },
            ...templates.map((tpl) => ({
              _id: tpl._id,
              name: `${tpl.name} — v${tpl.version}${
                tpl.is_latest_published ? " (Latest)" : ""
              }`,
            })),
          ]}
          onChange={setSelectedId}
        />

        <Button
          type="button"
          size="sm"
          disabled={!isDirty || updateExam.isPending}
          onClick={handleSave}
        >
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {updateExam.isPending ? "Saving..." : "Save Template"}
        </Button>
      </div>

      {linkedTemplate?.version && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">Pinned v{linkedTemplate.version}</Badge>
          <span>
            Future edits require a new template version, so evaluations on this
            exam remain protected.
          </span>
        </div>
      )}
    </div>
  );
}

