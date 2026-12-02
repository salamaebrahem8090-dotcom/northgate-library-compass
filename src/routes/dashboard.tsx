import { createFileRoute } from "@tanstack/react-router";

import { IssueReturn } from "@/components/dashboard/IssueReturn";
import { ManageBooks } from "@/components/dashboard/ManageBooks";
import { MemberFines } from "@/components/dashboard/MemberFines";
import { Policies } from "@/components/dashboard/Policies";
import { ValidIds } from "@/components/dashboard/ValidIds";
import { Page, PageTitle, RoleGate } from "@/components/library-ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = [
  { id: "books", label: "Manage Books" },
  { id: "issue-return", label: "Issue and Return" },
  { id: "fines", label: "Member Fines" },
  { id: "policies", label: "Policies" },
  { id: "valid-ids", label: "Valid IDs" },
];
const DESCRIPTION = "Librarian dashboard of Northgate University Library.";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    const tab = search["tab"];
    return typeof tab === "string" && TABS.some((t) => t.id === tab) ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Librarian Dashboard — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Librarian Dashboard — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGate allow="librarian">
      <Dashboard />
    </RoleGate>
  ),
});

function Dashboard() {
  const { tab = "books" } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <Page>
      <PageTitle title="Librarian Dashboard" intro="Manage books, loans, fines, policies and valid university IDs." />
      <Tabs value={tab} onValueChange={(value) => void navigate({ to: ".", search: { tab: value } })}>
        <div className="overflow-x-auto pb-1">
          <TabsList className="h-auto justify-start">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="py-1.5">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="books" className="mt-6">
          <ManageBooks />
        </TabsContent>
        <TabsContent value="issue-return" className="mt-6">
          <IssueReturn />
        </TabsContent>
        <TabsContent value="fines" className="mt-6">
          <MemberFines />
        </TabsContent>
        <TabsContent value="policies" className="mt-6">
          <Policies />
        </TabsContent>
        <TabsContent value="valid-ids" className="mt-6">
          <ValidIds />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
