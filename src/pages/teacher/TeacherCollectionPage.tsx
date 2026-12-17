import { Link } from "react-router-dom";
import { useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  Archive,
  ArrowUpDown,
  Clock3,
  FileText,
  FolderOpen,
  Grid3x3,
  List,
  Search,
  Share2,
  Star,
} from "lucide-react";
import { ContextMenu } from "@/teacher/components/ContextMenu";
import { RenameDialog } from "@/teacher/components/RenameDialog";
import { toast } from "sonner";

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
  { label: "My Files", path: "/dashboard/my-files", icon: FolderOpen },
  { label: "Shared With Me", path: "/dashboard/shared-with-me", icon: Share2 },
  { label: "Recent Files", path: "/dashboard/recent-files", icon: Clock3 },
  { label: "Favorites", path: "/dashboard/favorites", icon: Star },
  { label: "Archives", path: "/dashboard/archives", icon: Archive },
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
  const [fileLists, setFileLists] = useState(() => ({
    shared: [...sampleFiles.shared],
    favorites: [...sampleFiles.favorites],
    archives: [...sampleFiles.archives],
  }));
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortAscending, setSortAscending] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    file: SampleFile;
  } | null>(null);
  const [selectedFile, setSelectedFile] = useState<SampleFile | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);

  const files =
    page === "dashboard" ? [] : fileLists[page].filter((file) =>
      file.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  const sortedFiles = [...files].sort((a, b) => {
    const comparison =
      sortBy === "detail"
        ? a.detail.localeCompare(b.detail)
        : a.name.localeCompare(b.name);
    return sortAscending ? comparison : -comparison;
  });

  const openContextMenu = (event: MouseEvent, file: SampleFile) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, file });
  };

  const renameSelectedFile = async (newName: string): Promise<boolean> => {
    if (!selectedFile || page === "dashboard") return false;
    setFileLists((lists) => ({
      ...lists,
      [page]: lists[page].map((file) =>
        file.id === selectedFile.id ? { ...file, name: newName } : file,
      ),
    }));
    toast.success("Sample file renamed");
    return true;
  };

  const deleteSelectedFile = (file: SampleFile) => {
    if (page === "dashboard") return;
    if (!window.confirm(`Remove "${file.name}" from this sample list?`)) return;
    setFileLists((lists) => ({
      ...lists,
      [page]: lists[page].filter((item) => item.id !== file.id),
    }));
    toast.success("Sample file removed");
  };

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
        <Card className="min-h-[400px] mx-auto h-[calc(115vh-300px)] gap-0 overflow-hidden py-0">
          <CardHeader className="px-6 pt-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex-1">
                <CardTitle>{pageInfo.title}</CardTitle>
                <CardDescription>{pageInfo.description}</CardDescription>
              </div>
              <div className="flex gap-1 rounded-lg border bg-slate-100 p-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  title="Grid View"
                >
                  <Grid3x3 aria-hidden="true" className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  title="List View"
                >
                  <List aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage>Root</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </CardHeader>

          <CardContent className="px-6 pt-6">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-48 flex-1">
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      placeholder="Search files and folders..."
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="rounded-md border bg-white px-3 py-2 text-sm">
                      <SelectValue placeholder="Sort By" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Sort by Name</SelectItem>
                      <SelectItem value="detail">Sort by Shared By</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortAscending((ascending) => !ascending)}
                    title={`Sort ${sortAscending ? "Descending" : "Ascending"}`}
                  >
                    <ArrowUpDown aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {sortedFiles.length > 0 ? (
                viewMode === "grid" ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {sortedFiles.map((file) => (
                      <Card
                        key={file.id}
                        className="cursor-pointer transition-all hover:shadow-md"
                        onContextMenu={
                          page === "shared"
                            ? (event) => openContextMenu(event, file)
                            : undefined
                        }
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col items-center gap-3 text-center">
                            <FileText
                              aria-hidden="true"
                              className="h-12 w-12 text-blue-500"
                            />
                            <div className="w-full">
                              <h3 className="line-clamp-2 break-words text-sm font-medium">
                                {file.name}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                {file.detail}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-100">
                          <TableHead className="w-12"></TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Shared By</TableHead>
                          <TableHead>Modified</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortedFiles.map((file) => (
                          <TableRow
                            key={file.id}
                            onContextMenu={
                              page === "shared"
                                ? (event) => openContextMenu(event, file)
                                : undefined
                            }
                            className="cursor-context-menu"
                          >
                            <TableCell className="w-12">
                              <FileText
                                aria-hidden="true"
                                className="h-6 w-6 text-blue-500"
                              />
                            </TableCell>
                            <TableCell className="font-medium text-slate-900">
                              {file.name}
                            </TableCell>
                            <TableCell className="text-slate-600">
                              {file.detail}
                            </TableCell>
                            <TableCell className="text-slate-600">
                              {file.modified}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )
              ) : (
                <p className="py-12 text-center text-sm text-slate-500">
                  No matching files found.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      {page === "shared" && contextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setContextMenu(null)}
          />
          <ContextMenu
            visible
            x={contextMenu.x}
            y={contextMenu.y}
            item={{ ...contextMenu.file, type: "file" }}
            onOpen={() => {
              setSelectedFile(contextMenu.file);
              setPreviewOpen(true);
            }}
            onDownload={() =>
              toast.info("Downloads aren't available for sample files.")
            }
            onShare={() =>
              toast.info("Sharing isn't available for sample files.")
            }
            onDetails={() => {
              setSelectedFile(contextMenu.file);
              setDetailsOpen(true);
            }}
            onRename={() => {
              setSelectedFile(contextMenu.file);
              setRenameOpen(true);
            }}
            onDelete={() => deleteSelectedFile(contextMenu.file)}
            onClose={() => setContextMenu(null)}
          />
        </>
      )}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedFile?.name}</DialogTitle>
            <DialogDescription>
              Preview isn't available because this is sample content without a
              connected file service.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>File Details</DialogTitle>
          </DialogHeader>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-medium">Name</dt>
              <dd className="break-all text-right">{selectedFile?.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium">Shared by</dt>
              <dd className="text-right">{selectedFile?.detail}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium">Modified</dt>
              <dd className="text-right">{selectedFile?.modified}</dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>
      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        item={selectedFile ? { ...selectedFile, type: "file" } : null}
        onRename={renameSelectedFile}
      />
    </main>
  );
};

export default TeacherCollectionPage;
