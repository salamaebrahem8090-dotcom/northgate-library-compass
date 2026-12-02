import { useState } from "react";

import { Card, EmptyState, ResultNotice, StatusBadge } from "@/components/library-ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Book } from "@/data/mock-data";
import { addBook, removeBook, updateBook } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

const EMPTY = { title: "", author: "", isbn: "", category: "", language: "English", year: "" };
const FIELDS = [
  { key: "title", label: "Title" },
  { key: "author", label: "Author" },
  { key: "isbn", label: "ISBN" },
  { key: "category", label: "Category" },
  { key: "language", label: "Language" },
  { key: "year", label: "Year" },
] as const;

export function ManageBooks() {
  const { data } = useLibrary();
  const list = useAction();
  const form = useAction();
  const [filter, setFilter] = useState("");
  // "new" = adding, otherwise the id of the book being edited.
  const [editing, setEditing] = useState("new");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [removing, setRemoving] = useState<Book | null>(null);

  const q = filter.trim().toLowerCase();
  const books = data.books
    .filter((b) => !q || [b.title, b.author, b.isbn].some((f) => f.toLowerCase().includes(q)))
    .sort((a, b) => a.title.localeCompare(b.title));

  const open = (book?: Book) => {
    form.clear();
    setValues(book ? { ...book, year: String(book.year) } : EMPTY);
    setEditing(book ? book.id : "new");
    setDialogOpen(true);
  };

  const save = () => {
    const input = { ...values, year: Number(values.year) };
    const result = form.act((d) => (editing === "new" ? addBook(d, input) : updateBook(d, editing, input)));
    if (result.ok) {
      list.act(() => result);
      form.clear();
      setDialogOpen(false);
    }
  };

  return (
    <section aria-labelledby="books-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="books-heading" className="text-2xl font-semibold">
            Manage Books
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Each book is one copy. A new book starts as Available.</p>
        </div>
        <Button onClick={() => open()}>Add a book</Button>
      </div>

      <Input
        type="search"
        aria-label="Find a book"
        placeholder="Find by title, author or ISBN"
        className="max-w-sm bg-card"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />

      <ResultNotice result={list.result} />

      {books.length === 0 ? (
        <EmptyState>No books match.</EmptyState>
      ) : (
        <Card className="overflow-x-auto p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>ISBN</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {books.map((book) => (
                <TableRow key={book.id}>
                  <TableCell className="min-w-48 font-medium">{book.title}</TableCell>
                  <TableCell className="min-w-36">{book.author}</TableCell>
                  <TableCell>{book.isbn}</TableCell>
                  <TableCell className="whitespace-nowrap">{book.category}</TableCell>
                  <TableCell>{book.language}</TableCell>
                  <TableCell>{book.year}</TableCell>
                  <TableCell>
                    <StatusBadge status={book.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" aria-label={`Edit ${book.title}`} onClick={() => open(book)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        aria-label={`Remove ${book.title}`}
                        onClick={() => setRemoving(book)}
                      >
                        Remove
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">{editing === "new" ? "Add a book" : "Edit book"}</DialogTitle>
            <DialogDescription>Fill in all the fields.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map((field) => (
                <div key={field.key} className={field.key === "title" || field.key === "author" ? "sm:col-span-2" : ""}>
                  <Label htmlFor={`book-${field.key}`}>{field.label}</Label>
                  <Input
                    id={`book-${field.key}`}
                    className="mt-1.5"
                    inputMode={field.key === "year" ? "numeric" : "text"}
                    maxLength={field.key === "year" ? 4 : 150}
                    required
                    value={values[field.key]}
                    onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value }))}
                  />
                </div>
              ))}
            </div>
            <ResultNotice result={form.result} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing === "new" ? "Add book" : "Save changes"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(isOpen) => !isOpen && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-xl">Remove this book?</AlertDialogTitle>
            <AlertDialogDescription>
              “{removing?.title}” will be removed from the catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const id = removing?.id ?? "";
                list.act((d) => removeBook(d, id));
              }}
            >
              Remove book
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
