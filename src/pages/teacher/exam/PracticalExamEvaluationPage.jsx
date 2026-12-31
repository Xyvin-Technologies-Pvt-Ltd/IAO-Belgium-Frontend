import { useEffect, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import StatusBadge from "@/components/StatusBadge";
import { LoadingState, ErrorMessage } from "@/components/common";
import { useBreadcrumb } from "@/context/BreadCrumbContext";
import { useAuthStore } from "@/store/useAuthStore";
import {
  useConfirmPracticalEvaluation,
  usePracticalEvaluation,
  usePracticalEvaluationMeta,
  useSavePracticalDraft,
  useSubmitPracticalEvaluation,
} from "@/store/useEvaluationStore";
import EvaluationFormRunner from "@/components/evaluation/EvaluationFormRunner";
import { formatTZ } from "@/utils/dateUtils";

const answersToMap = (answers = []) => {
  const map = {};
  for (const row of answers || []) {
    if (row?.field_key) map[row.field_key] = row.value;
  }
  return map;
};

const mapToAnswers = (map = {}) =>
  Object.entries(map).map(([field_key, value]) => ({
    field_key,
    value: value === undefined ? null : value,
  }));

export default function PracticalExamEvaluationPage() {
  const { id: plannedId, applicationId } = useParams({ strict: false });
  const navigate = useNavigate();
  const { updateBreadcrumbs } = useBreadcrumb();
  const currentUser = useAuthStore((s) => s.user);

  const [lang, setLang] = useState("en");
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [revision, setRevision] = useState(1);
  const [dirty, setDirty] = useState(false);
  const [staleConflict, setStaleConflict] = useState(null);

  const { data, isLoading, error, refetch } = usePracticalEvaluation(
    plannedId,
    applicationId,
    lang
  );
  const saveDraftMutation = useSavePracticalDraft();
  const confirmMutation = useConfirmPracticalEvaluation();
  const submitMutation = useSubmitPracticalEvaluation();

  const bundle = data?.data;
  const submission = bundle?.submission;
  const exam = bundle?.exam;
  const student = bundle?.student;
  const template = submission?.template_snapshot;
  const isSubmitted = submission?.status === "submitted";

  // Lightweight 10s poll while draft is open
  const { data: metaRes } = usePracticalEvaluationMeta(
    plannedId,
    applicationId,
    { enabled: Boolean(submission && !isSubmitted) }
  );

  // Hydrate local form when server submission loads/refreshes (only if not dirty)
  useEffect(() => {
    if (!submission) return;
    if (!dirty) {
      setAnswers(answersToMap(submission.answers));
      setRevision(submission.revision || 1);
      setStepIdx(submission.current_step_index || 0);
      setLang(submission.language || template?.default_language || "en");
      setStaleConflict(null);
    }
  }, [submission?.revision, submission?._id, dirty]);

  // Detect co-examiner updates
  useEffect(() => {
    const meta = metaRes?.data;
    if (!meta || !submission) return;
    if (meta.revision > revision) {
      if (!dirty) {
        refetch();
      } else {
        const who = meta.last_edited_by
          ? `${meta.last_edited_by.first_name || ""} ${meta.last_edited_by.last_name || ""}`.trim()
          : "Another examiner";
        setStaleConflict(
          `${who} saved newer changes (Rev ${meta.revision}). Reload to view their updates before saving.`
        );
      }
    }
  }, [metaRes?.data?.revision, revision, dirty, submission, refetch]);

  useEffect(() => {
    if (!exam || !student) return;
    updateBreadcrumbs([
      {
        label: "Practical Exams",
        path: "/teacher/practical-exams",
        navigable: true,
      },
      {
        label: exam.name || "Exam",
        path: `/teacher/practical-exams/${plannedId}`,
        navigable: true,
      },
      {
        label: `${student.first_name} ${student.last_name}`,
        path: "",
        navigable: false,
      },
    ]);
    return () => updateBreadcrumbs([]);
  }, [exam?.name, student?.first_name, student?.last_name, plannedId, updateBreadcrumbs]);

  const handleChangeAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleReloadLatest = async () => {
    setDirty(false);
    setStaleConflict(null);
    await refetch();
  };

  const buildPayload = () => ({
    expected_revision: revision,
    language: lang,
    current_step_index: stepIdx,
    answers: mapToAnswers(answers),
  });

  const handleConflict = (err) => {
    if (err?.response?.status === 409) {
      setStaleConflict(
        err?.response?.data?.message ||
          "Another examiner updated this evaluation. Please reload the latest changes."
      );
    }
  };

  const handleSaveDraft = () => {
    saveDraftMutation.mutate(
      { plannedId, applicationId, payload: buildPayload() },
      {
        onSuccess: (res) => {
          const updated = res?.data;
          if (updated) {
            setRevision(updated.revision);
            setAnswers(answersToMap(updated.answers));
            setDirty(false);
            setStaleConflict(null);
            refetch();
          }
        },
        onError: handleConflict,
      }
    );
  };

  const handleSubmit = () => {
    submitMutation.mutate(
      { plannedId, applicationId, payload: buildPayload() },
      {
        onSuccess: () => {
          setDirty(false);
          setStaleConflict(null);
          refetch();
        },
        onError: handleConflict,
      }
    );
  };

  const handleConfirm = () => {
    confirmMutation.mutate({ plannedId, applicationId });
  };

  if (isLoading) {
    return <LoadingState text="Loading evaluation form..." fullHeight />;
  }

  if (error || !bundle || !template) {
    return (
      <div className="p-6">
        <ErrorMessage
          message={error?.message || "Failed to load evaluation form"}
          onRetry={refetch}
          variant="card"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 mt-4">
      {/* Header Banner Card (matches LMS style) */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              {exam?.uid && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ff8904]/10 text-[#ff8904] border border-[#ff8904]/20">
                  {exam.uid}
                </span>
              )}
              <h1 className="text-xl sm:text-2xl font-bold capitalize">
                {student?.first_name} {student?.last_name}
              </h1>
              <StatusBadge status={submission.status} />
              <Badge variant="outline">
                {template.name} v{submission.template_version}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
              {student?.uid && <span>Student ID: {student.uid}</span>}
              {exam?.name && <span>Exam: {exam.name}</span>}
              {exam?.exam_date && (
                <span>Date: {formatTZ(exam.exam_date, "DD-MM-YYYY")}</span>
              )}
              {exam?.location && <span>Location: {exam.location}</span>}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              navigate({
                to: "/teacher/practical-exams/$id",
                params: { id: plannedId },
              })
            }
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Exam
          </Button>
        </div>
      </div>

      <EvaluationFormRunner
        template={template}
        answers={answers}
        onChangeAnswer={handleChangeAnswer}
        prefilledKeys={submission.prefilled_keys || []}
        stepIdx={stepIdx}
        onStepChange={setStepIdx}
        lang={lang}
        onLangChange={setLang}
        readOnly={isSubmitted}
        status={submission.status}
        revision={revision}
        lastEditedBy={submission.last_edited_by}
        lastEditedAt={submission.last_edited_at}
        collaborators={submission.collaborators || []}
        assignedTeachers={bundle.assigned_teachers || []}
        currentUserId={currentUser?._id}
        history={submission.history || []}
        staleConflict={staleConflict}
        onReloadLatest={handleReloadLatest}
        onSaveDraft={handleSaveDraft}
        onConfirm={handleConfirm}
        onSubmit={handleSubmit}
        isSaving={saveDraftMutation.isPending}
        isConfirming={confirmMutation.isPending}
        isSubmitting={submitMutation.isPending}
      />
    </div>
  );
}
