import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Funnel, Donut as PieChart, RevenueChart as ComposedChart, Spark as Sparkline } from "@/components/ui/charts";

export type OverviewModel = {
  title: string;
  days?: 7 | 30 | 90;
  metrics: { label: string; value: string; delta: string; series: number[] }[];
  current: number[];
  previous: number[];
  parts: { label: string; value: number }[];
  funnel: { label: string; ordered: number; raw: number }[] | null;
  products: { slug: string; revenue: string; margin: string }[];
  provinces: { province: string; cents: number }[];
  customers: string;
  opened: string;
  firstReply: string;
  calendar: { day: string; count: number }[];
};

export function OverviewBoard({ model, live }: { model: OverviewModel; live?: boolean }) {
  const maxProvince = Math.max(...model.provinces.map((row) => row.cents), 1);
  const maxHeat = Math.max(...model.calendar.map((day) => day.count), 1);
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl tracking-tight">{model.title}</h1>
        {live ? (
          <div className="flex gap-2 text-sm">
            {[7, 30, 90].map((value) => (
              <Link key={value} href={`/admin?days=${value}`} className={`rounded-full border px-3 py-1 ${model.days === value ? "border-ink" : "border-black/10"}`}>
                {value}D
              </Link>
            ))}
          </div>
        ) : null}
      </header>
      <Card>
        <CardContent>
          <div className="grid grid-cols-2 gap-px bg-black/10 sm:grid-cols-5">
            {model.metrics.map((metric) => (
              <div key={metric.label} className="bg-white p-3">
                <p className="text-xs text-ink/60">{metric.label}</p>
                <p className="tabular-nums text-lg">{metric.value}</p>
                <p className="text-xs text-ink/60">{metric.delta}</p>
                <Sparkline values={metric.series} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader><CardTitle>Revenue</CardTitle></CardHeader>
          <CardContent><ComposedChart current={model.current} previous={model.previous} /></CardContent>
          <CardFooter><span>Recognised goods</span></CardFooter>
        </Card>
        <Card className="xl:col-span-4">
          <CardHeader><CardTitle>Orders</CardTitle></CardHeader>
          <CardContent><PieChart parts={model.parts} /></CardContent>
          <CardFooter><span>By status</span></CardFooter>
        </Card>
        <Card className="xl:col-span-12">
          <CardHeader><CardTitle>Funnel</CardTitle></CardHeader>
          <CardContent>{model.funnel ? <Funnel steps={model.funnel} /> : <p className="text-sm text-ink/60">None yet</p>}</CardContent>
          <CardFooter><span>Ordered counts. Raw stays in the label.</span></CardFooter>
        </Card>
        <Card className="xl:col-span-4">
          <CardHeader><CardTitle>Catalogue</CardTitle></CardHeader>
          <CardContent>
            {model.products.length === 0 ? <p className="tabular-nums">0</p> : model.products.map((row) => (
              <p key={row.slug} className="flex justify-between gap-3 text-sm tabular-nums">
                <span>{row.slug}</span>
                <span>{row.revenue} · {row.margin}</span>
              </p>
            ))}
          </CardContent>
          <CardFooter><span>{model.customers}</span></CardFooter>
        </Card>
        <Card className="xl:col-span-8">
          <CardHeader><CardTitle>Provinces</CardTitle></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-3">
            {model.provinces.map((row) => (
              <div key={row.province}>
                <p className="text-xs text-ink/60">{row.province}</p>
                <div className="mt-1 h-2 rounded bg-bone">
                  <div className="h-2 rounded bg-ink" style={{ width: `${(row.cents / maxProvince) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
          <CardFooter><span>South Africa</span></CardFooter>
        </Card>
        <Card className="xl:col-span-6">
          <CardHeader><CardTitle>Support</CardTitle></CardHeader>
          <CardContent>
            <p className="tabular-nums">Opened {model.opened}</p>
            <p className="tabular-nums">First reply {model.firstReply}</p>
          </CardContent>
          <CardFooter><span>Staff replies only</span></CardFooter>
        </Card>
        <Card className="xl:col-span-6">
          <CardHeader><CardTitle>26 weeks</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridAutoColumns: "10px" }}>
              {model.calendar.map((day) => (
                <span key={day.day} title={`${day.day}: ${day.count}`} className="block h-2.5 w-2.5 rounded-sm" style={{ background: day.count === 0 ? "#F3EFE7" : `rgba(14,14,14,${0.2 + (day.count / maxHeat) * 0.8})` }} />
              ))}
            </div>
          </CardContent>
          <CardFooter><span>{model.calendar.length} days</span></CardFooter>
        </Card>
      </div>
    </div>
  );
}
