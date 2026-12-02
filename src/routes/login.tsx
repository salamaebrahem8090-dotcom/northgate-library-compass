import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Card, Notice, Page, RoleGate } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { useLibrary } from "@/lib/library-store";

const DESCRIPTION = "Log in to Northgate University Library with your university ID.";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Login — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { login, currentUser } = useLibrary();
  const navigate = useNavigate();
  const [universityId, setUniversityId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // After a successful login we are on our way to another page.
  if (currentUser && !error && universityId) return null;

  return (
    <RoleGate allow="visitor">
      <Page narrow>
        <Card>
          <h1 className="text-3xl font-semibold text-primary">Login</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Members and librarians log in here with their university ID.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const result = login(universityId, password);
              if (!result.ok) {
                setError(result.reason);
                return;
              }
              setError("");
              void navigate({ to: result.user.role === "librarian" ? "/dashboard" : "/my-borrows" });
            }}
          >
            <div>
              <Label htmlFor="login-id">University ID</Label>
              <Input
                id="login-id"
                className="mt-1.5"
                autoComplete="username"
                maxLength={30}
                required
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                className="mt-1.5"
                autoComplete="current-password"
                maxLength={100}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" className="w-full">
              Login
            </Button>
          </form>

          <p className="mt-5 text-sm text-muted-foreground">
            New here?{" "}
            <Link to="/register" className="font-medium text-primary underline underline-offset-4">
              Register as a member
            </Link>
          </p>
        </Card>

        <div className="mt-6 rounded-md border border-dashed p-4 text-sm">
          <p className="font-medium">Demo accounts</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.universityId}>
                {account.label}: ID <span className="font-medium text-foreground">{account.universityId}</span>,
                password <span className="font-medium text-foreground">{account.password}</span>
              </li>
            ))}
          </ul>
        </div>
      </Page>
    </RoleGate>
  );
}
