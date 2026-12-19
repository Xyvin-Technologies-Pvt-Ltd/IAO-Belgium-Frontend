import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useCreatePayment } from "@/store/usePaymentStore";
import { useGetUsers } from "@/store/useDropdownStore";
import { useGetStudentPrograms } from "@/store/useStudentStore";
import SearchableSelect from "@/components/ui/forms/SearchableSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const GL_CHARGE_OPTIONS = [
  { value: "convenience_fee", labelKey: "accountingMappingManagement.table.administration", fallback: "Administration GL" },
  { value: "module", labelKey: "accountingMappingManagement.table.module", fallback: "Module GL" },
  { value: "research", labelKey: "accountingMappingManagement.table.thesis", fallback: "Thesis GL" },
  { value: "admission_fee", labelKey: "accountingMappingManagement.table.registration", fallback: "Registration GL" },
  { value: "fce_exam", labelKey: "accountingMappingManagement.table.fceFee", fallback: "FCE Fee GL" },
];

const CreateInvoice = ({ open, onClose }) => {
  const { t } = useTranslation();
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);

  const { register, handleSubmit, setValue, control, formState: { errors }, reset } = useForm({
    defaultValues: {
      user: "",
      application: "",
      gl_charge_type: "convenience_fee",
      amount: "",
      currency: "EUR",
      purpose: "custom-invoice",
    },
  });

  const { data: usersData, isLoading: usersLoading } = useGetUsers(
    {
      ...(userSearchTerm && { search: userSearchTerm }),
      role: "student",
    },
    { enabled: !!open }
  );

  const students = useMemo(
    () =>
      (usersData?.data || []).map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
      })),
    [usersData],
  );

  const selectedUserId = useWatch({ control, name: "user" });
  const selectedApplicationId = useWatch({ control, name: "application" });
  const selectedChargeType = useWatch({ control, name: "gl_charge_type" });
  const watchedAmount = useWatch({ control, name: "amount" });
  const watchedCurrency = useWatch({ control, name: "currency" });

  const { data: studentProgramsRes, isLoading: programsLoading } = useGetStudentPrograms(
    {
      email: selectedStudent?.email,
      userId: selectedUserId,
    },
    {
      enabled: Boolean(open && (selectedStudent?.email || selectedUserId)),
    },
  );

  const applications = useMemo(
    () => studentProgramsRes?.data?.applications || [],
    [studentProgramsRes],
  );

  const selectedApplication = useMemo(
    () => applications.find((app) => String(app._id) === String(selectedApplicationId)) || null,
    [applications, selectedApplicationId],
  );

  useEffect(() => {
    if (!selectedUserId) {
      setValue("application", "");
      return;
    }
    if (applications.length === 1) {
      setValue("application", String(applications[0]._id));
    } else if (
      selectedApplicationId &&
      !applications.some((app) => String(app._id) === String(selectedApplicationId))
    ) {
      setValue("application", "");
    }
  }, [selectedUserId, applications, selectedApplicationId, setValue]);

  const createPaymentMutation = useCreatePayment();

  const handleClose = () => {
    reset();
    setUserSearchTerm("");
    setSelectedStudent(null);
    onClose();
  };

  const handleStudentChange = (value) => {
    setValue("user", value);
    setValue("application", "");
    const found = students.find((s) => String(s._id) === String(value)) || null;
    setSelectedStudent(found);
  };

  const formatApplicationLabel = (app) => {
    const programName = app?.program?.name || t("common.notAvailable");
    const batchName = app?.batch?.name;
    const uid = app?.uid;
    return [programName, batchName ? `(${batchName})` : null, uid ? `[${uid}]` : null]
      .filter(Boolean)
      .join(" ");
  };

  const onSubmit = (data) => {
    createPaymentMutation.mutate(
      {
        user: data.user,
        ...(data.application ? { application: data.application } : {}),
        amount: Number(data.amount),
        currency: data.currency,
        purpose: data.purpose,
        title: data.title,
        ...(data.gl_charge_type ? { meta: { gl_charge_type: data.gl_charge_type } } : {}),
      },
      {
        onSuccess: () => {
          handleClose();
        },
      }
    );
  };

  if (!open) return null;

  const requiresApplicationChoice = applications.length > 1;
  const missingRequiredApplication =
    Boolean(selectedUserId) && !programsLoading && applications.length > 0 && !selectedApplicationId;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
      <div className="bg-white dark:bg-black border dark:border-white/20 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b dark:border-white/20 flex items-start justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {t("finance.reports.createInvoice.title")}
          </h2>
          <button onClick={handleClose} className="text-muted-foreground hover:text-gray-700 dark:hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <div className="overflow-y-auto flex-1 p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <SearchableSelect
                label={t("finance.reports.createInvoice.student")}
                placeholder={t("finance.reports.createInvoice.searchStudent")}
                searchPlaceholder={t("common.search")}
                items={students}
                value={selectedUserId}
                onChange={handleStudentChange}
                onSearch={setUserSearchTerm}
                isLoading={usersLoading}
                error={errors.user?.message}
                required
              />
            </div>

            {selectedUserId && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  {t("finance.reports.createInvoice.programme", "Programme")}
                  {requiresApplicationChoice && <span className="text-red-500 ml-1">*</span>}
                </Label>
                {programsLoading ? (
                  <div className="text-sm text-muted-foreground rounded-md border px-3 py-2">
                    {t("common.loading", "Loading...")}
                  </div>
                ) : applications.length === 0 ? (
                  <div className="text-sm text-amber-600 dark:text-amber-400 rounded-md border border-amber-300/60 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-2">
                    {t(
                      "finance.reports.createInvoice.noProgrammeFound",
                      "No active enrolment / programme found for this student.",
                    )}
                  </div>
                ) : applications.length === 1 ? (
                  <div className="text-sm rounded-md border bg-muted/40 px-3 py-2 flex items-start justify-between gap-2 min-w-0">
                    <span className="font-medium text-gray-900 dark:text-white break-words min-w-0">
                      {formatApplicationLabel(applications[0])}
                    </span>
                    {applications[0]?.program?.program_type && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        {applications[0].program.program_type}
                      </span>
                    )}
                  </div>
                ) : (
                  <Select
                    value={selectedApplicationId || ""}
                    onValueChange={(value) => setValue("application", value)}
                  >
                    <SelectTrigger className="mt-1 w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate">
                      <SelectValue
                        placeholder={t(
                          "finance.reports.createInvoice.selectProgramme",
                          "Select programme / enrolment",
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      sideOffset={4}
                      className="max-h-72 w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)]"
                    >
                      {applications.map((app) => (
                        <SelectItem
                          key={app._id}
                          value={String(app._id)}
                          className="whitespace-normal break-words"
                        >
                          {formatApplicationLabel(app)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            <div>
              <Label className="text-sm font-medium">
                {t("finance.reports.createInvoice.glAccount", "GL Account")} <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedChargeType}
                onValueChange={(value) => setValue("gl_charge_type", value)}
              >
                <SelectTrigger className="mt-1 w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate">
                  <SelectValue
                    placeholder={t("finance.reports.createInvoice.selectGlAccount", "Select GL account")}
                  />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  sideOffset={4}
                  className="max-h-72 w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)]"
                >
                  {GL_CHARGE_OPTIONS.map((opt) => {
                    const resolvedCode = selectedApplication?.gl_accounts?.[opt.value];
                    const suffix = selectedApplication
                      ? resolvedCode
                        ? ` (${resolvedCode})`
                        : ` (${t("finance.reports.createInvoice.glNotMapped", "Not mapped")})`
                      : "";
                    return (
                      <SelectItem key={opt.value} value={opt.value}>
                        {`${t(opt.labelKey, opt.fallback)}${suffix}`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">
                {t("finance.reports.createInvoice.invoiceTitle")}
              </Label>
              <Input
                type="text"
                placeholder={t("finance.reports.createInvoice.titlePlaceholder")}
                {...register("title")}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-sm font-medium">
                {t("common.amount")} <span className="text-red-500">*</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register("amount", { required: true })}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-sm font-medium">
                {t("common.currency")} <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watchedCurrency}
                onValueChange={(value) => setValue("currency", value)}
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleClose}
                disabled={createPaymentMutation.isPending}
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={
                  createPaymentMutation.isPending ||
                  !selectedUserId ||
                  !watchedAmount ||
                  programsLoading ||
                  missingRequiredApplication
                }
              >
                {createPaymentMutation.isPending 
                  ? t("common.processing") 
                  : t("finance.reports.createInvoice.submit")}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateInvoice;
