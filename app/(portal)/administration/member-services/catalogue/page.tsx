import ProtectedPortal from "@/components/auth/ProtectedPortal";
import AdministrationMemberServicesCatalogueWorkspace from "@/components/administration/AdministrationMemberServicesCatalogueWorkspace";

export default function AdministrationMemberServicesCataloguePage() {
  return (
    <ProtectedPortal portal="administration">
      <AdministrationMemberServicesCatalogueWorkspace />
    </ProtectedPortal>
  );
}
