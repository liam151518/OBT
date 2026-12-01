export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`flex flex-col gap-3.5 overflow-hidden rounded-3xl bg-white py-4 text-ink ring-1 ring-black/10 ${className}`}>{children}</section>;
}

export function CardHeader({ children }: { children: React.ReactNode }) {
  return <header className="flex items-center justify-between px-5">{children}</header>;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-serif text-2xl tracking-tight">{children}</h2>;
}

export function CardContent({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-1 flex-col px-5 ${className}`}>{children}</div>;
}

export function CardFooter({ children }: { children: React.ReactNode }) {
  return <footer className="mt-auto flex flex-wrap items-center justify-between border-t border-black/10 bg-bone/70 px-5 py-2.5 text-[12px] text-ink/70">{children}</footer>;
}
