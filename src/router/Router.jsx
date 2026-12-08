import {
  createRouter,
  createRootRoute,
  createRoute,
  ErrorComponent,
} from "@tanstack/react-router";
import RootLayout from "../layouts/RootLayout";
import AdminTeacherLayout from "../layouts/AdminTeacherLayout";
import NotFound from "../pages/NotFound";
import ErrorBoundary from "@/components/ErrorBoundary";
import { publicRoutes } from "./routes/publicRoutes.jsx";
import { teacherRoutes } from "./routes/teacherRoutes.jsx";
import { adminRoutes } from "./routes/adminRoutes.jsx";

// Root route
const rootRoute = createRootRoute({
  component: RootLayout,
  errorComponent: ErrorComponent,
});

// Protected layout route
const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  component: AdminTeacherLayout,
});

// Helper function to create routes
const createProtectedRoute = (path, component) =>
  createRoute({
    getParentRoute: () => protectedRoute,
    path,
    component,
  });

const createPublicRoute = (path, component) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    component,
  });

// Create route objects
const publicRouteObjects = publicRoutes.map(({ path, component }) => 
  createPublicRoute(path, component)
);

const protectedRouteObjects = [
  ...teacherRoutes.map(({ path, component }) => createProtectedRoute(path, component)),
  ...adminRoutes.map(({ path, component }) => createProtectedRoute(path, component)),
];

// Create the route tree
const routeTree = rootRoute.addChildren([
  ...publicRouteObjects,
  protectedRoute.addChildren(protectedRouteObjects),
]);

// Create and export the router
export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultNotFoundComponent: NotFound,
  defaultErrorComponent: ({ error }) => (
    <ErrorBoundary>
      <ErrorComponent error={error} />
    </ErrorBoundary>
  ),
  context: {
    errorBoundary: ErrorBoundary,
  },
});