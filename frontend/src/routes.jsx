import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import DashboardLayout from "@/layouts/DashboardLayout";

// Each page is its own chunk, so the editor and charts load only where needed.
const Humanizer = lazy(() => import("@/pages/Humanizer"));
const Paraphraser = lazy(() => import("@/pages/Paraphraser"));
const Grammar = lazy(() => import("@/pages/Grammar"));
const AIDetector = lazy(() => import("@/pages/AIDetector"));
const Summarizer = lazy(() => import("@/pages/Summarizer"));
const Translator = lazy(() => import("@/pages/Translator"));
const Citation = lazy(() => import("@/pages/Citation"));
const NotFound = lazy(() => import("@/pages/NotFound"));

export const router = createBrowserRouter([
  {
    element: <DashboardLayout />,
    children: [
      { index: true, element: <Navigate to="/humanizer" replace /> },
      { path: "humanizer", element: <Humanizer /> },
      { path: "paraphraser", element: <Paraphraser /> },
      { path: "grammar", element: <Grammar /> },
      { path: "ai-detector", element: <AIDetector /> },
      { path: "summarizer", element: <Summarizer /> },
      { path: "translator", element: <Translator /> },
      { path: "citation", element: <Citation /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
