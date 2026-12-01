export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`flex flex-col gap-3.5 overflow-hidden rounded-[10px] bg-white py-4 text-[#161616] ring-1 ring-[#E4E4E0] ${className}`}>{children}</section>;
}

export function CardHeader({ children }: { children: React.ReactNode }) {
  return <header className="flex items-center justify-between px-5">{children}</header>;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold">{children}</h2>;
}

export function CardContent({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-1 flex-col px-5 ${className}`}>{children}</div>;
}

export function CardFooter({ children }: { children: React.ReactNode }) {
  return <footer className="mt-auto flex flex-wrap items-center justify-between border-t border-[#E4E4E0] bg-[#F4F4F1]/45 px-5 py-2.5 text-[12px]">{children}</footer>;
}
