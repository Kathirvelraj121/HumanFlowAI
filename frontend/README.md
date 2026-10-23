# HumanWrite AI: frontend

React 19 + Vite + Tailwind CSS 4 + shadcn/ui (Radix) + Framer Motion + TipTap + TanStack Query.

```bash
npm install
npm run dev        # http://localhost:5173 (proxies /api to http://localhost:8000)
npm run build      # production build in dist/
```

The development server listens on all network interfaces. To open it from another
device on the same network, visit `http://<your-computer-LAN-IP>:5173` and allow
Node.js through Windows Firewall if prompted.

```
src/
├── components/   ui/ (shadcn primitives), Navbar, Sidebar, Editor, ResultPanel, Statistics, Cards, Buttons, Loader, Modal, Toast, Common
├── pages/        Dashboard, Humanizer, Paraphraser, Grammar, AIDetector, Summarizer, Translator, Citation, History, Settings, Profile, NotFound
├── layouts/      DashboardLayout.jsx
├── services/     api.js (Axios instance, error envelope), ai.js (endpoint functions)
├── hooks/        useToolMutation, useDraft, useHealth, useHotkey, useCopy, useFileImport, queryKeys
├── context/      SettingsContext (theme, defaults, preferences)
├── utils/        cn, format, diff, constants (tools, modes, styles)
├── styles/       globals.css: design tokens, light and dark
├── App.jsx, main.jsx, routes.jsx
```

`components.json` is configured so `npx shadcn@latest add <component>` drops new primitives into `src/components/ui`.
Environment: `VITE_API_URL` (default `/api/v1`) and `VITE_PROXY_TARGET` (dev proxy target).
