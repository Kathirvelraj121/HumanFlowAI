import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import DashboardLayout from "@/layouts/DashboardLayout";

const Home = lazy(() => import("@/pages/Home"));
const Login = lazy(() => import("@/pages/Login"));
const Citation = lazy(() => import("@/pages/Citation"));
const CrossrefReferences = lazy(() => import("@/pages/CrossrefReferences"));
const DoiChecker = lazy(() => import("@/pages/DoiChecker"));
const Humanizer = lazy(() => import("@/pages/Humanizer"));
const Paraphraser = lazy(() => import("@/pages/Paraphraser"));
const Summarizer = lazy(() => import("@/pages/Summarizer"));
const NotFound = lazy(() => import("@/pages/NotFound"));

export const router = createBrowserRouter([
  {
    element: <DashboardLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "signup", element: <Login /> },
      { path: "dashboard", element: <Navigate to="/" replace /> },
      { path: "citation", element: <Citation /> },
      { path: "doi-checker", element: <DoiChecker /> },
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
