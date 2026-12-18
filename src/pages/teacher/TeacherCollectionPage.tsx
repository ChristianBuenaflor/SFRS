import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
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
  ChevronLeft,
  ChevronRight,
  Download,
  Clock3,
  FileText,
  FolderOpen,
  Grid3x3,
  List,
  Search,
  RotateCcw,
  Share2,
  Star,
  Info,
} from "lucide-react";
import { ContextMenu } from "@/teacher/components/ContextMenu";
import { RenameDialog } from "@/teacher/components/RenameDialog";
import { FileThumbnail } from "@/teacher/components/FileThumbnail";
import { FilePreviewDialog } from "@/teacher/components/FilePreviewDialog";
import { DetailsDialog } from "@/teacher/components/DetailsDialog";
import SharedWithMePage from "@/pages/teacher/SharedWithMePage";
import FavoritesPage from "@/pages/teacher/FavoritesPage";
import { FavoriteButton } from "@/teacher/components/FavoriteButton";
import { ActivityLogDialog } from "@/pages/ActivityLogsPage";
import type { ActivityTarget } from "@/services/activityLogsApi";
import { toast } from "sonner";
import api from "@/lib/api";
import type {
  File as TeacherFile,
  Folder as TeacherFolder,
  RepositoryItem,
} from "@/types/TeacherTypes";

type TeacherPage = "dashboard" | "shared" | "favorites" | "archives";
type NonArchiveTeacherPage = Exclude<TeacherPage, "archives">;

interface SampleFile {
  id: string;
  name: string;
  detail: string;
  modified: string;
}

interface ArchiveFileRecord extends TeacherFile {
  archived_at: string | null;
  days_left: number | null;
  restore_until?: string | null;
}

interface ArchiveFolderRecord extends TeacherFolder {
  archived_at: string | null;
  days_left: number | null;
  restore_until?: string | null;
}

interface ArchiveResponse {
  isSuccess: boolean;
  message?: string;
  data?: {
    retention_days: number;
    folders: ArchiveFolderRecord[];
    files: ArchiveFileRecord[];
  };
}

interface ArchiveFileItem {
  id: number;
  type: "file";
  archivedAt: string | null;
  daysLeft: number | null;
  data: ArchiveFileRecord;
}

interface ArchiveFolderItem {
  id: number;
  type: "folder";
  archivedAt: string | null;
  daysLeft: number | null;
  data: ArchiveFolderRecord;
}

type ArchiveItem = ArchiveFileItem | ArchiveFolderItem;

const formatFileSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: unitIndex === 0 ? 0 : 1,
  }).format(bytes / 1024 ** unitIndex)} ${units[unitIndex]}`;
};

const TeacherArchivePage = () => {
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [retentionDays, setRetentionDays] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "date" | "size" | "type">("name");
  const [sortAscending, setSortAscending] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    item: ArchiveItem;
  } | null>(null);
  const [previewFile, setPreviewFile] = useState<TeacherFile | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<RepositoryItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [activityTarget, setActivityTarget] = useState<ActivityTarget | null>(null);

  const updateFavoriteState = (item: ArchiveItem, isFavorite: boolean) => {
    setItems((current) =>
      current.map((candidate) => {
        if (candidate.id !== item.id || candidate.type !== item.type) {
          return candidate;
        }
        return candidate.type === "file"
          ? {
              ...candidate,
              data: { ...candidate.data, is_favorite: isFavorite },
            }
          : {
              ...candidate,
              data: { ...candidate.data, is_favorite: isFavorite },
            };
      }),
    );
  };

  const loadArchive = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api<ArchiveResponse>("/archive");
      const data = response.data;
      if (
        !response.isSuccess ||
        !data ||
        !Array.isArray(data.files) ||
        !Array.isArray(data.folders)
      ) {
        throw new Error(response.message || "Invalid archive response");
      }

      setRetentionDays(data.retention_days);
      setItems(
        [
          ...data.folders.map((folder) => ({
            id: folder.id!,
            type: "folder" as const,
            archivedAt: folder.archived_at,
            daysLeft: folder.days_left,
            data: folder,
          })),
          ...data.files.map((file) => ({
            id: file.id,
            type: "file" as const,
            archivedAt: file.archived_at,
            daysLeft: file.days_left,
            data: file,
          })),
        ].sort(
          (a, b) =>
            new Date(b.archivedAt ?? 0).getTime() -
            new Date(a.archivedAt ?? 0).getTime(),
        ),
      );
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load archived items.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArchive();
  }, [loadArchive]);

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return items
      .filter((item) =>
        !term ||
        (item.type === "file" ? item.data.file_name : item.data.folder_name)
          .toLowerCase()
          .includes(term),
      )
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === "name") {
          const aName = a.type === "file" ? a.data.file_name : a.data.folder_name;
          const bName = b.type === "file" ? b.data.file_name : b.data.folder_name;
          comparison = aName.localeCompare(bName);
        } else if (sortBy === "date") {
          comparison =
            new Date(a.archivedAt ?? 0).getTime() -
            new Date(b.archivedAt ?? 0).getTime();
        } else if (sortBy === "size") {
          comparison =
            (a.type === "file" ? a.data.file_size : 0) -
            (b.type === "file" ? b.data.file_size : 0);
        } else {
          comparison = a.type.localeCompare(b.type);
        }
        return sortAscending ? comparison : -comparison;
      });
  }, [items, searchTerm, sortBy, sortAscending]);
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const visibleItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const getItemName = (item: ArchiveItem) =>
    item.type === "file" ? item.data.file_name : item.data.folder_name;

  const toRepositoryItem = (item: ArchiveItem): RepositoryItem => ({
    id: `${item.type}-${item.id}`,
    type: item.type,
    name: getItemName(item),
    createdAt: item.data.created_at ?? "",
    updatedAt: item.data.updated_at ?? item.archivedAt ?? "",
    itemCount:
      item.type === "folder"
        ? (item.data.files?.length ?? 0) +
          (item.data.children?.length ?? 0)
        : undefined,
    fileType: item.type === "file" ? item.data.file_type : undefined,
    fileSize: item.type === "file" ? item.data.file_size : undefined,
    originalData: item.data,
  });

  const openPreview = (item: ArchiveItem) => {
    if (item.type !== "file") return;
    setPreviewFile(item.data);
    setPreviewOpen(true);
  };

  const downloadFile = async (item: ArchiveItem) => {
    if (item.type !== "file") return;
    try {
      const response = await fetch(
        `https://api-sfrs.slarenasitsolutions.com/public/api/download/${item.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } },
      );
      if (!response.ok) throw new Error("Failed to download file.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = item.data.file_name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Download started");
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error
          ? downloadError.message
          : "Failed to download file.",
      );
    }
  };

  const openDetails = (item: ArchiveItem) => {
    setDetailsItem(toRepositoryItem(item));
    setDetailsOpen(true);
  };

  const openContextMenu = (event: MouseEvent, item: ArchiveItem) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, item });
  };

  const restoreItem = async (item: ArchiveItem) => {
    const itemKey = `${item.type}-${item.id}`;
    setRestoringId(itemKey);
    try {
      const collection = item.type === "file" ? "files" : "folders";
      const response = await api<{ isSuccess: boolean; message?: string }>(
        `/${collection}/${item.id}/restore`,
        { method: "POST" },
      );
      if (!response.isSuccess) {
        throw new Error(response.message || `Failed to restore ${item.type}.`);
      }
      toast.success(response.message || `${item.type} restored successfully.`);
      await loadArchive();
    } catch (restoreError) {
      toast.error(
        restoreError instanceof Error
          ? restoreError.message
          : `Failed to restore ${item.type}.`,
      );
    } finally {
      setRestoringId(null);
    }
  };

  const formatArchivedDate = (value: string | null) => {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
  };

  const closeContextMenu = () => setContextMenu(null);

  return (
    <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
      <Card className="mx-auto h-[calc(100vh-7rem)] min-h-[400px] gap-0 overflow-hidden py-0">
        <CardHeader className="px-6 pt-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex-1">
              <CardTitle>Archives</CardTitle>
              <CardDescription>
                {retentionDays === null
                  ? "Archived files and folders."
                  : `Restore items within ${retentionDays} days.`}
              </CardDescription>
            </div>
            <div className="flex gap-1 rounded-lg border bg-slate-100 p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
              >
                <Grid3x3 aria-hidden="true" className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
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
        <CardContent className="h-full overflow-y-auto px-6 pt-6">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-48 flex-1">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <Input
                  placeholder="Search files and folders..."
                  value={searchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                  aria-label="Search archived files and folders"
                />
              </div>
              <div className="flex gap-2">
                <Select
                  value={sortBy}
                  onValueChange={(value) => {
                    setSortBy(value as "name" | "date" | "size" | "type");
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Sort by Name</SelectItem>
                    <SelectItem value="date">Sort by Archived Date</SelectItem>
                    <SelectItem value="size">Sort by Size</SelectItem>
                    <SelectItem value="type">Sort by Type</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Sort ${sortAscending ? "descending" : "ascending"}`}
                  onClick={() => setSortAscending((ascending) => !ascending)}
                >
                  <ArrowUpDown aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
            </div>

          {loading ? (
            <p role="status" className="py-8 text-center text-sm text-slate-500">
              Loading archives...
            </p>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
              <Button variant="outline" onClick={() => void loadArchive()}>
                Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No archived files or folders.
            </p>
          ) : filteredItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No matching archived items.
            </p>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {visibleItems.map((item) => {
                const itemName = getItemName(item);
                return (
                  <Card
                    key={`${item.type}-${item.id}`}
                    className="group relative cursor-pointer transition-all hover:shadow-md"
                    onClick={() => openPreview(item)}
                    onContextMenu={(event) => openContextMenu(event, item)}
                  >
                    {item.data.id !== null && (
                      <FavoriteButton
                        type={item.type}
                        itemId={item.data.id}
                        isFavorite={item.data.is_favorite ?? false}
                        onChange={(value) => updateFavoriteState(item, value)}
                        className="absolute right-2 top-2 z-10"
                      />
                    )}
                    <CardContent className="p-4">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex aspect-[4/3] w-full items-center justify-center">
                          {item.type === "folder" ? (
                            <FolderOpen className="h-12 w-12 text-amber-500" />
                          ) : (
                            <FileThumbnail
                              file={item.data}
                              className="h-12 w-12"
                              imageClassName="h-full w-full"
                            />
                          )}
                        </div>
                        <div className="w-full">
                          <h3 className="line-clamp-2 break-words text-sm font-medium">
                            {itemName}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.type === "file"
                              ? formatFileSize(item.data.file_size)
                              : `${item.data.files?.length ?? 0} files`}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Archived</TableHead>
                    <TableHead>Restore period</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleItems.map((item) => {
                    const itemKey = `${item.type}-${item.id}`;
                    const expired =
                      item.daysLeft === null || item.daysLeft <= 0;
                    const itemName = getItemName(item);
                    return (
                      <TableRow
                        key={itemKey}
                        className="cursor-pointer"
                        onClick={() => openPreview(item)}
                        onContextMenu={(event) => openContextMenu(event, item)}
                      >
                        <TableCell className="font-medium">
                          <span className="flex items-center gap-2">
                            {item.type === "folder" ? (
                              <FolderOpen aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-500" />
                            ) : (
                              <FileThumbnail
                                file={item.data}
                                className="h-6 w-6"
                              />
                            )}
                            <span className="break-all">{itemName}</span>
                          </span>
                        </TableCell>
                        <TableCell className="capitalize">{item.type}</TableCell>
                        <TableCell>
                          {formatArchivedDate(item.archivedAt)}
                        </TableCell>
                        <TableCell>
                          {expired
                            ? "Restore period ended"
                            : `${item.daysLeft} days left`}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {item.data.id !== null && (
                              <FavoriteButton
                                type={item.type}
                                itemId={item.data.id}
                                isFavorite={item.data.is_favorite ?? false}
                                onChange={(value) => updateFavoriteState(item, value)}
                              />
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={expired || restoringId === itemKey}
                              onClick={() => void restoreItem(item)}
                              onClickCapture={(event) => event.stopPropagation()}
                            >
                              <RotateCcw aria-hidden="true" className="mr-2 h-4 w-4" />
                              {restoringId === itemKey ? "Restoring..." : "Restore"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">Items per page:</span>
                <select
                  aria-label="Items per page"
                  value={itemsPerPage}
                  onChange={(event) => {
                    setItemsPerPage(Number(event.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded border px-2 py-1 text-sm"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </Button>
                <span className="text-sm text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((page) => page + 1)}
                >
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
          </div>
        </CardContent>
      </Card>

      {contextMenu && (
        <>
          <button
            type="button"
            aria-label="Close item menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={closeContextMenu}
          />
          <div
            className="fixed z-50 min-w-[180px] rounded-lg border bg-white py-1 shadow-lg"
            style={{
              left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 200)),
              top: Math.max(8, Math.min(contextMenu.y, window.innerHeight - 240)),
            }}
          >
            {contextMenu.item.type === "file" && (
              <>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => {
                    openPreview(contextMenu.item);
                    closeContextMenu();
                  }}
                >
                  <FileText className="h-4 w-4" /> Open Preview
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => {
                    void downloadFile(contextMenu.item);
                    closeContextMenu();
                  }}
                >
                  <Download className="h-4 w-4" /> Download
                </button>
              </>
            )}
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100"
              onClick={() => {
                openDetails(contextMenu.item);
                closeContextMenu();
              }}
            >
              <Info className="h-4 w-4" /> Details
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100"
              onClick={() => {
                setActivityTarget({
                  type: contextMenu.item.type,
                  id: contextMenu.item.id,
                  name: getItemName(contextMenu.item),
                });
                closeContextMenu();
              }}
            >
              <Clock3 className="h-4 w-4" /> Activity history
            </button>
            <button
              type="button"
              disabled={
                contextMenu.item.daysLeft === null ||
                contextMenu.item.daysLeft <= 0 ||
                restoringId ===
                  `${contextMenu.item.type}-${contextMenu.item.id}`
              }
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 disabled:opacity-50"
              onClick={() => {
                void restoreItem(contextMenu.item);
                closeContextMenu();
              }}
            >
              <RotateCcw className="h-4 w-4" /> Restore
            </button>
          </div>
        </>
      )}
      <FilePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        file={previewFile}
        onDownload={(file) => void downloadFile({
          id: file.id,
          type: "file",
          archivedAt: null,
          daysLeft: null,
          data: file as ArchiveFileRecord,
        })}
        onRename={() => toast.info("Archived items cannot be renamed here.")}
        allowRename={false}
      />
      <DetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        item={detailsItem}
      />
      <ActivityLogDialog
        open={activityTarget !== null}
        onOpenChange={(open) => {
          if (!open) setActivityTarget(null);
        }}
        target={activityTarget}
      />
    </main>
  );
};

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

const TeacherCollectionContent = ({ page }: { page: NonArchiveTeacherPage }) => {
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

const TeacherCollectionPage = ({ page }: { page: TeacherPage }) =>
  page === "archives" ? (
    <TeacherArchivePage />
  ) : page === "shared" ? (
    <SharedWithMePage />
  ) : page === "favorites" ? (
    <FavoritesPage />
  ) : (
    <TeacherCollectionContent page={page} />
  );

export default TeacherCollectionPage;
