import type { Metadata } from "next";
import { NewAnalysisPage } from "@/components/analysis/new-analysis-page";

export const metadata: Metadata = { title: "新建标识分析" };

export default function NewAnalysisRoute() {
  return <NewAnalysisPage />;
}
