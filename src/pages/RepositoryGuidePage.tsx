import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  FolderPlus,
  Search,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const guideItems = [
  {
    icon: FolderPlus,
    title: "Keep folders predictable",
    description:
      "Group documents by school year, subject, or department so colleagues can find them quickly.",
  },
  {
    icon: Search,
    title: "Use clear file names",
    description:
      "Include a topic and term when useful, such as “Science Fair Schedule - Term 2”.",
  },
  {
    icon: Upload,
    title: "Upload the final version",
    description:
      "Check the document before uploading and replace outdated copies where the repository allows it.",
  },
  {
    icon: ShieldCheck,
    title: "Protect student information",
    description:
      "Only store or share information you are authorized to handle. Avoid putting private details in file names.",
  },
];

const roleNotes: Record<string, { heading: string; description: string }> = {
  teacher: {
    heading: "For teachers",
    description:
      "Use your repository to keep classroom materials and shared school documents organized.",
  },
  principal: {
    heading: "For principals",
    description:
      "Use the school dashboard to review teacher repositories and handle account approvals.",
  },
};

const RepositoryGuidePage = () => {
  let role = "";
  try {
    role = (
      JSON.parse(localStorage.getItem("user") || "{}") as { role?: string }
    ).role?.toLowerCase() ?? "";
  } catch {
    role = "";
  }

  const isPrincipal = role === "principal";
  const dashboardPath = isPrincipal ? "/admin/dashboard" : "/dashboard";
  const roleNote = roleNotes[role] ?? roleNotes.teacher;

  return (
    <div className="min-h-screen bg-slate-50">
      <a
        href="#guide-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-blue-700 focus:shadow"
      >
        Skip to main content
      </a>
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            to={dashboardPath}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-slate-700 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <span className="text-sm font-semibold text-slate-700">
            School File Repository
          </span>
        </div>
      </header>

      <main
        id="guide-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        <div className="rounded-2xl bg-slate-900 px-6 py-8 text-white sm:px-10 sm:py-10">
          <p className="text-sm font-semibold text-blue-200">
            Repository Guide
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
            Make School Files Easier to Find and Safer to Share
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-slate-200">
            Simple practices help keep classroom resources, administrative
            documents, and shared materials organized.
          </p>
          <p className="mt-5 border-t border-slate-700 pt-4 text-sm text-slate-200">
            <span className="font-semibold text-white">{roleNote.heading}:</span>{" "}
            {roleNote.description}
          </p>
        </div>

        <section aria-labelledby="guide-tips" className="mt-8">
          <h2 id="guide-tips" className="text-xl font-semibold text-slate-900">
            Everyday File Practices
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {guideItems.map(({ icon: Icon, title, description }) => (
              <Card
                key={title}
                className="p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-900">{title}</h3>
                    <p className="mt-2 leading-6 text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Card
          role="region"
          aria-labelledby="guide-checklist"
          className="mt-8 p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-blue-700"
            />
            <div>
              <h2
                id="guide-checklist"
                className="font-semibold text-slate-900"
              >
                Before You Share a Document
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
                <li>Confirm the document is intended for the recipient.</li>
                <li>Check for student or staff details that should stay private.</li>
                <li>Make sure the file is current and has a useful name.</li>
              </ul>
            </div>
          </div>
        </Card>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild className="min-h-11">
            <Link to={dashboardPath}>
              {isPrincipal ? "Open School Repository" : "Open My Repository"}
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/recent-files">Browse Recent Files</Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default RepositoryGuidePage;
