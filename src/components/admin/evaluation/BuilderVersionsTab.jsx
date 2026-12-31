import { useNavigate } from "@tanstack/react-router";
import { Eye, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import { formatTZ } from "@/utils/dateUtils";
import { useEvaluationTemplateVersions } from "@/store/useEvaluationStore";

const STATUS_BADGES = {
  draft: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  published:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  archived: "bg-muted text-muted-foreground",
};

export default function BuilderVersionsTab({
  templateId,
  canModify,
  onCreateNewVersion,
}) {
  const navigate = useNavigate();
  const { data, isLoading } = useEvaluationTemplateVersions(templateId);
  const versions = data?.data || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Version History</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Published versions are locked and immutable so historical exams and
            evaluations never change unexpectedly.
          </p>
        </div>
        {canModify && (
          <Button size="sm" variant="outline" onClick={onCreateNewVersion}>
            <GitBranch className="h-3.5 w-3.5 mr-1.5" />
            Create New Draft Version
          </Button>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Version</TableHead>
            <TableHead>UID</TableHead>
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-center">Linked Exams</TableHead>
            <TableHead>Published</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-6 text-center text-xs">
                Loading versions...
              </TableCell>
            </TableRow>
          ) : (
            versions.map((v) => (
              <TableRow key={v._id}>
                <TableCell className="font-medium">
                  v{v.version}{" "}
                  {v.is_latest_published && (
                    <Badge variant="outline" className="ml-1.5 text-[10px]">
                      Latest
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {v.uid}
                </TableCell>
                <TableCell className="text-center">
                  <Badge
                    className={`capitalize border-0 ${
                      STATUS_BADGES[v.status] || ""
                    }`}
                  >
                    {v.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-center text-xs">
                  {v.linked_exams_count || 0}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {v.published_at
                    ? formatTZ(v.published_at, "DD-MM-YYYY HH:mm")
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={v._id === templateId}
                    onClick={() =>
                      navigate({
                        to: "/admin/examination/evaluation-templates/$id",
                        params: { id: v._id },
                      })
                    }
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" />
                    {v._id === templateId ? "Current" : "Open"}
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

