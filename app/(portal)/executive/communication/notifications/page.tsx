import ProtectedPortal from "@/components/auth/ProtectedPortal";
import ExecutiveCommunicationWorkspace from "@/components/executive/ExecutiveCommunicationWorkspace";

export default function ExecutiveCommunicationPage() {
  return (
    <ProtectedPortal portal="executive">
      <ExecutiveCommunicationWorkspace />
    </ProtectedPortal>
  );
}
