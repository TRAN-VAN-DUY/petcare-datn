import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/hoi-dap")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/hoi-dap"!</div>;
}
