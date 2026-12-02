import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import DashboardLayout from "@/layouts/DashboardLayout";

const Citation = lazy(() => import("@/pages/Citation"));
const CrossrefReferences = lazy(() => import("@/pages/CrossrefReferences"));
const Humanizer = lazy(() => import("@/pages/Humanizer"));
const Paraphraser = lazy(() => import("@/pages/Paraphraser"));
const Summarizer = lazy(() => import("@/pages/Summarizer"));
const NotFound = lazy(() => import("@/pages/NotFound"));

export const router = createBrowserRouter([
  {
    element: <DashboardLayout />,
    children: [
      { index: true, element: <Navigate to="/humanizer" replace /> },
      { path: "dashboard", element: <Navigate to="/humanizer" replace /> },
      { path: "citation", element: <Citation /> },
      { path: "references", element: <CrossrefReferences /> },
      { path: "google-references", element: <Navigate to="/references" replace /> },
      { path: "humanizer", element: <Humanizer /> },
      { path: "paraphraser", element: <Paraphraser /> },
      { path: "paraphrase", element: <Navigate to="/paraphraser" replace /> },
      { path: "summarizer", element: <Summarizer /> },
      { path: "summarize", element: <Navigate to="/summarizer" replace /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
