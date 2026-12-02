import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Card, Notice, Page, RoleGate } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLibrary } from "@/lib/library-store";

const DESCRIPTION = "Register as a member of Northgate University Library with your university ID.";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Register — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Register — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const { register, currentUser } = useLibrary();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [universityId, setUniversityId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (currentUser && !error && universityId) return null;

  return (
    <RoleGate allow="visitor">
      <Page narrow>
        <Card>
          <h1 className="text-3xl font-semibold text-primary">Register</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Create your member account. Your university ID must be in the library's list of students.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const result = register({ name, universityId, password });
              if (!result.ok) {
                setError(result.reason);
                return;
              }
              setError("");
              void navigate({ to: "/my-borrows" });
            }}
          >
            <div>
              <Label htmlFor="register-name">Full name</Label>
              <Input
                id="register-name"
                className="mt-1.5"
                autoComplete="name"
                maxLength={80}
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="register-id">University ID</Label>
              <Input
                id="register-id"
                className="mt-1.5"
                autoComplete="username"
                maxLength={30}
                required
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                className="mt-1.5"
                autoComplete="new-password"
                maxLength={100}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">At least 6 characters.</p>
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" className="w-full">
              Register
            </Button>
          </form>

          <p className="mt-5 text-sm text-muted-foreground">
            Already a member?{" "}
            <Link to="/login" className="font-medium text-primary underline underline-offset-4">
              Login
            </Link>
          </p>
        </Card>
      </Page>
    </RoleGate>
  );
}
