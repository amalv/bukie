import type { Metadata } from "next";
import "./globals.css";
import BookOpen from "lucide-react/dist/esm/icons/book-open.js";
import { cookies } from "next/headers";
import { Container } from "@/design/layout/grid";
import { darkThemeClass, lightThemeClass } from "@/design/tokens";

export const metadata: Metadata = {
  title: "Bukie",
  description: "Browse the Bukie catalog.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server: read cookie preference ('light' | 'dark')
  const cookieStore = await cookies();
  const pref = cookieStore.get("theme")?.value as "light" | "dark" | undefined;
  const themeClass = pref === "dark" ? darkThemeClass : lightThemeClass;
  const initialThemeAttr = pref ?? "light";
  return (
    <html lang="en" data-theme={initialThemeAttr}>
      <body className={`${themeClass} font-sans`}>
        {children}
        <footer className="relative z-[1] mt-0 bg-[var(--color-background)] text-[var(--color-on-surface)]">
          <Container>
            <div className="flex items-center justify-center gap-[var(--spacing-1)] px-0 py-[var(--spacing-2)] text-center text-[var(--type-lg)] font-bold tracking-[0.2px] md:py-[var(--spacing-3)]">
              <BookOpen
                className="h-5 w-5 text-[var(--color-primary)]"
                aria-hidden
              />
              Bukie
            </div>
          </Container>
        </footer>
      </body>
    </html>
  );
}
