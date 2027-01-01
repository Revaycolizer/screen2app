'use client'
// How the web route hands a list the rows it drew on the server: a list asks for its own by id, and draws its paged list when
// nobody gave it any (a phone or desktop app has no server).
import { createContext, useContext, type ReactNode } from "react";

const Served = createContext<Record<string, ReactNode>>({});
export const ServerLists = Served.Provider;
export const useServerList = (id: string): ReactNode | null => useContext(Served)[id] ?? null;
