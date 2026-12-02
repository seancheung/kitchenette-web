import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider } from "./app/context";
import { NotFound, Shell } from "./app/Shell";
import Library from "./pages/Library";
import RecipeDetail from "./pages/RecipeDetail";
import RecipeEditor from "./pages/RecipeEditor";
import "./styles.css";

const root = createRootRoute({ component: Shell, notFoundComponent: NotFound });
const library = createRoute({ getParentRoute: () => root, path: "/", component: Library });
const create = createRoute({
  getParentRoute: () => root,
  path: "/recipes/new",
  component: () => <RecipeEditor key="new" />,
});
const detail = createRoute({
  getParentRoute: () => root,
  path: "/recipes/$id",
  component: () => {
    const { id } = detail.useParams();
    return <RecipeDetail key={id} id={id} />;
  },
});
const edit = createRoute({
  getParentRoute: () => root,
  path: "/recipes/$id/edit",
  component: () => {
    const { id } = edit.useParams();
    return <RecipeEditor key={id} id={id} />;
  },
});
const router = createRouter({
  routeTree: root.addChildren([library, create, detail, edit]),
  scrollRestoration: true,
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const container = document.getElementById("root");
if (!container) throw new Error("Missing root element");
createRoot(container).render(
  <StrictMode>
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  </StrictMode>,
);
