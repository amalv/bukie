import type { ReactNode } from "react";
import Header from "../Header";

export default function BooksLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
