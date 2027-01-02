import { notFound } from "next/navigation";
import { Band, Page, PageTitle } from "@/components/page";
import { DemoPlan } from "./sample-plan";

export default function DemoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <>
      <Band>
        <p className="mb-2 font-bold">Fictional student · Class of 2028 · STEM and business</p>
        <PageTitle>Jordan’s saved plan</PageTitle>
        <p className="mt-2">Practice with sample awards. Nothing here is an offer. Refresh to restart.</p>
      </Band>
      <Page width="browse">
        <DemoPlan />
      </Page>
    </>
  );
}
