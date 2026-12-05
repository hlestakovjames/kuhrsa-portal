import ProtectedPortal from "@/components/auth/ProtectedPortal";
import MembersWorkspace from "@/components/members/MembersWorkspace";

export default function AdministrationMembershipMigrationPage() {
  return (
    <ProtectedPortal portal="administration">
      <MembersWorkspace initialView="migration" />
    </ProtectedPortal>
  );
}
