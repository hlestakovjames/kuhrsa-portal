import ProtectedPortal from "@/components/auth/ProtectedPortal";
import MemberElectionPetitionWorkspace from "@/components/member/MemberElectionPetitionWorkspace";

export default function ElectionPetitionPage() {
  return (
    <ProtectedPortal portal="member">
      <MemberElectionPetitionWorkspace />
    </ProtectedPortal>
  );
}
