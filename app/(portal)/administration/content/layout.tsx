import type { ReactNode } from "react";
import ContentNavigation from "@/components/administration/ContentNavigation";

export default function AdministrationContentLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="mx-auto w-full max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <ContentNavigation />
      </div>
      {children}
    </>
  );
}
