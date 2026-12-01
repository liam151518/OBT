import { ShopFrame } from "@/components/site/shop-frame";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <ShopFrame>{children}</ShopFrame>;
}
