import Link from "next/link";
import { EcaLogo } from "@/components/EcaLogo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ivory-soft text-navy flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full card-ivory rounded-2xl p-8 text-center space-y-5 shadow-md">
        <div className="flex justify-center">
          <EcaLogo className="w-20 h-20" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full badge-gold text-xs font-bold uppercase tracking-wider">
            GT ECA Meena Educational &amp; Welfare Association
          </span>
          <h1 className="font-editorial text-3xl font-bold text-navy">Page Not Found (404)</h1>
          <p className="text-sm text-navy/75 leading-relaxed">
            The requested page could not be located. Explore the SANGAM—2026 Alumni Directory, Scholarships, Member
            Portal, or Record Verification below.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="btn-navy px-5 py-2.5 rounded-lg text-xs font-semibold">
            Return Home
          </Link>
          <Link href="/community" className="btn-gold px-5 py-2.5 rounded-lg text-xs font-semibold">
            SANGAM Directory
          </Link>
          <Link href="/portal/member" className="btn-outline-navy px-5 py-2.5 rounded-lg text-xs font-semibold">
            Add / Edit Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
