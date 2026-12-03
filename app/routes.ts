import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  // PROTOTYPE — throwaway role portals, see app/routes/prototype.roles/route.tsx
  route("prototype/roles", "routes/prototype.roles/route.tsx"),
] satisfies RouteConfig;
