const LABELS: Record<string, string> = {
  pending: "Awaiting payment",
  pending_payment: "Awaiting payment",
  paid: "Paid",
  packing: "Packing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  refund_needed: "Refund needed",
};

export function orderStatusLabel(status: string) {
  return LABELS[status] ?? status;
}
