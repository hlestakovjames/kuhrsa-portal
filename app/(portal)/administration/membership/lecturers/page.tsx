import ProtectedPortal from "@/components/auth/ProtectedPortal";
import MembersWorkspace from "@/components/members/MembersWorkspace";

export default function MembershipRecordsPage() {
  return (
    <ProtectedPortal portal="administration">
      <MembersWorkspace initialCategory="LECTURER" />
    </ProtectedPortal>
  );
}
