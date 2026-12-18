import React, { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  ArrowUpDown,
  Download,
  FolderOpen,
  Grid3x3,
  List,
  Search,
} from "lucide-react";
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
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
} from "@/components/ui/breadcrumb";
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
import { toast } from "sonner";
import { FileThumbnail } from "@/teacher/components/FileThumbnail";
import { FilePreviewDialog } from "@/teacher/components/FilePreviewDialog";
import { DetailsDialog } from "@/teacher/components/DetailsDialog";
import { RenameDialog } from "@/teacher/components/RenameDialog";
import { FileUploadDialog } from "@/teacher/components/FileUploadDialog";
import { FavoriteButton } from "@/teacher/components/FavoriteButton";
import { ActivityLogDialog } from "@/pages/ActivityLogsPage";
import api from "@/lib/api";
import {
  sharingApi,
  type ShareUser,
  type SharedFolderData,
} from "@/services/sharingApi";
import type { ActivityTarget } from "@/services/activityLogsApi";
import type {
  File as TeacherFile,
  Folder as TeacherFolder,
  RepositoryItem,
} from "@/types/TeacherTypes";

type SharedFile = TeacherFile & {
  preview_url?: string;
  download_url?: string;
};

interface SharedItem {
  id: number;
  type: "file" | "folder";
  data: SharedFile | TeacherFolder;
  permission: "owner" | "viewer" | "editor";
  owner: ShareUser;
  shareId?: number;
}

const apiBaseUrl = "https://api-sfrs.slarenasitsolutions.com/public/api";

const itemName = (item: SharedItem) =>
  item.type === "file"
    ? (item.data as SharedFile).file_name
    : (item.data as TeacherFolder).folder_name;

const fileSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: index === 0 ? 0 : 1,
  }).format(bytes / 1024 ** index)} ${units[index]}`;
};

const SharedWithMePage = () => {
  const [rootItems, setRootItems] = useState<SharedItem[]>([]);
  const [folderStack, setFolderStack] = useState<SharedFolderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"name" | "date" | "size" | "type">("name");
  const [sortAscending, setSortAscending] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    item: SharedItem;
  } | null>(null);
  const [previewFile, setPreviewFile] = useState<SharedFile | null>(null);
  const [detailsItem, setDetailsItem] = useState<RepositoryItem | null>(null);
  const [renameItem, setRenameItem] = useState<RepositoryItem | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [activityTarget, setActivityTarget] = useState<ActivityTarget | null>(null);

  const loadRoot = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await sharingApi.getSharedWithMe();
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to load shared items.");
      }
      setRootItems([
        ...response.data.folders.flatMap((entry) =>
          entry.folder
            ? [{
                id: entry.folder.id!,
                type: "folder" as const,
                data: entry.folder,
                permission: entry.permission,
                owner: entry.owner,
                shareId: entry.share_id,
              }]
            : [],
        ),
        ...response.data.files.flatMap((entry) =>
          entry.file
            ? [{
                id: entry.file.id,
                type: "file" as const,
                data: entry.file as SharedFile,
                permission: entry.permission,
                owner: entry.owner,
                shareId: entry.share_id,
              }]
            : [],
        ),
      ]);
      setFolderStack([]);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load shared items.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoot();
  }, [loadRoot]);

  const currentFolder = folderStack.at(-1);
  const sourceItems = useMemo<SharedItem[]>(
    () =>
      currentFolder
        ? [
            ...currentFolder.folders.map((folder) => ({
              id: folder.id!,
              type: "folder" as const,
              data: folder,
              permission: currentFolder.permission,
              owner: currentFolder.owner,
            })),
            ...currentFolder.files.map((file) => ({
              id: file.id,
              type: "file" as const,
              data: file as SharedFile,
              permission: currentFolder.permission,
              owner: currentFolder.owner,
            })),
          ]
        : rootItems,
    [currentFolder, rootItems],
  );

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sourceItems
      .filter((item) => itemName(item).toLowerCase().includes(term))
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === "name") {
          comparison = itemName(a).localeCompare(itemName(b));
        } else if (sortBy === "date") {
          comparison =
            new Date(a.data.updated_at ?? 0).getTime() -
            new Date(b.data.updated_at ?? 0).getTime();
        } else if (sortBy === "size") {
          comparison =
            (a.type === "file" ? (a.data as SharedFile).file_size : 0) -
            (b.type === "file" ? (b.data as SharedFile).file_size : 0);
        } else {
          comparison = a.type.localeCompare(b.type);
        }
        return sortAscending ? comparison : -comparison;
      });
  }, [search, sortAscending, sortBy, sourceItems]);

  const toRepositoryItem = (item: SharedItem): RepositoryItem => ({
    id: `${item.type}-${item.id}`,
    type: item.type,
    name: itemName(item),
    createdAt: item.data.created_at ?? "",
    updatedAt: item.data.updated_at ?? "",
    fileType: item.type === "file" ? (item.data as SharedFile).file_type : undefined,
    fileSize: item.type === "file" ? (item.data as SharedFile).file_size : undefined,
    itemCount:
      item.type === "folder"
        ? ((item.data as TeacherFolder).files?.length ?? 0) +
          ((item.data as TeacherFolder).children?.length ?? 0)
        : undefined,
    originalData: item.data,
  });

  const updateFavoriteState = (item: SharedItem, isFavorite: boolean) => {
    const updateItem = (candidate: SharedItem): SharedItem =>
      candidate.id === item.id && candidate.type === item.type
        ? {
            ...candidate,
            data: { ...candidate.data, is_favorite: isFavorite },
          }
        : candidate;
    setRootItems((current) => current.map(updateItem));
    setFolderStack((current) =>
      current.map((folder) => ({
        ...folder,
        folders: folder.folders.map((child) =>
          item.type === "folder" && child.id === item.id
            ? { ...child, is_favorite: isFavorite }
            : child,
        ),
        files: folder.files.map((file) =>
          item.type === "file" && file.id === item.id
            ? { ...file, is_favorite: isFavorite }
            : file,
        ),
      })),
    );
  };

  const openFolder = async (folderId: number) => {
    setLoading(true);
    try {
      const response = await sharingApi.getSharedFolder(folderId);
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to open shared folder.");
      }
      setFolderStack((current) => [...current, response.data!]);
    } catch (openError) {
      toast.error(
        openError instanceof Error
          ? openError.message
          : "Failed to open shared folder.",
      );
    } finally {
      setLoading(false);
    }
  };

  const refreshCurrent = async () => {
    if (!currentFolder) {
      await loadRoot();
      return;
    }
    const response = await sharingApi.getSharedFolder(currentFolder.folder.id!);
    if (!response.isSuccess || !response.data) {
      throw new Error(response.message || "Failed to refresh shared folder.");
    }
    setFolderStack((current) => [...current.slice(0, -1), response.data!]);
  };

  const downloadFile = (file: SharedFile) => {
    const link = document.createElement("a");
    link.href =
      file.download_url ?? `${apiBaseUrl}/download/${file.id}`;
    if (!file.download_url) {
      link.target = "_blank";
      link.rel = "noreferrer";
    }
    link.download = file.file_name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const renameSharedItem = async (name: string): Promise<boolean> => {
    if (!renameItem) return false;
    try {
      const response =
        renameItem.type === "file"
          ? await api<{ isSuccess: boolean; message?: string }>(
              `/update/files/${renameItem.originalData.id}`,
              { method: "POST", body: { file_name: name } },
            )
          : await api<{ isSuccess: boolean; message?: string }>(
              `/update/folders/${renameItem.originalData.id}`,
              {
                method: "POST",
                body: {
                  folder_name: name,
                  parent_id: (renameItem.originalData as TeacherFolder).parent_id,
                },
              },
            );
      if (!response.isSuccess) {
        throw new Error(response.message || "Failed to rename shared item.");
      }
      toast.success("Item renamed.");
      await refreshCurrent();
      return true;
    } catch (renameError) {
      toast.error(
        renameError instanceof Error
          ? renameError.message
          : "Failed to rename shared item.",
      );
      return false;
    }
  };

  const uploadToSharedFolder = async (formData: FormData) => {
    try {
      const response = await fetch(`${apiBaseUrl}/file/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          Accept: "application/json",
        },
        body: formData,
      });
      const result = (await response.json()) as {
        isSuccess: boolean;
        message?: string;
      };
      if (!response.ok || !result.isSuccess) {
        throw new Error(result.message || "Failed to upload to shared folder.");
      }
      toast.success(result.message || "File uploaded.");
      await refreshCurrent();
      return true;
    } catch (uploadError) {
      toast.error(
        uploadError instanceof Error
          ? uploadError.message
          : "Failed to upload to shared folder.",
      );
      return false;
    }
  };

  const leaveSharedItem = async (item: SharedItem) => {
    if (item.shareId === undefined) return;
    try {
      const response = await sharingApi.removeShare(item.shareId);
      if (!response.isSuccess) {
        throw new Error(response.message || "Failed to remove shared access.");
      }
      toast.success("You no longer have access to this item.");
      await loadRoot();
    } catch (leaveError) {
      toast.error(
        leaveError instanceof Error
          ? leaveError.message
          : "Failed to remove shared access.",
      );
    }
  };

  const openContextMenu = (event: MouseEvent, item: SharedItem) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, item });
  };

  return (
    <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
      <Card className="mx-auto h-[calc(100vh-7rem)] min-h-[400px] gap-0 overflow-hidden py-0">
        <CardHeader className="px-6 pt-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <CardTitle>Shared With Me</CardTitle>
              <CardDescription>
                Files and folders shared with your account.
              </CardDescription>
            </div>
            {currentFolder && currentFolder.permission !== "viewer" && (
              <Button onClick={() => setUploadDialogOpen(true)}>
                Upload file
              </Button>
            )}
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
                <button
                  type="button"
                  className="text-sm hover:underline"
                  onClick={() => setFolderStack([])}
                >
                  Shared items
                </button>
              </BreadcrumbItem>
              {folderStack.map((folder, index) => (
                <React.Fragment key={folder.folder.id}>
                  <span className="text-slate-400">/</span>
                  <BreadcrumbItem>
                    <button
                      type="button"
                      className="text-sm hover:underline"
                      onClick={() =>
                        setFolderStack((current) => current.slice(0, index + 1))
                      }
                    >
                      {folder.folder.folder_name}
                    </button>
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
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
                  className="pl-10"
                  placeholder="Search files and folders..."
                  aria-label="Search shared files and folders"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Select
                value={sortBy}
                onValueChange={(value) =>
                  setSortBy(value as "name" | "date" | "size" | "type")
                }
              >
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Sort by Name</SelectItem>
                  <SelectItem value="date">Sort by Date</SelectItem>
                  <SelectItem value="size">Sort by Size</SelectItem>
                  <SelectItem value="type">Sort by Type</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Sort ${sortAscending ? "descending" : "ascending"}`}
                onClick={() => setSortAscending((value) => !value)}
              >
                <ArrowUpDown aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>
            {loading ? (
              <p role="status" className="py-12 text-center text-sm text-slate-500">
                Loading shared items...
              </p>
            ) : error ? (
              <div className="space-y-3 py-12 text-center">
                <p role="alert" className="text-sm text-red-600">{error}</p>
                <Button variant="outline" onClick={() => void loadRoot()}>
                  Try again
                </Button>
              </div>
            ) : items.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                {search ? "No matching shared items." : "Nothing has been shared with you yet."}
              </p>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {items.map((item) => (
                  <Card
                    key={`${item.type}-${item.id}`}
                    className="group relative cursor-pointer transition-shadow hover:shadow-md"
                    onClick={() => {
                      if (item.type === "file") {
                        setPreviewFile(item.data as SharedFile);
                      } else {
                        void openFolder(item.id);
                      }
                    }}
                    onContextMenu={(event) => openContextMenu(event, item)}
                    onDoubleClick={() => {
                      if (item.type === "folder") void openFolder(item.id);
                    }}
                  >
                    <FavoriteButton
                      type={item.type}
                      itemId={item.id}
                      isFavorite={item.data.is_favorite ?? false}
                      onChange={(value) => updateFavoriteState(item, value)}
                      className="absolute right-2 top-2 z-10"
                    />
                    <CardContent className="p-4">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex aspect-[4/3] w-full items-center justify-center">
                          {item.type === "file" ? (
                            <FileThumbnail
                              file={item.data}
                              className="h-12 w-12"
                              imageClassName="h-full w-full"
                            />
                          ) : (
                            <FolderOpen className="h-12 w-12 text-amber-500" />
                          )}
                        </div>
                        <div className="w-full">
                          <h3 className="line-clamp-2 break-words text-sm font-medium">
                            {itemName(item)}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.type === "file"
                              ? fileSize((item.data as SharedFile).file_size)
                              : `${(item.data as TeacherFolder).files?.length ?? 0} files`}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.permission} · {item.owner.full_name}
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
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Shared by</TableHead>
                      <TableHead>Permission</TableHead>
                      <TableHead>Modified</TableHead>
                      <TableHead className="w-12">Favorite</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow
                        key={`${item.type}-${item.id}`}
                        className="cursor-pointer"
                        onClick={() => {
                          if (item.type === "file") {
                            setPreviewFile(item.data as SharedFile);
                          } else {
                            void openFolder(item.id);
                          }
                        }}
                        onContextMenu={(event) => openContextMenu(event, item)}
                      >
                        <TableCell className="font-medium">{itemName(item)}</TableCell>
                        <TableCell className="capitalize">{item.type}</TableCell>
                        <TableCell>{item.owner.full_name}</TableCell>
                        <TableCell className="capitalize">{item.permission}</TableCell>
                        <TableCell>
                          {item.data.updated_at
                            ? new Date(item.data.updated_at).toLocaleDateString()
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <FavoriteButton
                            type={item.type}
                            itemId={item.id}
                            isFavorite={item.data.is_favorite ?? false}
                            onChange={(value) => updateFavoriteState(item, value)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
            onClick={() => setContextMenu(null)}
          />
          <div
            className="fixed z-50 min-w-[180px] rounded-lg border bg-white py-1 shadow-lg"
            style={{
              left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 200)),
              top: Math.max(8, Math.min(contextMenu.y, window.innerHeight - 240)),
            }}
          >
            {contextMenu.item.type === "folder" ? (
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100"
                onClick={() => {
                  void openFolder(contextMenu.item.id);
                  setContextMenu(null);
                }}
              >
                Open folder
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => {
                    setPreviewFile(contextMenu.item.data as SharedFile);
                    setContextMenu(null);
                  }}
                >
                  Open preview
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => {
                    downloadFile(contextMenu.item.data as SharedFile);
                    setContextMenu(null);
                  }}
                >
                  <Download className="h-4 w-4" /> Download
                </button>
              </>
            )}
            <button
              type="button"
              className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100"
              onClick={() => {
                setDetailsItem(toRepositoryItem(contextMenu.item));
                setContextMenu(null);
              }}
            >
              Details
            </button>
            <button
              type="button"
              className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100"
              onClick={() => {
                setActivityTarget({
                  type: contextMenu.item.type,
                  id: contextMenu.item.id,
                  name: itemName(contextMenu.item),
                });
                setContextMenu(null);
              }}
            >
              Activity history
            </button>
            {contextMenu.item.permission !== "viewer" && (
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100"
                onClick={() => {
                  setRenameItem(toRepositoryItem(contextMenu.item));
                  setContextMenu(null);
                }}
              >
                Rename
              </button>
            )}
            {contextMenu.item.shareId !== undefined && (
              <button
                type="button"
                className="w-full border-t px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={() => {
                  void leaveSharedItem(contextMenu.item);
                  setContextMenu(null);
                }}
              >
                Leave shared item
              </button>
            )}
          </div>
        </>
      )}
      <FilePreviewDialog
        open={previewFile !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewFile(null);
        }}
        file={previewFile}
        previewUrl={previewFile?.preview_url}
        onDownload={(file) => downloadFile(file as SharedFile)}
        onRename={() => undefined}
        allowRename={false}
      />
      <DetailsDialog
        open={detailsItem !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsItem(null);
        }}
        item={detailsItem}
      />
      <ActivityLogDialog
        open={activityTarget !== null}
        onOpenChange={(open) => {
          if (!open) setActivityTarget(null);
        }}
        target={activityTarget}
      />
      <RenameDialog
        open={renameItem !== null}
        onOpenChange={(open) => {
          if (!open) setRenameItem(null);
        }}
        item={renameItem}
        onRename={renameSharedItem}
      />
      <FileUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onUploadSuccess={uploadToSharedFolder}
        selectedFolderId={currentFolder?.folder.id}
        folders={currentFolder ? [{
          id: currentFolder.folder.id,
          folder_name: currentFolder.folder.folder_name,
        }] : []}
        hideFolderSelection
      />
    </main>
  );
};

export default SharedWithMePage;

