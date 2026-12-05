import Link from "next/link";
import ProtectedPortal from "@/components/auth/ProtectedPortal";
import AdministrationElectionsWorkspace from "@/components/administration/AdministrationElectionsWorkspace";

export default function AdministrationElectionsPage() {
  return (
    <ProtectedPortal portal="administration">
      <div className="space-y-4"><div className="mx-auto w-full max-w-[1500px] px-4 pt-6 sm:px-6 lg:px-8"><Link href="/administration/elections/iec" className="inline-flex rounded-xl border border-[#CE26A4]/20 bg-[#CE26A4]/5 px-4 py-3 text-sm font-bold text-[#0B2633] hover:bg-[#CE26A4]/10">Independent Electoral Commission (IEC) workspace →</Link></div><AdministrationElectionsWorkspace view="dashboard" /></div>
    </ProtectedPortal>
  );
}
