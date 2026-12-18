import {
  getStudentAttendance,
  getStudentPayments,
  getStudentInvoices,
  getStudentReceipts,
  getStudentById,
  getStudentProfileLogs,
  getStudents,
  getSpecialExceptions,
  updateStudentSpecialExceptions,
  createSpecialException,
  updateSpecialException,
  deleteSpecialException,
  getLocationChanges,
  getModulesForLocationSwitch,
  getAdminStudentComponentSlots,
  getAdminChangeLocationQuote,
  adminSwapStudentLocation,
  getStudentPrograms,
  updateStudent,
} from "@/api/studentApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useGetStudents = (filter, options = {}) => {
  return useQuery({
    queryKey: ["student-list", filter],
    queryFn: () => getStudents(filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};
export const useGetStudentById = (id, filter, options = {}) => {
  return useQuery({
    queryKey: ["student", id, filter],
    queryFn: () => getStudentById(id, filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetStudentProfileLogs = (id, options = {}) => {
  return useQuery({
    queryKey: ["student-profile-logs", id],
    queryFn: () => getStudentProfileLogs(id),
    enabled: Boolean(id),
    staleTime: 10000,
    ...options,
  });
};


export const useGetStudentAttendance = (id, filter, options = {}) => {
  return useQuery({
    queryKey: [
      "student-attendance",
      id,
      filter?.application_id,
      filter?.year,
      filter,
    ],
    queryFn: () => getStudentAttendance(id, filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetStudentPayments = (id, filter = {}, options = {}) => {
  return useQuery({
    queryKey: [
      "student-payments",
      id,
      filter?.application_id,
      filter?.page,
      filter?.limit,
    ],
    queryFn: () => getStudentPayments(id, filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetStudentInvoices = (id, filter = {}, options = {}) => {
  return useQuery({
    queryKey: [
      "student-invoices",
      id,
      filter?.application_id,
      filter?.page,
      filter?.limit,
    ],
    queryFn: () => getStudentInvoices(id, filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetStudentReceipts = (id, filter = {}, options = {}) => {
  return useQuery({
    queryKey: [
      "student-receipts",
      id,
      filter?.application_id,
      filter?.page,
      filter?.limit,
    ],
    queryFn: () => getStudentReceipts(id, filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetSpecialExceptions = (options = {}) => {
  return useQuery({
    queryKey: ["special-exceptions"],
    queryFn: getSpecialExceptions,
    staleTime: 30000,
    ...options,
  });
};

export const useUpdateStudentSpecialExceptions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, specialExceptions }) => updateStudentSpecialExceptions(id, specialExceptions),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["student", variables.id] });
    },
  });
};

export const useUpdateStudent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateStudent(id, data),
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["student-list"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["student-profile-logs", variables.id] });
    },

  });
};

export const useCreateSpecialException = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createSpecialException(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["special-exceptions"] });
    },
  });
};

export const useUpdateSpecialException = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateSpecialException(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["special-exceptions"] });
    },
  });
};

export const useDeleteSpecialException = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteSpecialException(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["special-exceptions"] });
    },
  });
};

export const useGetLocationChanges = (filter, options = {}) => {
  return useQuery({
    queryKey: ["student-location-changes", filter],
    queryFn: () => getLocationChanges(filter),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useGetModulesForLocationSwitch = (studentId, options = {}) => {
  const { applicationId = null, ...queryOptions } = options;
  return useQuery({
    queryKey: ["modules-for-location-switch", studentId, applicationId],
    queryFn: () => getModulesForLocationSwitch(studentId, applicationId),
    enabled: !!studentId,
    ...queryOptions,
  });
};

export const useGetAdminStudentComponentSlots = (
  studentId,
  systemId,
  options = {},
) => {
  const { applicationId = null, ...queryOptions } = options;
  return useQuery({
    queryKey: [
      "admin-student-component-slots",
      studentId,
      systemId,
      applicationId,
    ],
    queryFn: () =>
      getAdminStudentComponentSlots(studentId, systemId, applicationId),
    enabled: !!studentId && !!systemId,
    ...queryOptions,
  });
};

export const useGetAdminChangeLocationQuote = (
  studentId,
  currentPlanningId,
  newPlanningId,
  options = {},
) => {
  const { applicationId = null, ...queryOptions } = options;
  return useQuery({
    queryKey: [
      "admin-change-location-quote",
      studentId,
      currentPlanningId,
      newPlanningId,
      applicationId,
    ],
    queryFn: () =>
      getAdminChangeLocationQuote(
        studentId,
        currentPlanningId,
        newPlanningId,
        applicationId,
      ),
    enabled:
      !!studentId &&
      !!currentPlanningId &&
      !!newPlanningId &&
      !!applicationId,
    ...queryOptions,
  });
};

export const useAdminSwapStudentLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      studentId,
      currentPlanningId,
      newPlanningId,
      applicationId,
    }) =>
      adminSwapStudentLocation(
        studentId,
        currentPlanningId,
        newPlanningId,
        applicationId,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-location-changes"] });
    },
  });
};

export const useGetStudentPrograms = ({ email, userId } = {}, options = {}) => {
  return useQuery({
    queryKey: ["student-programs", email || null, userId || null],
    queryFn: () => getStudentPrograms({ email, userId }),
    enabled: Boolean(email || userId),
    staleTime: 30000,
    ...options,
  });
};
