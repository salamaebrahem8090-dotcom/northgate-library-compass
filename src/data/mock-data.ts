// All mock data of the library lives in this one file.
// When the real API is ready, replace createMockData() with API calls.
import { addDays } from "@/lib/dates";

export type Role = "member" | "librarian";
export type BookStatus = "Available" | "Borrowed" | "Ready";
export type ReservationStatus = "Waiting" | "Ready" | "Completed";
export type FineStatus = "Unpaid" | "Paid";

export interface MembershipType {
  id: string;
  name: string;
  borrowingLimit: number;
  loanPeriodDays: number;
  fineRatePerDay: number;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  universityId: string;
  password: string;
  role: Role;
  membershipTypeId: string | null;
  createdDate: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  language: string;
  year: number;
  status: BookStatus;
}

export interface Loan {
  id: string;
  bookId: string;
  memberId: string;
  issueDate: string;
  dueDate: string;
  returnDate: string | null;
}

export interface Reservation {
  id: string;
  bookId: string;
  memberId: string;
  /** Exact date and time, used to serve the waiting list in order. */
  createdAt: string;
  status: ReservationStatus;
}

export interface Fine {
  id: string;
  loanId: string;
  memberId: string;
  overdueDays: number;
  amount: number;
  status: FineStatus;
  paymentDate: string | null;
}

export interface Notification {
  id: string;
  memberId: string;
  reservationId: string;
  message: string;
  read: boolean;
  createdDate: string;
}

export interface ValidUniversityId {
  universityId: string;
  studentName: string;
  registered: boolean;
}

export interface LibraryData {
  membershipTypes: MembershipType[];
  users: User[];
  books: Book[];
  loans: Loan[];
  reservations: Reservation[];
  fines: Fine[];
  notifications: Notification[];
  validIds: ValidUniversityId[];
}

/** Demo accounts shown on the login page. */
export const DEMO_ACCOUNTS = [
  { label: "Member", universityId: "20230001", password: "member123" },
  { label: "Librarian", universityId: "LIB001", password: "admin123" },
];

const book = (
  n: number,
  title: string,
  author: string,
  isbn: string,
  category: string,
  language: string,
  year: number,
  status: BookStatus = "Available",
): Book => ({ id: `b${n}`, title, author, isbn, category, language, year, status });

/** Builds the mock data. Dates are set around `today` so the data never looks old. */
export function createMockData(today: string): LibraryData {
  const day = (offset: number) => addDays(today, offset);
  const at = (offset: number, time: string) => `${day(offset)}T${time}:00.000Z`;

  return {
    membershipTypes: [
      {
        id: "t1",
        name: "Undergraduate",
        borrowingLimit: 3,
        loanPeriodDays: 14,
        fineRatePerDay: 2,
        isDefault: true,
      },
      {
        id: "t2",
        name: "Postgraduate",
        borrowingLimit: 5,
        loanPeriodDays: 28,
        fineRatePerDay: 1,
        isDefault: false,
      },
    ],

    users: [
      {
        id: "u1",
        name: "Omar Hassan",
        universityId: "20230001",
        password: "member123",
        role: "member",
        membershipTypeId: "t1",
        createdDate: day(-420),
      },
      {
        id: "u2",
        name: "Sara Mahmoud",
        universityId: "20230002",
        password: "member123",
        role: "member",
        membershipTypeId: "t1",
        createdDate: day(-410),
      },
      {
        id: "u3",
        name: "Youssef Adel",
        universityId: "20220015",
        password: "member123",
        role: "member",
        membershipTypeId: "t2",
        createdDate: day(-760),
      },
      {
        id: "u4",
        name: "Mona Khalil",
        universityId: "20210007",
        password: "member123",
        role: "member",
        membershipTypeId: "t1",
        createdDate: day(-1100),
      },
      {
        id: "u5",
        name: "Layla Farouk",
        universityId: "LIB001",
        password: "admin123",
        role: "librarian",
        membershipTypeId: null,
        createdDate: day(-1500),
      },
    ],

    books: [
      book(1, "Introduction to Algorithms", "Thomas H. Cormen", "9780262033848", "Computer Science", "English", 2009, "Borrowed"),
      book(2, "Clean Code", "Robert C. Martin", "9780132350884", "Computer Science", "English", 2008, "Borrowed"),
      book(3, "A Brief History of Time", "Stephen Hawking", "9780553380163", "Science", "English", 1988, "Borrowed"),
      book(4, "Pride and Prejudice", "Jane Austen", "9780141439518", "Literature", "English", 1813),
      book(5, "Sapiens: A Brief History of Humankind", "Yuval Noah Harari", "9780062316097", "History", "English", 2011, "Borrowed"),
      book(6, "The Pragmatic Programmer", "Andrew Hunt and David Thomas", "9780135957059", "Computer Science", "English", 2019, "Ready"),
      book(7, "Thinking, Fast and Slow", "Daniel Kahneman", "9780374533557", "Psychology", "English", 2011, "Borrowed"),
      book(8, "The Great Gatsby", "F. Scott Fitzgerald", "9780743273565", "Literature", "English", 1925, "Borrowed"),
      book(9, "Cosmos", "Carl Sagan", "9780345539434", "Science", "English", 1980),
      book(10, "On the Origin of Species", "Charles Darwin", "9780451529060", "Science", "English", 1859),
      book(11, "Calculus", "Michael Spivak", "9780914098911", "Mathematics", "English", 2008),
      book(12, "Linear Algebra Done Right", "Sheldon Axler", "9783319110790", "Mathematics", "English", 2015),
      book(13, "The Republic", "Plato", "9780140455113", "Philosophy", "English", 2007),
      book(14, "Meditations", "Marcus Aurelius", "9780812968255", "Philosophy", "English", 2003),
      book(15, "The Wealth of Nations", "Adam Smith", "9780553585971", "Business", "English", 1776),
      book(16, "Good to Great", "Jim Collins", "9780066620992", "Business", "English", 2001),
      book(17, "Palace Walk (Bayn al-Qasrayn)", "Naguib Mahfouz", "9789770915349", "Literature", "Arabic", 1956),
      book(18, "The Days (Al-Ayyam)", "Taha Hussein", "9789774160493", "Literature", "Arabic", 1929),
      book(19, "The Muqaddimah", "Ibn Khaldun", "9789953520162", "History", "Arabic", 1377),
      book(20, "Le Petit Prince", "Antoine de Saint-Exupéry", "9782070612758", "Literature", "French", 1943),
      book(21, "L'Étranger", "Albert Camus", "9782070360024", "Literature", "French", 1942),
      book(22, "The Story of Art", "E. H. Gombrich", "9780714832470", "Art", "English", 1950),
      book(23, "Guns, Germs, and Steel", "Jared Diamond", "9780393317558", "History", "English", 1997),
      book(24, "Artificial Intelligence: A Modern Approach", "Stuart Russell and Peter Norvig", "9780134610993", "Computer Science", "English", 2020),
    ],

    loans: [
      // Omar: one loan he can renew, one that is reserved by someone else, one overdue.
      { id: "l1", bookId: "b1", memberId: "u1", issueDate: day(-8), dueDate: day(6), returnDate: null },
      { id: "l2", bookId: "b2", memberId: "u1", issueDate: day(-11), dueDate: day(3), returnDate: null },
      { id: "l3", bookId: "b3", memberId: "u1", issueDate: day(-18), dueDate: day(-4), returnDate: null },
      { id: "l4", bookId: "b4", memberId: "u1", issueDate: day(-60), dueDate: day(-46), returnDate: day(-43) },
      { id: "l5", bookId: "b5", memberId: "u3", issueDate: day(-10), dueDate: day(18), returnDate: null },
      { id: "l6", bookId: "b7", memberId: "u2", issueDate: day(-5), dueDate: day(9), returnDate: null },
      { id: "l7", bookId: "b8", memberId: "u2", issueDate: day(-20), dueDate: day(-6), returnDate: null },
      { id: "l8", bookId: "b6", memberId: "u3", issueDate: day(-20), dueDate: day(8), returnDate: day(-1) },
    ],

    reservations: [
      { id: "r1", bookId: "b2", memberId: "u2", createdAt: at(-2, "10:15"), status: "Waiting" },
      { id: "r2", bookId: "b5", memberId: "u1", createdAt: at(-6, "09:30"), status: "Waiting" },
      { id: "r3", bookId: "b6", memberId: "u1", createdAt: at(-9, "14:05"), status: "Ready" },
      { id: "r4", bookId: "b5", memberId: "u4", createdAt: at(-4, "16:40"), status: "Waiting" },
      { id: "r5", bookId: "b4", memberId: "u1", createdAt: at(-75, "11:20"), status: "Completed" },
    ],

    fines: [
      { id: "f1", loanId: "l3", memberId: "u1", overdueDays: 4, amount: 8, status: "Unpaid", paymentDate: null },
      { id: "f2", loanId: "l4", memberId: "u1", overdueDays: 3, amount: 6, status: "Paid", paymentDate: day(-43) },
      { id: "f3", loanId: "l7", memberId: "u2", overdueDays: 6, amount: 12, status: "Unpaid", paymentDate: null },
    ],

    notifications: [
      {
        id: "n1",
        memberId: "u1",
        reservationId: "r3",
        message:
          "\u201CThe Pragmatic Programmer\u201D is ready for you. Please collect it from the library desk.",
        read: false,
        createdDate: day(-1),
      },
      {
        id: "n2",
        memberId: "u1",
        reservationId: "r5",
        message:
          "\u201CPride and Prejudice\u201D is ready for you. Please collect it from the library desk.",
        read: true,
        createdDate: day(-61),
      },
    ],

    validIds: [
      { universityId: "20230001", studentName: "Omar Hassan", registered: true },
      { universityId: "20230002", studentName: "Sara Mahmoud", registered: true },
      { universityId: "20220015", studentName: "Youssef Adel", registered: true },
      { universityId: "20210007", studentName: "Mona Khalil", registered: true },
      { universityId: "20230003", studentName: "Nour Samir", registered: false },
      { universityId: "20230004", studentName: "Karim Tarek", registered: false },
      { universityId: "20230005", studentName: "Hana Yousry", registered: false },
      { universityId: "20240010", studentName: "Ali Mostafa", registered: false },
    ],
  };
}
