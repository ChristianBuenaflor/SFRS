import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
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
  BreadcrumbPage,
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
import { FileThumbnail } from "@/teacher/components/FileThumbnail";
import { FilePreviewDialog } from "@/teacher/components/FilePreviewDialog";
import { FavoriteButton } from "@/teacher/components/FavoriteButton";
import { favoritesApi, type FavoriteEntry } from "@/services/favoritesApi";
import type { SharedFolderData } from "@/services/sharingApi";
import api from "@/lib/api";
import { toast } from "sonner";
import type {
  File as TeacherFile,
  Folder as TeacherFolder,
} from "@/types/TeacherTypes";

type FavoriteFile = TeacherFile & {
  preview_url?: string;
  download_url?: string;
};

interface FavoriteItem {
  id: number;
  type: "file" | "folder";
  data: FavoriteFile | TeacherFolder;
  ownerName: string;
}

const itemName = (item: FavoriteItem) =>
  item.type === "file"
    ? (item.data as FavoriteFile).file_name
    : (item.data as TeacherFolder).folder_name;

const FavoritesPage = () => {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [folderStack, setFolderStack] = useState<SharedFolderData[]>([]);
  const [previewFile, setPreviewFile] = useState<FavoriteFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "date" | "type">("name");
  const [sortAscending, setSortAscending] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await favoritesApi.getFavorites();
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to load favorites.");
      }
      setFavorites([
        ...response.data.folders.flatMap((entry: FavoriteEntry<TeacherFolder>) =>
          entry.folder?.id == null
            ? []
            : [{
                id: entry.folder.id,
                type: "folder" as const,
                data: entry.folder,
                ownerName: entry.owner?.full_name ?? "Unknown owner",
              }],
        ),
        ...response.data.files.flatMap((entry: FavoriteEntry<FavoriteFile>) =>
          entry.file
            ? [{
                id: entry.file.id,
                type: "file" as const,
                data: entry.file,
                ownerName: entry.owner?.full_name ?? "Unknown owner",
              }]
            : [],
        ),
      ]);
      setFolderStack([]);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load favorites.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const currentFolder = folderStack.at(-1);
  const sourceItems = useMemo<FavoriteItem[]>(
    () =>
      currentFolder
        ? [
            ...currentFolder.folders.map((folder) => ({
              id: folder.id!,
              type: "folder" as const,
              data: folder,
              ownerName: currentFolder.owner.full_name,
            })),
            ...currentFolder.files.map((file) => ({
              id: file.id,
              type: "file" as const,
              data: file as FavoriteFile,
              ownerName: currentFolder.owner.full_name,
            })),
          ]
        : favorites,
    [currentFolder, favorites],
  );

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sourceItems
      .filter((item) => itemName(item).toLowerCase().includes(term))
      .sort((a, b) => {
        const comparison =
          sortBy === "name"
            ? itemName(a).localeCompare(itemName(b))
            : sortBy === "type"
              ? a.type.localeCompare(b.type)
              : new Date(a.data.updated_at ?? 0).getTime() -
                new Date(b.data.updated_at ?? 0).getTime();
        return sortAscending ? comparison : -comparison;
      });
  }, [search, sortAscending, sortBy, sourceItems]);

  const openFolder = async (folderId: number) => {
    setLoading(true);
    try {
      const response = await api<{
        isSuccess: boolean;
        message?: string;
        data?: SharedFolderData;
      }>(`/shared/folders/${folderId}`);
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to open folder.");
      }
      setFolderStack((current) => [...current, response.data!]);
    } catch (openError) {
      toast.error(
        openError instanceof Error ? openError.message : "Failed to open folder.",
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = async (file: FavoriteFile) => {
    try {
      const url =
        file.download_url ??
        `https://api-sfrs.slarenasitsolutions.com/public/api/download/${file.id}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!response.ok) throw new Error("Failed to download file.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = file.file_name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error
          ? downloadError.message
          : "Failed to download file.",
      );
    }
  };

  const updateFavorite = (item: FavoriteItem, isFavorite: boolean) => {
    setFavorites((current) =>
      isFavorite
        ? current.some(
            (favorite) =>
              favorite.id === item.id && favorite.type === item.type,
          )
          ? current.map((favorite) =>
              favorite.id === item.id && favorite.type === item.type
                ? { ...favorite, data: { ...favorite.data, is_favorite: true } }
                : favorite,
            )
          : [...current, { ...item, data: { ...item.data, is_favorite: true } }]
        : current.filter(
            (favorite) =>
              !(favorite.id === item.id && favorite.type === item.type),
          ),
    );
  };

  return (
    <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
      <Card className="mx-auto h-[calc(100vh-7rem)] min-h-[400px] gap-0 overflow-hidden py-0">
        <CardHeader className="px-6 pt-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <CardTitle>Favorites</CardTitle>
              <CardDescription>
                Your starred files and folders.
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
                <button
                  type="button"
                  className="text-sm hover:underline"
                  onClick={() => setFolderStack([])}
                >
                  Favorites
                </button>
              </BreadcrumbItem>
              {folderStack.map((folder, index) => (
                <BreadcrumbItem key={folder.folder.id}>
                  <BreadcrumbPage>
                    <button
                      type="button"
                      className="hover:underline"
                      onClick={() =>
                        setFolderStack((current) =>
                          current.slice(0, index + 1),
                        )
                      }
                    >
                      {folder.folder.folder_name}
                    </button>
                  </BreadcrumbPage>
                </BreadcrumbItem>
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
                  placeholder="Search favorites..."
                  aria-label="Search favorites"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Select
                value={sortBy}
                onValueChange={(value) =>
                  setSortBy(value as "name" | "date" | "type")
                }
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Sort by Name</SelectItem>
                  <SelectItem value="date">Sort by Modified</SelectItem>
                  <SelectItem value="type">Sort by Type</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Sort ${sortAscending ? "descending" : "ascending"}`}
                onClick={() => setSortAscending((current) => !current)}
              >
                <ArrowUpDown aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>
            {loading ? (
              <p role="status" className="py-12 text-center text-sm text-slate-500">
                Loading favorites...
              </p>
            ) : error ? (
              <div className="space-y-3 py-12 text-center">
                <p role="alert" className="text-sm text-red-600">{error}</p>
                <Button variant="outline" onClick={() => void loadFavorites()}>
                  Try again
                </Button>
              </div>
            ) : items.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                {search ? "No matching favorites." : "You have no favorites yet."}
              </p>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {items.map((item) => (
                  <Card
                    key={`${item.type}-${item.id}`}
                    className="group relative cursor-pointer transition-shadow hover:shadow-md"
                    onClick={() => {
                      if (item.type === "folder") void openFolder(item.id);
                      else setPreviewFile(item.data as FavoriteFile);
                    }}
                  >
                    <FavoriteButton
                      type={item.type}
                      itemId={item.id}
                      isFavorite={item.data.is_favorite ?? true}
                      onChange={(value) => updateFavorite(item, value)}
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
                            {item.ownerName}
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
                      <TableHead>Owner</TableHead>
                      <TableHead>Modified</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow
                        key={`${item.type}-${item.id}`}
                        className="cursor-pointer"
                        onClick={() => {
                          if (item.type === "folder") void openFolder(item.id);
                          else setPreviewFile(item.data as FavoriteFile);
                        }}
                      >
                        <TableCell className="font-medium">{itemName(item)}</TableCell>
                        <TableCell className="capitalize">{item.type}</TableCell>
                        <TableCell>{item.ownerName}</TableCell>
                        <TableCell>
                          {item.data.updated_at
                            ? new Date(item.data.updated_at).toLocaleDateString()
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <FavoriteButton
                            type={item.type}
                            itemId={item.id}
                            isFavorite={item.data.is_favorite ?? true}
                            onChange={(value) => updateFavorite(item, value)}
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
      <FilePreviewDialog
        open={previewFile !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewFile(null);
        }}
        file={previewFile}
        previewUrl={previewFile?.preview_url}
        onDownload={(file) => void downloadFile(file as FavoriteFile)}
        onRename={() => undefined}
        allowRename={false}
      />
    </main>
  );
};

export default FavoritesPage;
