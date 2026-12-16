import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

interface RepositoryFile {
  id: number;
  file_name: string;
  file_type: string;
  file_size: number;
  file_url?: string;
  created_at: string;
  updated_at: string;
  user?: { full_name?: string; name?: string };
}

interface RepositoryFolder {
  files?: RepositoryFile[];
  children?: RepositoryFolder[];
}

interface RepositoryResponse {
  isSuccess: boolean;
  message?: string;
  data?: {
    files?: RepositoryFile[];
    folders?: RepositoryFolder[];
  };
}

const collectFiles = (response: RepositoryResponse): RepositoryFile[] => {
  const files = new Map<number, RepositoryFile>();
  const addFolderFiles = (folders: RepositoryFolder[] = []) => {
    folders.forEach((folder) => {
      folder.files?.forEach((file) => files.set(file.id, file));
      addFolderFiles(folder.children);
    });
  };

  response.data?.files?.forEach((file) => files.set(file.id, file));
  addFolderFiles(response.data?.folders);
  return [...files.values()];
};

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
};

const formatFileSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const size = bytes / 1024 ** unitIndex;
  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: unitIndex === 0 ? 0 : 1,
  }).format(size)} ${units[unitIndex]}`;
};

const RecentFilesPage = () => {
  const [role] = useState(() => {
    try {
      return (JSON.parse(localStorage.getItem("user") || "{}") as { role?: string })
        .role ?? "";
    } catch {
      return "";
    }
  });
  const [files, setFiles] = useState<RepositoryFile[]>([]);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const loadFiles = useCallback(async () => {
    const normalizedRole = role.toLowerCase();
    if (normalizedRole !== "teacher" && normalizedRole !== "principal") {
      setError("Your account does not have access to recent files.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const endpoint =
        normalizedRole === "principal" ? "/all-repositories" : "/my-repository";
      const response = await fetch(
        `https://api-sfrs.slarenasitsolutions.com/public/api${endpoint}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            Accept: "application/json",
          },
        },
      );
      const result = (await response.json()) as RepositoryResponse;

      if (!response.ok || !result.isSuccess) {
        throw new Error(result.message || "Could not load recent files.");
      }

      setFiles(collectFiles(result));
      setCurrentPage(1);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load recent files.",
      );
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const recentFiles = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return files
      .filter((file) => {
        const owner = file.user?.full_name || file.user?.name || "";
        return (
          !term ||
          file.file_name.toLowerCase().includes(term) ||
          file.file_type.toLowerCase().includes(term) ||
          owner.toLowerCase().includes(term)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime(),
      );
  }, [deferredSearch, files]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(recentFiles.length / pageSize));
  const visibleFiles = recentFiles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const handleDownload = async (file: RepositoryFile) => {
    setDownloadingId(file.id);
    try {
      const response = await fetch(
        `https://api-sfrs.slarenasitsolutions.com/public/api/download/${file.id}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );
      if (!response.ok) throw new Error("Could not download this file.");

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = file.file_name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error
          ? downloadError.message
          : "Could not download this file.",
      );
    } finally {
      setDownloadingId(null);
    }
  };


  return (
    <div className="min-h-screen bg-slate-50">

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-blue-700">
              {role.toLowerCase() === "principal"
                ? "School-wide files"
                : "Your repository"}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Recent Files
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Find recently updated documents and download the latest version.
            </p>
          </div>
          <Link
            to="/resources"
            className="inline-flex min-h-11 items-center text-sm font-medium text-blue-700 hover:text-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Repository Guide
          </Link>
        </div>

        <Card
          role="region"
          aria-labelledby="recent-files-heading"
          className="gap-0 overflow-hidden p-0"
        >
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2
                id="recent-files-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Recently updated
              </h2>
              <p
                aria-live="polite"
                aria-atomic="true"
                className="mt-1 text-sm text-slate-600"
              >
                {recentFiles.length}{" "}
                {recentFiles.length === 1 ? "file" : "files"} available
              </p>
            </div>
            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="recent-search" className="sr-only">
                Search recent files
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              />
              <Input
                id="recent-search"
                name="recent-search"
                type="search"
                autoComplete="off"
                placeholder="Search files or owners…"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                className="min-h-11 pl-9"
              />
            </div>
          </div>

          <div aria-busy={loading}>
            {loading ? (
              <p
                role="status"
                className="p-8 text-center text-sm text-slate-600"
              >
                Loading recent files…
              </p>
            ) : error ? (
              <div className="p-8 text-center">
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={() => void loadFiles()}
                >
                  Try Again
                </Button>
              </div>
            ) : recentFiles.length === 0 ? (
              <div className="p-10 text-center">
                <FolderOpen
                  aria-hidden="true"
                  className="mx-auto h-10 w-10 text-slate-400"
                />
                <p className="mt-3 font-medium text-slate-800">
                  {search ? "No matching files" : "No files yet"}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {search
                    ? "Try a different name, file type, or owner."
                    : "Files will appear here after they are added to the repository."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {visibleFiles.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-1 rounded-lg bg-blue-50 p-2 text-blue-700">
                        <FileText aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="break-words font-medium text-slate-900">
                          {file.file_name}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {file.file_type || "File"} ·{" "}
                          {formatFileSize(file.file_size)} · Updated{" "}
                          {formatDate(file.updated_at || file.created_at)}
                          {file.user?.full_name || file.user?.name
                            ? ` · ${file.user.full_name || file.user.name}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 shrink-0"
                      disabled={downloadingId === file.id}
                      onClick={() => void handleDownload(file)}
                    >
                      <Download aria-hidden="true" className="mr-2 h-4 w-4" />
                      {downloadingId === file.id ? "Downloading…" : "Download"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!loading && !error && totalPages > 1 && (
            <nav
              aria-label="Recent files pages"
              className="flex items-center justify-between border-t border-slate-200 px-4 py-3 sm:px-6"
            >
              <p className="text-sm text-slate-600">
                Page <span className="tabular-nums">{currentPage}</span> of{" "}
                <span className="tabular-nums">{totalPages}</span>
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only">Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((page) => page + 1)}
                >
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only">Next</span>
                </Button>
              </div>
            </nav>
          )}
        </Card>
      </main>
    </div>
  );
};

export default RecentFilesPage;
