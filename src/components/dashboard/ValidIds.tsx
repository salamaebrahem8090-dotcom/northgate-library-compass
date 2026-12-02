import { useState } from "react";

import { Card, fieldClass, ResultNotice, StatusBadge } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addValidIds, removeValidId } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

export function ValidIds() {
  const { data } = useLibrary();
  const { result, act } = useAction();
  const [universityId, setUniversityId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [list, setList] = useState("");

  return (
    <section aria-labelledby="ids-heading" className="space-y-4">
      <div>
        <h2 id="ids-heading" className="text-2xl font-semibold">
          Valid IDs
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Only students with a university ID in this list can register.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-lg font-semibold">Add one ID</h3>
          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const added = act((d) => addValidIds(d, [{ universityId, studentName }]));
              if (added.ok) {
                setUniversityId("");
                setStudentName("");
              }
            }}
          >
            <div>
              <Label htmlFor="valid-id">University ID</Label>
              <Input
                id="valid-id"
                className="mt-1.5"
                maxLength={30}
                required
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="valid-name">Student name</Label>
              <Input
                id="valid-name"
                className="mt-1.5"
                maxLength={80}
                value={studentName}
                onChange={(event) => setStudentName(event.target.value)}
              />
            </div>
            <Button type="submit">Add ID</Button>
          </form>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold">Add a list</h3>
          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const entries = list
                .split("\n")
                .slice(0, 500)
                .map((line) => {
                  const [id = "", ...name] = line.split(",");
                  return { universityId: id.slice(0, 30), studentName: name.join(",").slice(0, 80) };
                });
              const added = act((d) => addValidIds(d, entries));
              if (added.ok) setList("");
            }}
          >
            <div>
              <Label htmlFor="valid-list">One student per line: ID, name</Label>
              <textarea
                id="valid-list"
                className={`${fieldClass} mt-1.5 min-h-[7.25rem]`}
                placeholder={"20240011, Salma Nabil\n20240012, Tarek Fouad"}
                required
                value={list}
                onChange={(event) => setList(event.target.value)}
              />
            </div>
            <Button type="submit">Add list</Button>
          </form>
        </Card>
      </div>

      <ResultNotice result={result} />

      <Card className="overflow-x-auto p-0 sm:p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>University ID</TableHead>
              <TableHead>Student name</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.validIds.map((entry) => (
              <TableRow key={entry.universityId}>
                <TableCell className="font-medium">{entry.universityId}</TableCell>
                <TableCell className="min-w-36">{entry.studentName || "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={entry.registered ? "Registered" : "Not registered"} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    aria-label={`Remove ${entry.universityId}`}
                    onClick={() => act((d) => removeValidId(d, entry.universityId))}
                  >
                    Remove
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
