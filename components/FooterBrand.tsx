import Link from "next/link";
import { img } from "@/lib/img";

/** The footer logo: always the home page, like the header's. */
export default function FooterBrand() {
  return (
    <Link href="/" className="footer-brand">
      <img {...img("/images/logo.png", "54px", [64, 128])} alt="" width={54} height={54} decoding="async" />
      Navaras
    </Link>
  );
}
