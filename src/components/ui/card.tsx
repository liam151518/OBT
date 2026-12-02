import type React from "react";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      data-slot="card"
      className={`flex flex-col gap-3.5 overflow-hidden rounded-[10px] bg-[var(--card,#ffffff)] py-4 has-[>[data-slot=card-footer]]:pb-0 text-[var(--card-foreground,#161616)] ring-1 ring-[#E4E4E0] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <header data-slot="card-header" className={`flex flex-wrap items-center justify-between gap-2 px-5 ${className}`}>
      {children}
    </header>
  );
}

export function CardTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 data-slot="card-title" className={`text-[14px] font-semibold leading-5 tracking-[-0.01em] text-[#161616] ${className}`}>
      {children}
    </h2>
  );
}

export function CardAction({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div data-slot="card-action" className={`flex flex-wrap items-center gap-2 text-[12px] text-[#5C5C5C] ${className}`}>
      {children}
    </div>
  );
}

export function CardContent({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div data-slot="card-content" className={`flex flex-1 flex-col px-5 ${className}`}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <footer
      data-slot="card-footer"
      className={`mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E0] bg-[#F4F4F1]/65 px-5 py-2.5 text-[12px] text-[#5C5C5C] ${className}`}
    >
      {children}
    </footer>
  );
}
