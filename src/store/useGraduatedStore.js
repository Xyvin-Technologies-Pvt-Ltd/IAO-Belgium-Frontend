import { useQuery } from "@tanstack/react-query";
import {
  getAdminGraduatedResults,
  exportAdminGraduatedResults,
} from "@/api/graduatedApi";

export const useGetAdminGraduatedResults = (params, options = {}) => {
  return useQuery({
    queryKey: ["admin-graduated-results", params],
    queryFn: () => getAdminGraduatedResults(params),
    staleTime: 30000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export { exportAdminGraduatedResults };
