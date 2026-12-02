import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { createMockData, type LibraryData, type User } from "@/data/mock-data";
import { todayIso } from "@/lib/dates";
import { findUser, registerMember, runDailyJob, type Result } from "@/lib/library-logic";

// Simple mock sign-in: no real security. Only the signed-in user's id is remembered.
const SESSION_KEY = "northgate-user-id";

type LoginResult = { ok: true; user: User } | { ok: false; reason: string };

interface LibraryContextValue {
  data: LibraryData;
  today: string;
  currentUser: User | null;
  /** False until the browser has checked for a remembered sign-in. */
  ready: boolean;
  login: (universityId: string, password: string) => LoginResult;
  register: (input: { name: string; universityId: string; password: string }) => LoginResult;
  logout: () => void;
  /** Applies a library rule to the data and returns its result. */
  run: (action: (data: LibraryData) => Result) => Result;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [today] = useState(todayIso);
  const [data, setData] = useState(() => runDailyJob(createMockData(today), today));
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const dataRef = useRef(data);

  useEffect(() => {
    setUserId(window.localStorage.getItem(SESSION_KEY));
    setReady(true);
  }, []);

  const commit = useCallback((next: LibraryData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const signIn = useCallback((user: User) => {
    window.localStorage.setItem(SESSION_KEY, user.id);
    setUserId(user.id);
  }, []);

  const value = useMemo<LibraryContextValue>(() => {
    return {
      data,
      today,
      ready,
      currentUser: data.users.find((u) => u.id === userId) ?? null,
      login: (universityId, password) => {
        const user = findUser(dataRef.current, universityId, password);
        if (!user) {
          return { ok: false, reason: "The university ID or password is wrong. Please try again." };
        }
        signIn(user);
        return { ok: true, user };
      },
      register: (input) => {
        const result = registerMember(dataRef.current, input, today);
        if (!result.ok) return result;
        commit(result.data);
        const user = findUser(result.data, input.universityId, input.password);
        if (!user) return { ok: false, reason: "Something went wrong. Please try again." };
        signIn(user);
        return { ok: true, user };
      },
      logout: () => {
        window.localStorage.removeItem(SESSION_KEY);
        setUserId(null);
      },
      run: (action) => {
        const result = action(dataRef.current);
        if (result.ok) commit(result.data);
        return result;
      },
    };
  }, [data, today, ready, userId, commit, signIn]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside LibraryProvider");
  return value;
}

/** Runs an action and keeps its last result, so the page can show the message. */
export function useAction() {
  const { run } = useLibrary();
  const [result, setResult] = useState<Result | null>(null);
  const act = (action: (data: LibraryData) => Result): Result => {
    const next = run(action);
    setResult(next);
    return next;
  };
  return { result, act, clear: () => setResult(null) };
}
