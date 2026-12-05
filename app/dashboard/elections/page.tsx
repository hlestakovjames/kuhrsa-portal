import Link from "next/link";
import ProtectedPortal from "@/components/auth/ProtectedPortal";
import MemberElectionsWorkspace from "@/components/member/MemberElectionsWorkspace";

export default function ElectionsOverviewPage() {
  return (
    <ProtectedPortal portal="member">
      <div className="space-y-4">
        <MemberElectionsWorkspace view="overview" />
        <div className="mx-auto max-w-[1500px] px-4 pb-6 sm:px-6 lg:px-8">
          <Link href="/dashboard/elections/apply" className="inline-flex rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white hover:bg-[#163C4B]">Apply for an elective position →</Link>
          <p className="mt-2 text-xs text-black/45">Application preview only. Official submission will be enabled after the election backend workflow is integrated.</p>
        </div>
      </div>
    </ProtectedPortal>
  );
}
