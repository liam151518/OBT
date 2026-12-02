import { DeskShell } from "@/components/desk/desk-shell";
import { OverviewBoard, type OverviewModel } from "@/components/desk/overview-board";

const provinces = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"].map((province, index) => ({
  province,
  cents: [420000, 180000, 90000, 20000, 0, 45000, 10000, 0, 5000][index] ?? 0,
}));

const richDays = [120000, 80000, 150000, 40000, 220000, 90000, 180000];
const calendar = Array.from({ length: 182 }, (_, index) => ({ day: `d${index}`, count: index % 9 }));

function model(title: string, values: number[], funnel: OverviewModel["funnel"]): OverviewModel {
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    title,
    metrics: [
      { label: "Revenue", value: total ? `R${(total / 100).toFixed(0)}` : "R0", delta: total ? "+12%" : "", series: values },
      { label: "Orders paid", value: total ? "18" : "0", delta: total ? "+4%" : "", series: values },
      { label: "Avg order", value: total ? "R650" : "R0", delta: "", series: values },
      { label: "Visitors", value: total ? "240" : "0", delta: "", series: values },
      { label: "Visit to paid", value: total ? "7%" : "None", delta: "", series: values },
    ],
    current: values,
    previous: values.map((value) => Math.round(value * 0.6)),
    parts: [
      { label: "Paid", value: total ? 8 : 0 },
      { label: "Packing", value: total ? 3 : 0 },
      { label: "Shipped", value: total ? 4 : 0 },
      { label: "Delivered", value: total ? 3 : 0 },
    ],
    funnel,
    products: total
      ? [
          { slug: "runner-cap", revenue: "R4,500", margin: "60%" },
          { slug: "solid-color-t-shirt", revenue: "R8,800", margin: "62%" },
          { slug: "washed-cotton", revenue: "R6,500", margin: "60%" },
        ]
      : [],
    provinces: total ? provinces : provinces.map((row) => ({ ...row, cents: 0 })),
    customers: total ? "42 customers" : "0 customers",
    opened: total ? "6" : "0",
    firstReply: total ? "18m" : "None",
    calendar: total ? calendar : calendar.map((day) => ({ ...day, count: 0 })),
  };
}

const ordered = [
  { label: "Visited", ordered: 40, raw: 40 },
  { label: "Product", ordered: 22, raw: 30 },
  { label: "Cart add", ordered: 12, raw: 18 },
  { label: "Paid", ordered: 4, raw: 9 },
];

export default function DesignPreviewPage() {
  return (
    <DeskShell>
      <div className="space-y-12">
        <img src="/products/runner-cap-black-1.webp" alt="Runner Cap" className="h-24 w-20 object-contain" />
        <img src="/products/solid-color-t-shirt-black-1.webp" alt="Solid Color T-Shirt" className="h-24 w-20 object-contain" />
        <img src="/products/washed-cotton-black-1.webp" alt="Washed Cotton" className="h-24 w-20 object-contain" />
        <OverviewBoard model={model("Rich", richDays, ordered)} />
        <OverviewBoard model={model("Empty", richDays.map(() => 0), ordered.map((step) => ({ ...step, ordered: 0, raw: 0 })))} />
        <OverviewBoard
          model={model("Out of order", richDays, [
            { label: "Visited", ordered: 10, raw: 10 },
            { label: "Cart view", ordered: 6, raw: 14 },
            { label: "Paid", ordered: 2, raw: 3 },
          ])}
        />
      </div>
    </DeskShell>
  );
}
