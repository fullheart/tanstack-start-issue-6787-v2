import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: IndexPage
});

function IndexPage() {
  return (
    <p>
      <Link to="/page">Page with static server function</Link>
    </p>
  );
}
