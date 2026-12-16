# Copilot Instructions

## Build, lint, and test

- `npm run dev` starts the Vite development server.
- `npm run build` runs `tsc -b` followed by the Vite production build.
- `npm run lint` runs ESLint across the repository.
- `npm run preview` serves the production build locally.
- No test script, test runner, or test files are currently configured, so there is no single-test command.

## Architecture

- This is a React 19 + TypeScript SPA built with Vite. `src/main.tsx` mounts the app inside `BrowserRouter`; `src/routes/AppRoutes.tsx` defines public login/registration pages and protected teacher and principal routes.
- Authentication state is read from `localStorage` (`token` and `user`). `ProtectedRoutes.tsx` recognizes the `Teacher` and `Principal` roles and redirects users to their role dashboard.
- The teacher workspace has a shared sidebar; its My Files and Recent Files pages use repository APIs, while Shared With Me, Favorites, and Archives are static previews until matching endpoints exist. The principal dashboard loads school-wide repositories and handles pending account approvals and approval history. Repository UI dialogs and file helpers live under `src/teacher/components`.
- `src/lib/api.tsx` is the shared authenticated JSON API helper. Repository endpoints also appear in `src/services/fileRepositoryApi.ts` and in page-local service objects; check existing call sites before adding another wrapper. Binary downloads, previews, and upload-progress handling use direct `fetch` or `XMLHttpRequest`.
- API requests use a bearer token from local storage. Responses commonly use `{ isSuccess, message, data }`; inspect the endpoint's actual `data` shape before reusing a type.

## Codebase conventions

- Use the `@/` alias for imports from `src/`. Shared Radix-based UI components are in `src/components/ui`; use Lucide icons and the existing Tailwind utility/CSS-variable theme in `src/index.css`.
- Keep role-specific screens behind `ProtectedRoute` and add route definitions in `src/routes/AppRoutes.tsx`. Keep the Vite `base` and `BrowserRouter` basename aligned at `/snl-sfrs` for deployment.
- Repository `File`, `Folder`, and response types are duplicated across `src/types/TeacherTypes.tsx`, `src/types/adminTypes.ts`, and `src/types/fileRepository.ts`. Confirm the response shape at the API call site; these definitions are not interchangeable.
- File uploads are multipart `FormData`; preserve the browser-generated multipart boundary. The teacher dashboard uses `XMLHttpRequest` when upload progress is needed.
- TypeScript is strict and enables `noUnusedLocals` and `noUnusedParameters`; `npm run build` will fail on unused declarations as well as type errors.
