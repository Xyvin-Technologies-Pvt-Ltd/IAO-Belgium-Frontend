import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Archive,
  Copy,
  Eye,
  GitBranch,
  Pencil,
  Play,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import { Pagination } from "@/components/ui/table/Pagination";
import RowActionMenu from "@/components/ui/table/RowActionMenu";
import StatusBadge from "@/components/StatusBadge";
import ErrorMessage from "@/components/common/ErrorMessage";
import { useDebounce } from "@/hooks/useDebounce";
import { useCanModify } from "@/hooks/useCanModify";
import { formatTZ } from "@/utils/dateUtils";
import {
  useArchiveEvaluationTemplate,
  useCreateEvaluationTemplate,
  useCreateNewTemplateVersion,
  useDuplicateEvaluationTemplate,
  useEvaluationTemplates,
} from "@/store/useEvaluationStore";

const makeBlankTemplate = (name, description, category) => ({
  name,
  description,
  category,
  default_language: "en",
  supported_languages: ["en", "nl", "fr", "de"],
  branding: { show_header_logos: true, logos: [] },
  collaboration: {
    allow_co_examiner_edit: true,
    require_all_examiners_confirm: false,
  },
  steps: [
    {
      id: `step_${Date.now()}`,
      key: "step_1",
      title: "Evaluation Step 1",
      instructions: "",
      sequence: 0,
      sections: [
        {
          id: `sec_${Date.now()}`,
          key: "section_1",
          title: "General Information",
          instructions: "",
          sequence: 0,
          fields: [
            {
              id: `f_${Date.now()}`,
              key: "examiner_notes",
              type: "textarea",
              label: "Evaluation Notes",
              required: false,
              include_in_student_view: true,
              sequence: 0,
            },
          ],
        },
      ],
    },
  ],
  conditional_rules: [],
  grading_config: {
    enabled: false,
    override_requires_reason: true,
    tracks: [],
  },
});

export default function EvaluationTemplatesPage() {
  const navigate = useNavigate();
  const canModify = useCanModify("operations");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const { data, isLoading, error, refetch, isFetching } = useEvaluationTemplates({
    page,
    limit: rowsPerPage,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  });

  const createMutation = useCreateEvaluationTemplate();
  const newVersionMutation = useCreateNewTemplateVersion();
  const duplicateMutation = useDuplicateEvaluationTemplate();
  const archiveMutation = useArchiveEvaluationTemplate();

  const rows = data?.data || [];
  const totalRows = data?.total_count || 0;
  const colCount = 9;

  const handleCreate = () => {
    if (!newName.trim()) return;
    createMutation.mutate(
      makeBlankTemplate(newName.trim(), newDesc.trim(), "practical_exam"),
      {
        onSuccess: (res) => {
          setCreateOpen(false);
          setNewName("");
          setNewDesc("");
          const id = res?.data?._id;
          if (id) {
            navigate({
              to: "/admin/examination/evaluation-templates/$id",
              params: { id },
            });
          }
        },
      }
    );
  };

  const handleNewVersion = (tpl) => {
    newVersionMutation.mutate(tpl._id, {
      onSuccess: (res) => {
        const id = res?.data?._id;
        if (id) {
          navigate({
            to: "/admin/examination/evaluation-templates/$id",
            params: { id },
          });
        }
      },
    });
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search evaluation templates..."
            className="max-w-xs bg-sidebar border-sidebar-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 bg-sidebar border-sidebar-border">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {canModify && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            New Template
          </Button>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>UID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-center">Version</TableHead>
            <TableHead className="text-center">Steps / Fields</TableHead>
            <TableHead className="text-center">Linked Exams</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody
          className={isFetching ? "opacity-50 pointer-events-none" : ""}
        >
          {isLoading ? (
            <TableSkeleton rows={rowsPerPage} columns={colCount} />
          ) : error ? (
            <TableRow>
              <TableCell colSpan={colCount} className="text-center p-8">
                <ErrorMessage
                  message={error?.message || "Failed to load templates"}
                  onRetry={refetch}
                  variant="inline"
                />
              </TableCell>
            </TableRow>
          ) : rows.length > 0 ? (
            rows.map((tpl) => (
              <TableRow
                key={tpl._id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() =>
                  navigate({
                    to: "/admin/examination/evaluation-templates/$id",
                    params: { id: tpl._id },
                  })
                }
              >
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {tpl.uid}
                </TableCell>
                <TableCell className="font-medium text-dashboard-text dark:text-white">
                  {tpl.name}
                </TableCell>
                <TableCell className="capitalize">
                  {String(tpl.category || "").replace("_", " ")}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="outline">v{tpl.version}</Badge>
                </TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {tpl.step_count} steps · {tpl.field_count} fields
                </TableCell>
                <TableCell className="text-center">
                  {tpl.linked_exams_count || 0}
                </TableCell>
                <TableCell className="text-muted-foreground whitespace-nowrap">
                  {tpl.updatedAt ? formatTZ(tpl.updatedAt, "DD-MM-YYYY") : "—"}
                </TableCell>
                <TableCell>
                  <StatusBadge status={tpl.status} />
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <RowActionMenu
                    actions={[
                      {
                        label: tpl.status === "draft" ? "Edit Draft" : "View",
                        icon: tpl.status === "draft" ? Pencil : Eye,
                        onClick: () =>
                          navigate({
                            to: "/admin/examination/evaluation-templates/$id",
                            params: { id: tpl._id },
                          }),
                      },
                      {
                        label: "Preview Form",
                        icon: Play,
                        onClick: () =>
                          navigate({
                            to: "/admin/examination/evaluation-templates/$id/preview",
                            params: { id: tpl._id },
                          }),
                      },
                      ...(canModify && tpl.status === "published"
                        ? [
                            {
                              label: "Create New Version",
                              icon: GitBranch,
                              disabled: newVersionMutation.isPending,
                              onClick: () => handleNewVersion(tpl),
                            },
                          ]
                        : []),
                      ...(canModify
                        ? [
                            {
                              label: "Duplicate",
                              icon: Copy,
                              disabled: duplicateMutation.isPending,
                              onClick: () =>
                                duplicateMutation.mutate({ id: tpl._id }),
                            },
                          ]
                        : []),
                      ...(canModify && tpl.status !== "archived"
                        ? [
                            {
                              label: "Archive",
                              icon: Archive,
                              className: "text-destructive focus:text-destructive",
                              disabled: archiveMutation.isPending,
                              onClick: () => archiveMutation.mutate(tpl._id),
                            },
                          ]
                        : []),
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={colCount}
                className="py-10 text-center text-sm text-muted-foreground"
              >
                No evaluation templates yet. Click <strong>New Template</strong>{" "}
                to create your first evaluation form.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {totalRows > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalRows={totalRows}
        />
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Evaluation Template</DialogTitle>
            <DialogDescription>
              Start a new versioned draft template. You can configure steps,
              fields, PDFs, logos, rules, grading, and translations inside the
              builder.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Template Name *</Label>
              <Input
                placeholder="e.g., VIVA Evaluation Osteopathy IAO"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                placeholder="Short description of this evaluation form..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newName.trim() || createMutation.isPending}
              onClick={handleCreate}
            >
              {createMutation.isPending ? "Creating..." : "Create Draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
