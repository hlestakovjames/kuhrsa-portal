import ProtectedPortal from "@/components/auth/ProtectedPortal";
import AdministrationMemberServicesWorkspace from "@/components/administration/AdministrationMemberServicesWorkspace";

export default function AdministrationMemberServicesRequestsPage() {
  return (
    <ProtectedPortal portal="administration">
      <AdministrationMemberServicesWorkspace />
    </ProtectedPortal>
  );
}
