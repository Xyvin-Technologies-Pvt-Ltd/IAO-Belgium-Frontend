import { useState } from "react";
import { useTranslation } from "react-i18next";
import moment from "moment";
import {
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosintercepter";
import { openSecureFile } from "@/utils/secureFile";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useCreateOfficialDocument,
  useOfficialDocuments,
  useToggleOfficialDocumentStatus,
  useUpdateOfficialDocument,
} from "@/store/useOfficialDocumentStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pagination } from "@/components/ui/table/Pagination";
import TableSkeleton from "@/components/ui/table/TableSkeleton";
import ErrorMessage from "@/components/common/ErrorMessage";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";

const OfficialDocuments = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileLabel, setFileLabel] = useState("");
  const [uploading, setUploading] = useState(false);

  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, error, refetch, isFetching } = useOfficialDocuments({
    page,
    limit: rowsPerPage,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== "all" ? { is_active: statusFilter } : {}),
  });

  const createMutation = useCreateOfficialDocument();
  const updateMutation = useUpdateOfficialDocument();
  const toggleMutation = useToggleOfficialDocumentStatus();

  const docs = data?.data || [];
  const totalRows = data?.total_count || 0;

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setFileUrl("");
    setSelectedFile(null);
    setFileLabel("");
    setDialogOpen(true);
  };

  const getSafeDocName = (doc) => {
    const ext = doc?.file_url?.split("?")[0]?.split(".").pop();
    return doc?.name
      ? ext && !doc.name.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
        ? `${doc.name}.${ext}`
        : doc.name
      : doc?.file_url?.split("/").pop();
  };

  const getUrlFileName = (url) => {
    if (!url) return "";
    try {
      return decodeURIComponent(url.split("?")[0].split("/").pop() || "");
    } catch {
      return url.split("?")[0].split("/").pop() || "";
    }
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setName(doc.name || "");
    setDescription(doc.description || "");
    setFileUrl(doc.file_url || "");
    setSelectedFile(null);
    setFileLabel(getUrlFileName(doc.file_url));
    setDialogOpen(true);
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setFileLabel(file.name);
    if (!name.trim()) setName(file.name.replace(/\.[^/.]+$/, ""));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Document name is required");
      return;
    }
    if (!selectedFile && !fileUrl) {
      toast.error("Please select a file");
      return;
    }
    let uploaded = false;
    try {
      let finalFileUrl = fileUrl;
      if (selectedFile) {
        setUploading(true);
        const formData = new FormData();
        formData.append("file", selectedFile);
        const res = await axiosInstance.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        finalFileUrl = res.data?.data?.file_url;
        if (!finalFileUrl) throw new Error("Upload failed");
        uploaded = true;
      }

      if (editing) {
        await updateMutation.mutateAsync({
          id: editing._id,
          data: {
            name: name.trim(),
            description: description.trim(),
            file_url: finalFileUrl,
          },
        });
      } else {
        await createMutation.mutateAsync({
          name: name.trim(),
          description: description.trim(),
          file_url: finalFileUrl,
          is_active: true,
        });
      }
      setSelectedFile(null);
      setDialogOpen(false);
    } catch (err) {
      if (selectedFile && !uploaded) {
        toast.error(err?.response?.data?.message || err?.message || "Upload failed");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleView = async (doc) => {
    try {
      await openSecureFile(doc.file_url, getSafeDocName(doc));
    } catch (err) {
      toast.error(err?.message || "Failed to open document");
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-dashboard-text dark:text-white">
          {t("officialDocs.title", "Official Reference Documents (Memos)")}
        </h2>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus size={16} />
          {t("officialDocs.add", "Add Document")}
        </Button>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Input
            placeholder={t("common.search", "Search by UID, name or description...")}
            className="max-w-xs"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">{t("common.uid", "UID")}</TableHead>
              <TableHead>{t("common.name", "Name")}</TableHead>
              <TableHead>{t("common.description", "Description")}</TableHead>
              <TableHead>{t("creditNote.createdBy", "Created By")}</TableHead>
              <TableHead>{t("common.date", "Date")}</TableHead>
              <TableHead className="text-right">{t("common.status.label", "Status")}</TableHead>
              <TableHead className="text-right w-[90px]">{t("common.actions", "Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody
            className={isFetching ? "opacity-50 pointer-events-none" : ""}
          >
            {isLoading ? (
              <TableSkeleton rows={rowsPerPage} columns={7} />
            ) : error ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center p-8">
                  <ErrorMessage
                    message={error?.message || "Failed to load documents"}
                    onRetry={refetch}
                    variant="inline"
                  />
                </TableCell>
              </TableRow>
            ) : docs.length > 0 ? (
              docs.map((doc) => {
                const creator = doc.created_by
                  ? `${doc.created_by.last_name || ""} ${doc.created_by.first_name || ""}`.trim() ||
                  doc.created_by.email
                  : "-";
                return (
                  <TableRow key={doc._id}>
                    <TableCell className="font-mono text-sm whitespace-nowrap text-muted-foreground">
                      {doc.uid || "-"}
                    </TableCell>
                    <TableCell className="max-w-[240px]">
                      <div className="flex items-center gap-2 font-medium min-w-0">
                        <FileText size={15} className="text-sidebar-foreground/60 shrink-0" />
                        <span className="truncate" title={doc.name}>
                          {doc.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell
                      className="max-w-[240px] truncate text-sm text-muted-foreground"
                      title={doc.description || ""}
                    >
                      {doc.description || "-"}
                    </TableCell>
                    <TableCell className="capitalize whitespace-nowrap">{creator}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {moment(doc.createdAt).format("DD-MM-YYYY")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end">
                        <Switch
                          checked={Boolean(doc.is_active)}
                          disabled={toggleMutation.isPending}
                          onCheckedChange={(checked) =>
                            toggleMutation.mutate({
                              id: doc._id,
                              is_active: checked,
                            })
                          }
                          title={doc.is_active ? "Active" : "Inactive"}
                          aria-label={`Toggle ${doc.name} status`}
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleView(doc)}
                          title="View document"
                          className="p-1.5 rounded-md text-sidebar-foreground/60 hover:text-green-500 hover:bg-green-500/10 transition-colors cursor-pointer"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(doc)}
                          title="Edit document"
                          className="p-1.5 rounded-md text-sidebar-foreground/60 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  No official documents found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalRows={totalRows}
        />
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
          <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editing ? "Edit Official Document" : "Add Official Document"}
              </h2>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="text-muted-foreground hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <Label className="text-sm font-medium">
                    Document Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter document name"
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium">
                    Description (Optional)
                  </Label>
                  <Textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter description"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium">
                    File <span className="text-red-500">*</span>
                  </Label>
                  <label className="mt-1 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-input rounded-lg p-6 cursor-pointer hover:border-[#ff8904]/60 text-center transition-colors">
                    {uploading ? (
                      <Loader2 size={28} className="animate-spin text-[#ff8904]" />
                    ) : selectedFile || fileUrl ? (
                      <>
                        <FileText className="h-8 w-8 text-[#ff8904]" />
                        <p className="text-sm text-gray-600 dark:text-white/70 truncate max-w-full">
                          {fileLabel || getUrlFileName(fileUrl)}
                        </p>
                        {fileUrl && !selectedFile && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleView({ name, file_url: fileUrl });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#ff8904] hover:underline cursor-pointer"
                          >
                            View current document
                            <ExternalLink size={12} />
                          </button>
                        )}
                        <p className="text-xs text-gray-400">Click to replace</p>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={28} className="text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          Click to upload PDF, DOC, XLS, or Image
                        </p>
                      </>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                      onChange={(e) => handleFileSelect(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      uploading ||
                      createMutation.isPending ||
                      updateMutation.isPending
                    }
                  >
                    {(uploading ||
                      createMutation.isPending ||
                      updateMutation.isPending) && (
                        <Loader2 size={14} className="animate-spin mr-2" />
                      )}
                    {editing ? "Save Changes" : "Save Document"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficialDocuments;
