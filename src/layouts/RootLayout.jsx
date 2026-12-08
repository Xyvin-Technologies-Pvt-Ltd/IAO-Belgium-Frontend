import { Suspense } from "react";
import { Outlet } from "@tanstack/react-router";
import LoadingSpinner from "@/components/common/LoadingSpinner";

const RootLayout = () => {
  return (
    <div className="min-h-screen bg-background">
      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-screen">
            <LoadingSpinner size="lg" text="" />
          </div>
        }
      >
        <Outlet />
      </Suspense>
    </div>
  );
};

export default RootLayout;