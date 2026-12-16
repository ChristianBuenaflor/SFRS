import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Archive,
  Clock3,
  FileText,
  FolderOpen,
  Share2,
  Star,
} from "lucide-react";

type TeacherPage = "dashboard" | "shared" | "favorites" | "archives";

interface SampleFile {
  id: string;
  name: string;
  detail: string;
  modified: string;
}

const sampleFiles: Record<Exclude<TeacherPage, "dashboard">, SampleFile[]> = {
  shared: [
    {
      id: "shared-1",
      name: "School Calendar.pdf",
      detail: "Shared by School Office",
      modified: "Updated recently",
    },
    {
      id: "shared-2",
      name: "Staff Meeting Agenda.docx",
      detail: "Shared by Administration",
      modified: "Updated this week",
    },
  ],
  favorites: [
    {
      id: "favorite-1",
      name: "Lesson Plan Template.docx",
      detail: "Teaching Resources",
      modified: "Saved for quick access",
    },
    {
      id: "favorite-2",
      name: "Classroom Checklist.pdf",
      detail: "Teaching Resources",
      modified: "Saved for quick access",
    },
  ],
  archives: [
    {
      id: "archive-1",
      name: "Previous Term Materials.zip",
      detail: "Archived files",
      modified: "From a previous term",
    },
  ],
};

const dashboardLinks = [
  { label: "Shared With Me", path: "/dashboard/shared-with-me", icon: Share2 },
  { label: "Recent Files", path: "/dashboard/recent-files", icon: Clock3 },
  { label: "Favorites", path: "/dashboard/favorites", icon: Star },
  { label: "Archives", path: "/dashboard/archives", icon: Archive },
  { label: "My Files", path: "/dashboard/my-files", icon: FolderOpen },
];

const details: Record<TeacherPage, { title: string; description: string }> = {
  dashboard: {
    title: "Dashboard",
    description: "Shortcuts to your school documents and repository views.",
  },
  shared: {
    title: "Shared With Me",
    description: "Documents shared with you by school staff.",
  },
  favorites: {
    title: "Favorites",
    description: "Keep frequently used school resources close at hand.",
  },
  archives: {
    title: "Archives",
    description: "Older materials kept for reference.",
  },
};

const TeacherCollectionPage = ({ page }: { page: TeacherPage }) => {
  const pageInfo = details[page];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {pageInfo.title}
        </h1>
        <p className="mt-2 text-slate-600">{pageInfo.description}</p>
      </div>

      {page === "dashboard" ? (
        <section aria-label="Repository shortcuts">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dashboardLinks.map(({ label, path, icon: Icon }) => (
              <Card
                key={path}
                className="gap-0 overflow-hidden p-0 transition-shadow hover:shadow-md"
              >
                <CardHeader className="flex flex-row items-center gap-3 px-4 py-4">
                  <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <CardTitle>{label}</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <Button asChild variant="outline" className="min-h-11 w-full">
                    <Link to={path}>Open {label}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : (
        <>
          <Card
            role="note"
            className="flex-row items-start gap-3 p-4 text-sm"
          >
            <FileText
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-blue-700"
            />
            <p>
              Sample content only. This view has no connected service yet, so
              these example files are not saved or downloadable.
            </p>
          </Card>
          <Card className="gap-0 overflow-hidden p-0">
            <CardHeader className="border-b px-4 py-4 sm:px-5">
              <CardTitle>{pageInfo.title}</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <ul className="divide-y divide-slate-200">
                {sampleFiles[page].map((file) => (
                  <li
                    key={file.id}
                    className="flex min-w-0 items-center gap-3 px-4 py-4 sm:px-5"
                  >
                    <span className="rounded-lg bg-slate-100 p-2 text-slate-700">
                      <FileText aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-900">
                        {file.name}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {file.detail} · {file.modified}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
};

export default TeacherCollectionPage;
