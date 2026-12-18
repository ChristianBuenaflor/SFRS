// components/TeacherDashboard.tsx
import type {
  User,
  Folder,
  File,
  FolderWithId,
  ContextMenuState,
  RepositoryItem,
  RepositoryResponse,
  PaginationState,
  ApiResponse,
} from "@/types/TeacherTypes";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FileUploadDialog } from "../../teacher/components/FileUploadDialog";
import { CreateFolderDialog } from "../../teacher/components/CreateFolderDialog";
import { FilePreviewDialog } from "../../teacher/components/FilePreviewDialog";
import { RenameDialog } from "../../teacher/components/RenameDialog";
import { DetailsDialog } from "../../teacher/components/DetailsDialog";
import { ContextMenu } from "../../teacher/components/ContextMenu";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FileThumbnail } from "../../teacher/components/FileThumbnail";
import { FavoriteButton } from "@/teacher/components/FavoriteButton";
import { ActivityLogDialog } from "@/pages/ActivityLogsPage";
import type { ActivityTarget } from "@/services/activityLogsApi";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { toast } from "sonner";
import {
  FileText,
  Upload,
  LogOut,
  Loader2,
  FolderPlus,
  Folder as FolderIcon,
  Home,
  ChevronRight,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Grid3x3,
  List,
  Search,
  ArrowUpDown,
  Plus,
} from "lucide-react";
import { getDefaultFileView, setDefaultFileView } from "@/lib/userPreferences";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import api from "@/lib/api";
import { sharingApi, type FileShare } from "@/services/sharingApi";

const TeacherDashboardPage: React.FC<{ embedded?: boolean }> = ({
  embedded = false,
}) => {
  const navigate = useNavigate();
  const user: User = JSON.parse(localStorage.getItem("user") || "{}");
  const containerRef = useRef<HTMLDivElement>(null);

  const [repository, setRepository] = useState<{
    folders: Folder[];
    files: File[];
  }>({ folders: [], files: [] });
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [uploadDialogOpen, setUploadDialogOpen] = useState<boolean>(false);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] =
    useState<boolean>(false);
  const [allFolders, setAllFolders] = useState<FolderWithId[]>([]);

  // New states for enhanced functionality
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewDialogOpen, setPreviewDialogOpen] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    item: null,
  });
  const [renameDialogOpen, setRenameDialogOpen] = useState<boolean>(false);
  const [itemToRename, setItemToRename] = useState<RepositoryItem | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState<boolean>(false);
  const [itemWithDetails, setItemWithDetails] = useState<RepositoryItem | null>(null);
  const [activityTarget, setActivityTarget] = useState<ActivityTarget | null>(null);
  const [itemToArchive, setItemToArchive] = useState<RepositoryItem | null>(null);
  const [itemToMove, setItemToMove] = useState<RepositoryItem | null>(null);
  const [moveDestinationId, setMoveDestinationId] = useState("");
  const [draggedItem, setDraggedItem] = useState<RepositoryItem | null>(null);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<number | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    currentPage: 1,
    itemsPerPage: 20,
    totalItems: 0,
  });
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [isUploadingFromDrop, setIsUploadingFromDrop] =
    useState<boolean>(false);
  const [dropUploadBatch, setDropUploadBatch] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">(getDefaultFileView);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<"name" | "date" | "size" | "type">(
    "name",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [floatingMenuOpen, setFloatingMenuOpen] = useState<boolean>(false);
  const [itemToShare, setItemToShare] = useState<RepositoryItem | null>(null);
  const [shareDialogOpen, setShareDialogOpen] = useState<boolean>(false);
  const [shareEmail, setShareEmail] = useState("");
  const [sharePermission, setSharePermission] = useState<"viewer" | "editor">("viewer");
  const [itemShares, setItemShares] = useState<FileShare[]>([]);
  const [isLoadingShares, setIsLoadingShares] = useState(false);
  const [isSavingShare, setIsSavingShare] = useState(false);
  const [processingShareId, setProcessingShareId] = useState<number | null>(null);
  const [emptySpaceContextMenu, setEmptySpaceContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
  }>({ visible: false, x: 0, y: 0 });

  // API functions using your imported api function
  const repositoryApi = {
    async getMyRepository(): Promise<RepositoryResponse> {
      return await api("/my-repository");
    },

    async createFolder(folderData: {
      folder_name: string;
      parent_id?: number | null;
    }): Promise<ApiResponse> {
      return await api("/create/folders", {
        method: "POST",
        body: folderData,
      });
    },

    async uploadFile(
      formData: FormData,
      onProgress?: (progress: number) => void,
      signal?: AbortSignal,
    ): Promise<ApiResponse> {
      const token = localStorage.getItem("token");
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        if (signal?.aborted) {
          reject(new Error("Upload cancelled"));
          return;
        }

        const abortUpload = () => xhr.abort();
        signal?.addEventListener("abort", abortUpload, { once: true });
        xhr.addEventListener(
          "loadend",
          () => signal?.removeEventListener("abort", abortUpload),
          { once: true },
        );

        // Track upload progress
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            onProgress?.(progress);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error("Failed to parse response"));
            }
          } else {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error("Upload failed"));
        });

        xhr.addEventListener("abort", () => {
          reject(new Error("Upload cancelled"));
        });

        xhr.open(
          "POST",
          "https://api-sfrs.slarenasitsolutions.com/public/api/file/upload",
        );
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.send(formData);
      });
    },

    async cancelUpload(uploadId: string): Promise<ApiResponse> {
      return await api(`/file/upload/${encodeURIComponent(uploadId)}/cancel`, {
        method: "POST",
      });
    },

    async updateFolder(
      folderId: number,
      folderData: { folder_name: string; parent_id?: number | null },
    ): Promise<ApiResponse> {
      return await api(`/update/folders/${folderId}`, {
        method: "POST",
        body: folderData,
      });
    },

    async updateFile(
      fileId: number,
      fileData: { file_name: string },
    ): Promise<ApiResponse> {
      return await api(`/update/files/${fileId}`, {
        method: "POST",
        body: fileData,
      });
    },

    async moveFile(
      fileId: number,
      folderId: number | null,
    ): Promise<ApiResponse> {
      return await api(`/files/${fileId}/move`, {
        method: "POST",
        body: { folder_id: folderId },
      });
    },

    async moveFolder(
      folderId: number,
      parentId: number | null,
    ): Promise<ApiResponse> {
      return await api(`/folders/${folderId}/move`, {
        method: "POST",
        body: { parent_id: parentId },
      });
    },

    async deleteFolder(folderId: number): Promise<ApiResponse> {
      return await api(`/folders/${folderId}`, {
        method: "DELETE",
      });
    },

    async deleteFile(fileId: number): Promise<ApiResponse> {
      return await api(`/files/${fileId}`, {
        method: "DELETE",
      });
    },

    async archiveFolder(folderId: number): Promise<ApiResponse> {
      return await api(`/folders/${folderId}/archive`, {
        method: "POST",
      });
    },

    async archiveFile(fileId: number): Promise<ApiResponse> {
      return await api(`/files/${fileId}/archive`, {
        method: "POST",
      });
    },

    async downloadFile(fileId: number): Promise<void> {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `https://api-sfrs.slarenasitsolutions.com/public/api/download/${fileId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        let errorMsg = "Failed to download file.";
        try {
          const errorData = await response.json();
          errorMsg = errorData.message || errorMsg;
        } catch {
          // ignore parsing error for non-JSON
        }
        throw new Error(errorMsg);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      // Get filename from response headers or use a default
      const contentDisposition = response.headers.get("content-disposition");
      let filename = "downloaded_file";
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    },
  };

  // Helper to flatten nested folders for dropdown
  const flattenFolders = (
    folders: Folder[] | undefined,
    result: FolderWithId[] = [],
  ): FolderWithId[] => {
    if (!folders || !Array.isArray(folders)) {
      return result;
    }

    folders.forEach((folder) => {
      if (folder.id !== null) {
        const folderWithId: FolderWithId = {
          ...folder,
          id: folder.id,
        };
        result.push(folderWithId);
      }
      if (folder.children && folder.children.length > 0) {
        flattenFolders(folder.children, result);
      }
    });
    return result;
  };

  // Fetch repository data
  const fetchRepository = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await repositoryApi.getMyRepository();
      console.log("API Response:", response);

      if (response.isSuccess && response.data) {
        setRepository({
          folders: Array.isArray(response.data.folders)
            ? response.data.folders
            : [],
          files: Array.isArray(response.data.files) ? response.data.files : [],
        });

        const flatFolders = flattenFolders(response.data.folders);
        setAllFolders(flatFolders);

        // Calculate total items for pagination
        const currentItems = getCurrentItems();
        setPagination((prev) => ({
          ...prev,
          totalItems: currentItems.length,
        }));
      } else {
        toast.error(response.message || "Failed to load repository");
        setRepository({ folders: [], files: [] });
        setAllFolders([]);
      }
    } catch (error) {
      console.error("Error fetching repository:", error);
      toast.error("Error connecting to server");
      setRepository({ folders: [], files: [] });
      setAllFolders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRepository();
  }, [currentFolderId]);

  const handleLogout = async () => {
    const token = localStorage.getItem("token");
    try {
      if (token) {
        const response = await fetch(
          "https://api-sfrs.slarenasitsolutions.com/public/api/logout",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (!response.ok) throw new Error("Server logout failed");
      }
      toast.success("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Your local session was cleared, but server logout failed.");
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/", { replace: true });
    }
  };

  // Create folder handler
  const handleCreateFolder = async (folderName: string): Promise<boolean> => {
    try {
      const response = await repositoryApi.createFolder({
        folder_name: folderName,
        parent_id: currentFolderId,
      });

      if (response.isSuccess) {
        toast.success("Folder created successfully");
        await fetchRepository();
        return true;
      } else {
        toast.error(response.message || "Failed to create folder");
        return false;
      }
    } catch (error) {
      console.error("Error creating folder:", error);
      toast.error("Error creating folder");
      return false;
    }
  };

  // Upload file handler
  const handleUploadFile = async (
    formData: FormData,
    abortController = new AbortController(),
  ): Promise<boolean> => {
    const fileObj = formData.get("file") as unknown as globalThis.File;
    const uploadId = crypto.randomUUID();
    formData.append("upload_id", uploadId);
    let toastId: string | number | undefined;
    const cancelUpload = async () => {
      const cancelRequest = repositoryApi.cancelUpload(uploadId);
      abortController.abort();
      try {
        const response = await cancelRequest;
        if (!response.isSuccess) {
          toast.error(response.message || "Failed to cancel upload");
        }
      } catch {
        toast.error(
          "Upload stopped, but server cancellation could not be confirmed.",
        );
      }
    };
    const uploadToastOptions = {
      position: "bottom-right" as const,
      cancel: {
        label: "Cancel",
        onClick: () => void cancelUpload(),
      },
    };

    try {
      // Show initial toast
      toastId = toast.loading(
        `Uploading ${fileObj?.name}... 0%`,
        uploadToastOptions,
      );

      const response = await repositoryApi.uploadFile(
        formData,
        (progress) => {
          // Update toast with progress
          toast.loading(`Uploading ${fileObj?.name}... ${progress}%`, {
            id: toastId,
            ...uploadToastOptions,
          });
        },
        abortController.signal,
      );

      if (response.isSuccess) {
        toast.success(`✓ ${fileObj?.name} uploaded successfully`, {
          id: toastId,
          position: "bottom-right",
        });
        await fetchRepository();
        return true;
      } else {
        toast.error(response.message || "Failed to upload file", {
          id: toastId,
          position: "bottom-right",
        });
        return false;
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      if (abortController.signal.aborted) {
        toast.info(`Upload cancelled: ${fileObj?.name}`, {
          id: toastId,
          position: "bottom-right",
        });
        return false;
      }
      toast.error(`Error uploading ${fileObj?.name}`, {
        id: toastId,
        position: "bottom-right",
      });
      return false;
    }
  };

  // Download file handler
  const handleDownloadFile = async (file: File): Promise<void> => {
    try {
      await repositoryApi.downloadFile(file.id);
      toast.success("Download started");
    } catch (error: any) {
      console.error("Error downloading file:", error);
      toast.error(error.message || "Failed to download file");
    }
  };

  // File preview handler
  const handleFilePreview = (file: File): void => {
    setPreviewFile(file);
    setPreviewDialogOpen(true);
  };

  // Context menu handlers
  const handleContextMenu = (
    event: React.MouseEvent,
    item: RepositoryItem,
  ): void => {
    event.preventDefault();
    setContextMenu({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      item,
    });
  };

  const handleRename = (item: RepositoryItem): void => {
    setItemToRename(item);
    setRenameDialogOpen(true);
    setContextMenu({ visible: false, x: 0, y: 0, item: null });
  };

  const handleDetails = (item: RepositoryItem): void => {
    setItemWithDetails(item);
    setDetailsDialogOpen(true);
    setContextMenu({ visible: false, x: 0, y: 0, item: null });
  };

  const handleRenameSubmit = async (newName: string): Promise<boolean> => {
    if (!itemToRename) return false;

    try {
      let response: ApiResponse;

      if (itemToRename.type === "folder") {
        const folder = itemToRename.originalData as Folder;
        response = await repositoryApi.updateFolder(folder.id!, {
          folder_name: newName,
          parent_id: currentFolderId,
        });
      } else {
        const file = itemToRename.originalData as File;
        response = await repositoryApi.updateFile(file.id, {
          file_name: newName,
        });
      }

      if (response.isSuccess) {
        toast.success(
          `${itemToRename.type === "folder" ? "Folder" : "File"} renamed successfully`,
        );
        await fetchRepository();
        return true;
      } else {
        toast.error(
          response.message || `Failed to rename ${itemToRename.type}`,
        );
        return false;
      }
    } catch (error) {
      console.error("Error renaming item:", error);
      toast.error(`Error renaming ${itemToRename.type}`);
      return false;
    }
  };

  const handleDelete = async (item: RepositoryItem): Promise<void> => {
    if (
      !confirm(
        `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
      )
    )
      return;

    try {
      let response: ApiResponse;

      if (item.type === "folder") {
        const folder = item.originalData as Folder;
        response = await repositoryApi.deleteFolder(folder.id!);
      } else {
        const file = item.originalData as File;
        response = await repositoryApi.deleteFile(file.id);
      }

      if (response.isSuccess) {
        toast.success(
          `${item.type === "folder" ? "Folder" : "File"} deleted successfully`,
        );
        await fetchRepository();
      } else {
        toast.error(response.message || `Failed to delete ${item.type}`);
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast.error(`Error deleting ${item.type}`);
    }
    setContextMenu({ visible: false, x: 0, y: 0, item: null });
  };

  const handleArchive = async (item: RepositoryItem): Promise<void> => {
    try {
      let response: ApiResponse;
      if (item.type === "folder") {
        const folderId = item.originalData.id;
        if (folderId === null) {
          throw new Error("Cannot archive a folder without an ID.");
        }
        response = await repositoryApi.archiveFolder(folderId);
      } else {
        const fileId = item.originalData.id;
        if (fileId === null) {
          throw new Error("Cannot archive a file without an ID.");
        }
        response = await repositoryApi.archiveFile(fileId);
      }

      if (!response.isSuccess) {
        toast.error(response.message || `Failed to archive ${item.type}`);
        return;
      }

      toast.success(response.message || `${item.type} archived successfully`);
      await fetchRepository();
    } catch (error) {
      console.error(`Error archiving ${item.type}:`, error);
      toast.error(`Failed to archive ${item.type}`);
    } finally {
      setContextMenu({ visible: false, x: 0, y: 0, item: null });
    }
  };

  const isFolderInSubtree = (folder: Folder, targetId: number): boolean =>
    folder.id === targetId ||
    (folder.children || []).some((child) => isFolderInSubtree(child, targetId));

  const moveItem = async (
    item: RepositoryItem,
    destinationId: number | null,
  ): Promise<boolean> => {
    try {
      let response: ApiResponse;
      if (item.type === "folder") {
        const folder = item.originalData as Folder;
        if (folder.id === null) throw new Error("This folder cannot be moved.");
        if ((folder.parent_id ?? null) === destinationId) {
          toast.info("This folder is already in that location.");
          return true;
        }
        if (
          destinationId !== null &&
          isFolderInSubtree(folder, destinationId)
        ) {
          toast.error("A folder cannot be moved inside itself.");
          return false;
        }
        response = await repositoryApi.moveFolder(folder.id, destinationId);
      } else {
        const file = item.originalData as File;
        if (file.folder_id === destinationId) {
          toast.info("This file is already in that location.");
          return true;
        }
        response = await repositoryApi.moveFile(file.id, destinationId);
      }

      if (!response.isSuccess) {
        toast.error(response.message || `Failed to move ${item.type}.`);
        return false;
      }
      toast.success(response.message || `${item.type} moved successfully.`);
      await fetchRepository();
      return true;
    } catch (error) {
      console.error(`Error moving ${item.type}:`, error);
      toast.error(error instanceof Error ? error.message : `Failed to move ${item.type}.`);
      return false;
    }
  };

  const openMoveDialog = (item: RepositoryItem): void => {
    setItemToMove(item);
    setMoveDestinationId("");
    setContextMenu({ visible: false, x: 0, y: 0, item: null });
  };

  const handleMoveSubmit = async (): Promise<void> => {
    if (!itemToMove || !moveDestinationId) return;
    const moved = await moveItem(
      itemToMove,
      moveDestinationId === "root" ? null : Number(moveDestinationId),
    );
    if (moved) {
      setItemToMove(null);
      setMoveDestinationId("");
    }
  };

  const handleItemDragStart = (
    event: React.DragEvent,
    item: RepositoryItem,
  ): void => {
    event.dataTransfer.setData("application/x-sfrs-repository-item", item.id);
    event.dataTransfer.effectAllowed = "move";
    setDraggedItem(item);
  };

  const handleFolderDragOver = (
    event: React.DragEvent,
    folderId: number,
  ): void => {
    if (!event.dataTransfer.types.includes("application/x-sfrs-repository-item")) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    setDropTargetFolderId(folderId);
  };

  const handleFolderDrop = async (
    event: React.DragEvent,
    folderId: number,
  ): Promise<void> => {
    if (!event.dataTransfer.types.includes("application/x-sfrs-repository-item")) return;
    event.preventDefault();
    event.stopPropagation();
    const item = draggedItem;
    setDraggedItem(null);
    setDropTargetFolderId(null);
    if (item) await moveItem(item, folderId);
  };

  const handleShare = (item: RepositoryItem): void => {
    setItemToShare(item);
    setShareEmail("");
    setSharePermission("viewer");
    setShareDialogOpen(true);
    setContextMenu({ visible: false, x: 0, y: 0, item: null });
  };

  useEffect(() => {
    if (!shareDialogOpen || !itemToShare) return;
    const itemId = itemToShare.originalData.id;
    if (itemId === null) return;

    let active = true;
    setIsLoadingShares(true);
    const loadShares =
      itemToShare.type === "file"
        ? sharingApi.getFileShares(itemId)
        : sharingApi.getFolderShares(itemId);

    loadShares
      .then((response) => {
        if (!response.isSuccess || !response.data) {
          throw new Error(response.message || "Failed to load shares.");
        }
        if (active) setItemShares(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setItemShares([]);
          toast.error(
            error instanceof Error ? error.message : "Failed to load shares.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingShares(false);
      });

    return () => {
      active = false;
    };
  }, [shareDialogOpen, itemToShare]);

  const submitShare = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!itemToShare) return;
    const itemId = itemToShare.originalData.id;
    if (itemId === null) {
      toast.error("This item cannot be shared because it has no ID.");
      return;
    }

    setIsSavingShare(true);
    try {
      const response =
        itemToShare.type === "file"
          ? await sharingApi.shareFile(itemId, shareEmail.trim(), sharePermission)
          : await sharingApi.shareFolder(itemId, shareEmail.trim(), sharePermission);
      if (!response.isSuccess || !response.data) {
        throw new Error(response.message || "Failed to share item.");
      }
      setItemShares((current) => [
        ...current.filter((share) => share.share_id !== response.data!.share_id),
        response.data!,
      ]);
      setShareEmail("");
      toast.success(response.message || "Item shared successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to share item.",
      );
    } finally {
      setIsSavingShare(false);
    }
  };

  const updateSharePermission = async (
    shareId: number,
    permission: "viewer" | "editor",
  ) => {
    setProcessingShareId(shareId);
    try {
      const response = await sharingApi.updateShare(shareId, permission);
      if (!response.isSuccess) {
        throw new Error(response.message || "Failed to update permission.");
      }
      setItemShares((current) =>
        current.map((share) =>
          share.share_id === shareId ? { ...share, permission } : share,
        ),
      );
      toast.success("Permission updated.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update permission.",
      );
    } finally {
      setProcessingShareId(null);
    }
  };

  const removeShare = async (shareId: number) => {
    setProcessingShareId(shareId);
    try {
      const response = await sharingApi.removeShare(shareId);
      if (!response.isSuccess) {
        throw new Error(response.message || "Failed to remove access.");
      }
      setItemShares((current) =>
        current.filter((share) => share.share_id !== shareId),
      );
      toast.success(response.message || "Access removed.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove access.",
      );
    } finally {
      setProcessingShareId(null);
    }
  };

  const handleEmptySpaceContextMenu = (e: React.MouseEvent): void => {
    e.preventDefault();
    // Only show context menu if clicking on empty space or CardContent
    const target = e.target as HTMLElement;
    if (
      target.classList.contains("card-content") ||
      target === e.currentTarget ||
      target.parentElement?.classList.contains("card-content")
    ) {
      setEmptySpaceContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("application/x-sfrs-repository-item")) {
      setIsDraggingOver(false);
      return;
    }
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set to false if we're leaving the container entirely
    if (e.target === containerRef.current) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.types.includes("application/x-sfrs-repository-item")) {
      setDraggedItem(null);
      setDropTargetFolderId(null);
      return;
    }

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    setIsUploadingFromDrop(true);

    try {
      // Upload each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const abortController = new AbortController();
        setDropUploadBatch({ current: i + 1, total: files.length });
        const formData = new FormData();

        // Use filename as description
        formData.append("description", file.name);
        formData.append("file", file);
        formData.append("remarks", "Uploaded via drag and drop");

        if (currentFolderId !== null) {
          formData.append("folder_id", currentFolderId.toString());
        }

        try {
          const success = await handleUploadFile(formData, abortController);
          if (abortController.signal.aborted) break;
          if (!success) {
            // Continue uploading other files even if one fails
            continue;
          }
        } catch (error) {
          console.error(`Error uploading file ${file.name}:`, error);
          // Continue with next file
        }
      }
    } finally {
      setDropUploadBatch(null);
      setIsUploadingFromDrop(false);
    }
  };
  const handlePageChange = (newPage: number): void => {
    setPagination((prev) => ({ ...prev, currentPage: newPage }));
  };

  const handleItemsPerPageChange = (newItemsPerPage: number): void => {
    setPagination((prev) => ({
      ...prev,
      itemsPerPage: newItemsPerPage,
      currentPage: 1, // Reset to first page
    }));
  };

  // Helper function to apply filtering and sorting
  const applyFilterAndSort = (items: RepositoryItem[]): RepositoryItem[] => {
    let filtered = items;

    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = items.filter((item) => item.name.toLowerCase().includes(term));
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let compareValue = 0;

      switch (sortBy) {
        case "name":
          compareValue = a.name.localeCompare(b.name);
          break;
        case "date":
          compareValue =
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        case "size":
          const aSize = a.fileSize || 0;
          const bSize = b.fileSize || 0;
          compareValue = aSize - bSize;
          break;
        case "type":
          const aType = a.type === "folder" ? "folder" : a.fileType || "";
          const bType = b.type === "folder" ? "folder" : b.fileType || "";
          compareValue = aType.localeCompare(bType);
          break;
      }

      return sortOrder === "asc" ? compareValue : -compareValue;
    });

    return sorted;
  };

  // Helper function to get current folder's contents as combined items
  const getCurrentItems = (): RepositoryItem[] => {
    const items: RepositoryItem[] = [];

    const findFolder = (
      folders: Folder[],
      targetId: number | null,
    ): Folder | null => {
      if (!folders || !Array.isArray(folders)) return null;

      for (const folder of folders) {
        if (folder.id === targetId) {
          return folder;
        }
        if (folder.children && folder.children.length > 0) {
          const found = findFolder(folder.children, targetId);
          if (found) return found;
        }
      }
      return null;
    };

    if (currentFolderId === null) {
      // Root level - show folders and root files together
      const rootFolders = repository.folders.filter(
        (folder) => folder.id !== null,
      );

      // Add folders
      rootFolders.forEach((folder) => {
        items.push({
          id: `folder-${folder.id}`,
          type: "folder",
          name: folder.folder_name,
          createdAt: folder.created_at || "",
          updatedAt: folder.updated_at || "",
          itemCount:
            (folder.children?.length || 0) + (folder.files?.length || 0),
          url: folder.folder_url,
          originalData: folder,
        });
      });

      // Add root files
      repository.files.forEach((file) => {
        items.push({
          id: `file-${file.id}`,
          type: "file",
          name: file.file_name,
          createdAt: file.created_at,
          updatedAt: file.updated_at,
          fileType: file.file_type,
          fileSize: file.file_size,
          url: file.file_url,
          originalData: file,
        });
      });
    } else {
      // Inside a specific folder
      const currentFolder = findFolder(repository.folders, currentFolderId);
      if (currentFolder) {
        // Add subfolders
        (currentFolder.children || []).forEach((folder) => {
          items.push({
            id: `folder-${folder.id}`,
            type: "folder",
            name: folder.folder_name,
            createdAt: folder.created_at || "",
            updatedAt: folder.updated_at || "",
            itemCount:
              (folder.children?.length || 0) + (folder.files?.length || 0),
            url: folder.folder_url,
            originalData: folder,
          });
        });

        // Add files in this folder
        (currentFolder.files || []).forEach((file) => {
          items.push({
            id: `file-${file.id}`,
            type: "file",
            name: file.file_name,
            createdAt: file.created_at,
            updatedAt: file.updated_at,
            fileType: file.file_type,
            fileSize: file.file_size,
            url: file.file_url,
            originalData: file,
          });
        });
      }
    }

    return items;
  };

  // Helper function to get breadcrumb path
  const getBreadcrumbPath = (): Folder[] => {
    const path: Folder[] = [];

    const findPath = (
      folders: Folder[],
      targetId: number | null,
      currentPath: Folder[],
    ): boolean => {
      if (!folders || !Array.isArray(folders)) return false;

      for (const folder of folders) {
        if (folder.id === null) continue;
        const newPath = [...currentPath, folder];
        if (folder.id === targetId) {
          path.push(...newPath);
          return true;
        }
        if (folder.children && folder.children.length > 0) {
          if (findPath(folder.children, targetId, newPath)) {
            return true;
          }
        }
      }
      return false;
    };

    if (currentFolderId !== null) {
      findPath(repository.folders, currentFolderId, []);
    }

    return path;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Get paginated items
  const currentItems = applyFilterAndSort(getCurrentItems());
  const breadcrumbPath = getBreadcrumbPath();

  const startIndex = (pagination.currentPage - 1) * pagination.itemsPerPage;
  const endIndex = startIndex + pagination.itemsPerPage;
  const paginatedItems = currentItems.slice(startIndex, endIndex);
  const totalPages = Math.ceil(currentItems.length / pagination.itemsPerPage);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setContextMenu({ visible: false, x: 0, y: 0, item: null });
      setEmptySpaceContextMenu({ visible: false, x: 0, y: 0 });
    };

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  return (
    <div
      className={embedded ? "min-h-full bg-slate-50" : "min-h-screen bg-slate-50"}
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onContextMenu={(e) => {
        // Prevent context menu on empty space
        if (e.target === containerRef.current) {
          e.preventDefault();
          setContextMenu({ visible: false, x: 0, y: 0, item: null });
        }
      }}
    >
      {/* Drag and Drop Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 bg-blue-500/20 border-4 border-dashed border-blue-500 flex items-center justify-center z-50 pointer-events-none">
          <div className="bg-white rounded-lg shadow-lg px-8 py-6 text-center">
            <Upload className="w-12 h-12 text-blue-600 mx-auto mb-3" />
            <p className="text-lg font-semibold text-slate-900">
              Drop files to upload
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Files will be uploaded to{" "}
              {currentFolderId === null
                ? "the root folder"
                : "the current folder"}
            </p>
          </div>
        </div>
      )}
      {!embedded && (
        <header className="fixed top-0 z-50 w-full border-b bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-600">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base text-slate-900 sm:text-lg">File Repository</h1>
                <p className="truncate text-xs text-slate-600 sm:text-sm">
                  Welcome, {user?.full_name || user?.name || "Teacher"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => navigate("/recent-files")}
                className="min-h-11 px-2 sm:px-4"
                aria-label="Recent Files"
              >
                <FileText aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Recent Files</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/resources")}
                className="min-h-11 px-2 sm:px-4"
                aria-label="Repository Guide"
              >
                <FolderPlus aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Repository Guide</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="min-h-11 px-2 sm:px-4"
                aria-label="Log Out"
              >
                <LogOut aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Log Out</span>
              </Button>
            </div>
          </div>
        </header>
      )}

      <main
        className={
          embedded
            ? "mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8"
            : "mx-auto mt-24 max-w-7xl px-3 py-6 sm:mt-20 sm:px-6 sm:py-8 lg:px-8"
        }
      >
        <Card className={`min-h-[400px] mx-auto ${embedded ? "h-[calc(115vh-300px)]" : "h-auto sm:h-[calc(115vh-300px)]"}`}>
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1">
                <CardTitle>My Files</CardTitle>
                <CardDescription>
                  Organize your files with folders
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="flex gap-1 border rounded-lg p-1 bg-slate-100">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => {
                      setViewMode("grid");
                      setDefaultFileView("grid");
                    }}
                    title="Grid View"
                  >
                    <Grid3x3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => {
                      setViewMode("list");
                      setDefaultFileView("list");
                    }}
                    title="List View"
                  >
                    <List className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Breadcrumb */}
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  {currentFolderId === null ? (
                    <BreadcrumbPage>Root</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <button
                        type="button"
                        onClick={() => setCurrentFolderId(null)}
                        className="flex items-center gap-1"
                      >
                        <Home aria-hidden="true" className="w-4 h-4" />
                        Root
                      </button>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {breadcrumbPath.map((folder, index) => (
                  <React.Fragment key={folder.id}>
                    <BreadcrumbSeparator>
                      <ChevronRight className="w-4 h-4" />
                    </BreadcrumbSeparator>
                    <BreadcrumbItem>
                      {index === breadcrumbPath.length - 1 ? (
                        <BreadcrumbPage>{folder.folder_name}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <button
                            type="button"
                            onClick={() => setCurrentFolderId(folder.id!)}
                          >
                            {folder.folder_name}
                          </button>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </CardHeader>

          <CardContent
            className="card-content"
            onContextMenu={handleEmptySpaceContextMenu}
          >
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : isUploadingFromDrop ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-full max-w-sm space-y-3 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
                  <p className="text-slate-600">
                    Uploading file {dropUploadBatch?.current ?? 1} of{" "}
                    {dropUploadBatch?.total ?? 1}...
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Search and Sort Controls */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Search files and folders..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setPagination((prev) => ({
                            ...prev,
                            currentPage: 1,
                          }));
                        }}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Select
                      value={sortBy}
                      onValueChange={(value) => setSortBy(value as any)}
                    >
                      <SelectTrigger className="text-sm border rounded-md px-3 py-2 bg-white w-full sm:w-[180px]">
                        <SelectValue placeholder="Sort By" />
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
                      onClick={() =>
                        setSortOrder(sortOrder === "asc" ? "desc" : "asc")
                      }
                      title={`Sort ${sortOrder === "asc" ? "Descending" : "Ascending"}`}
                      className="flex-shrink-0"
                    >
                      <ArrowUpDown className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {/* Combined Folders and Files Grid/List */}
                {paginatedItems.length > 0 && (
                  <>
                    {viewMode === "grid" ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {paginatedItems.map((item) => (
                          <Card
                            key={item.id}
                            draggable
                            onDragStart={(event) => handleItemDragStart(event, item)}
                            onDragEnd={() => {
                              setDraggedItem(null);
                              setDropTargetFolderId(null);
                            }}
                            onDragOver={(event) => {
                              if (item.type === "folder" && item.originalData.id !== null) {
                                handleFolderDragOver(event, item.originalData.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (item.originalData.id === dropTargetFolderId) {
                                setDropTargetFolderId(null);
                              }
                            }}
                            onDrop={(event) => {
                              if (item.type === "folder" && item.originalData.id !== null) {
                                void handleFolderDrop(event, item.originalData.id);
                              }
                            }}
                            className={`group relative cursor-pointer transition-all hover:shadow-md ${item.type === "folder" && item.originalData.id === dropTargetFolderId ? "ring-2 ring-blue-500 bg-blue-50" : ""}`}
                            onDoubleClick={() => {
                              if (item.type === "folder") {
                                const folder = item.originalData as Folder;
                                setCurrentFolderId(folder.id);
                              } else {
                                handleFilePreview(item.originalData as File);
                              }
                            }}
                            onClick={() => {
                              if (item.type === "file") {
                                handleFilePreview(item.originalData as File);
                              }
                            }}
                            onContextMenu={(e) => handleContextMenu(e, item)}
                          >
                            {item.originalData.id !== null && (
                              <FavoriteButton
                                type={item.type}
                                itemId={item.originalData.id}
                                isFavorite={item.originalData.is_favorite ?? false}
                                onChange={() => void fetchRepository()}
                                className="absolute right-2 top-2 z-10"
                              />
                            )}
                            <CardContent className="p-4">
                              <div className="flex flex-col items-center gap-3 text-center">
                                <div className="flex w-full aspect-[4/3] items-center justify-center">
                                  {item.type === "folder" ? (
                                    <FolderIcon className="w-12 h-12 text-amber-500" />
                                  ) : (
                                    <FileThumbnail
                                      file={item.originalData as File}
                                      className="w-12 h-12"
                                      imageClassName="h-full w-full"
                                    />
                                  )}
                                </div>

                                <div className="w-full">
                                  <h3 className="font-medium text-sm break-words line-clamp-2">
                                    {item.name}
                                  </h3>

                                  {item.type === "folder" ? (
                                    <p className="text-xs text-slate-500 mt-1">
                                      {item.itemCount} item
                                      {item.itemCount !== 1 ? "s" : ""}
                                    </p>
                                  ) : (
                                    <p className="text-xs text-slate-500 mt-1">
                                      {formatFileSize(item.fileSize!)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-slate-100">
                              <TableHead className="w-12"></TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Size</TableHead>
                              <TableHead>Modified</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {paginatedItems.map((item) => (
                              <TableRow
                                key={item.id}
                                draggable
                                onDragStart={(event) => handleItemDragStart(event, item)}
                                onDragEnd={() => {
                                  setDraggedItem(null);
                                  setDropTargetFolderId(null);
                                }}
                                onDragOver={(event) => {
                                  if (item.type === "folder" && item.originalData.id !== null) {
                                    handleFolderDragOver(event, item.originalData.id);
                                  }
                                }}
                                onDragLeave={() => {
                                  if (item.originalData.id === dropTargetFolderId) {
                                    setDropTargetFolderId(null);
                                  }
                                }}
                                onDrop={(event) => {
                                  if (item.type === "folder" && item.originalData.id !== null) {
                                    void handleFolderDrop(event, item.originalData.id);
                                  }
                                }}
                                className={`cursor-pointer transition-colors hover:bg-slate-50 ${item.type === "folder" && item.originalData.id === dropTargetFolderId ? "bg-blue-50 outline outline-2 outline-blue-500" : ""}`}
                                onDoubleClick={() => {
                                  if (item.type === "folder") {
                                    const folder = item.originalData as Folder;
                                    setCurrentFolderId(folder.id);
                                  } else {
                                    handleFilePreview(
                                      item.originalData as File,
                                    );
                                  }
                                }}
                                onClick={() => {
                                  if (item.type === "file") {
                                    handleFilePreview(
                                      item.originalData as File,
                                    );
                                  }
                                }}
                                onContextMenu={(e) =>
                                  handleContextMenu(e, item)
                                }
                              >
                                <TableCell className="w-12">
                                  {item.type === "folder" ? (
                                    <FolderIcon className="w-6 h-6 text-amber-500" />
                                  ) : (
                                    <FileThumbnail
                                      file={item.originalData as File}
                                      className="w-6 h-6"
                                    />
                                  )}
                                </TableCell>
                                <TableCell className="font-medium text-slate-900">
                                  <span className="flex items-center justify-between gap-2">
                                    <span>{item.name}</span>
                                    {item.originalData.id !== null && (
                                      <FavoriteButton
                                        type={item.type}
                                        itemId={item.originalData.id}
                                        isFavorite={item.originalData.is_favorite ?? false}
                                        onChange={() => void fetchRepository()}
                                      />
                                    )}
                                  </span>
                                </TableCell>
                                <TableCell className="text-slate-600">
                                  {item.type === "folder" ? (
                                    <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded text-xs font-medium">
                                      Folder
                                    </span>
                                  ) : (
                                    <span className="text-sm">
                                      {item.fileType || "File"}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-slate-600">
                                  {item.type === "folder" ? (
                                    <span className="text-sm">
                                      {item.itemCount} item
                                      {item.itemCount !== 1 ? "s" : ""}
                                    </span>
                                  ) : (
                                    <span className="text-sm">
                                      {formatFileSize(item.fileSize!)}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-slate-500 text-sm">
                                  {new Date(
                                    item.updatedAt,
                                  ).toLocaleDateString()}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between pt-4 border-t">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-600">
                            Items per page:
                          </span>
                          <select
                            value={pagination.itemsPerPage}
                            onChange={(e) =>
                              handleItemsPerPageChange(Number(e.target.value))
                            }
                            className="text-sm border rounded px-2 py-1"
                          >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pagination.currentPage === 1}
                            onClick={() =>
                              handlePageChange(pagination.currentPage - 1)
                            }
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>

                          <span className="text-sm text-slate-600">
                            Page {pagination.currentPage} of {totalPages}
                          </span>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pagination.currentPage === totalPages}
                            onClick={() =>
                              handlePageChange(pagination.currentPage + 1)
                            }
                          >
                            <ChevronRightIcon className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Empty State */}
                {paginatedItems.length === 0 && (
                  <div className="text-center py-12">
                    <FolderIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 mb-2">
                      {currentFolderId === null
                        ? "Your repository is empty"
                        : "This folder is empty"}
                    </p>
                    <p className="text-sm text-slate-500 mb-4">
                      {currentFolderId === null
                        ? "Create a folder to get started"
                        : "Upload files to this folder or create subfolders"}
                    </p>
                    <div className="flex gap-2 justify-center">
                      <Button
                        onClick={() => setCreateFolderDialogOpen(true)}
                        variant="outline"
                      >
                        <FolderPlus className="w-4 h-4 mr-2" />
                        New Folder
                      </Button>
                      <Button onClick={() => setUploadDialogOpen(true)}>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload File
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Dialogs */}
      <CreateFolderDialog
        open={createFolderDialogOpen}
        onOpenChange={setCreateFolderDialogOpen}
        onFolderCreated={handleCreateFolder}
      />

      <FileUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onUploadSuccess={handleUploadFile}
        selectedFolderId={currentFolderId}
        folders={allFolders}
      />
      <AlertDialog
        open={itemToArchive !== null}
        onOpenChange={(open) => {
          if (!open) setItemToArchive(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive this item?</AlertDialogTitle>
            <AlertDialogDescription>
              {itemToArchive &&
                `Archive "${itemToArchive.name}"? You can restore it later from Archives.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setItemToArchive(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (itemToArchive) void handleArchive(itemToArchive);
                setItemToArchive(null);
              }}
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={itemToMove !== null}
        onOpenChange={(open) => {
          if (!open) {
            setItemToMove(null);
            setMoveDestinationId("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move {itemToMove?.type}</DialogTitle>
            <DialogDescription>
              Choose a destination folder for “{itemToMove?.name}”.
            </DialogDescription>
          </DialogHeader>
          <Select value={moveDestinationId} onValueChange={setMoveDestinationId}>
            <SelectTrigger aria-label="Destination folder">
              <SelectValue placeholder="Choose a destination" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="root">Root</SelectItem>
              {allFolders
                .filter((folder) => {
                  if (!itemToMove) return false;
                  const sourceFolderId =
                    itemToMove.type === "folder"
                      ? (itemToMove.originalData as Folder).parent_id ?? null
                      : (itemToMove.originalData as File).folder_id;
                  if (folder.id === sourceFolderId) return false;
                  if (itemToMove.type !== "folder") return true;
                  const sourceFolder = itemToMove.originalData as Folder;
                  return (
                    folder.id !== sourceFolder.id &&
                    !isFolderInSubtree(sourceFolder, folder.id)
                  );
                })
                .map((folder) => (
                  <SelectItem key={folder.id} value={String(folder.id)}>
                    {folder.folder_name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemToMove(null)}>
              Cancel
            </Button>
            <Button disabled={!moveDestinationId} onClick={() => void handleMoveSubmit()}>
              Move
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* File Preview Dialog */}
      <FilePreviewDialog
        open={previewDialogOpen}
        onOpenChange={setPreviewDialogOpen}
        file={previewFile}
        onDownload={handleDownloadFile}
        onRename={(file) => {
          const repoItem: RepositoryItem = {
            id: `file-${file.id}`,
            type: "file",
            name: file.file_name,
            createdAt: file.created_at,
            updatedAt: file.updated_at,
            fileType: file.file_type,
            fileSize: file.file_size,
            url: file.file_url,
            originalData: file,
          };
          handleRename(repoItem);
        }}
      />

      {/* Rename Dialog */}
      <RenameDialog
        open={renameDialogOpen}
        onOpenChange={setRenameDialogOpen}
        item={itemToRename}
        onRename={handleRenameSubmit}
      />

      {/* Details Dialog */}
      <DetailsDialog
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        item={itemWithDetails}
      />
      <ActivityLogDialog
        open={activityTarget !== null}
        onOpenChange={(open) => {
          if (!open) setActivityTarget(null);
        }}
        target={activityTarget}
      />

      {/* Share Dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              Share {itemToShare?.type === "folder" ? "Folder" : "File"}
            </DialogTitle>
            <DialogDescription>
              Invite someone by email to access {itemToShare?.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitShare} className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor="share-email">Email address</Label>
                <Input
                  id="share-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={shareEmail}
                  onChange={(event) => setShareEmail(event.target.value)}
                  placeholder="name@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="share-permission">Permission</Label>
                <Select
                  value={sharePermission}
                  onValueChange={(value) =>
                    setSharePermission(value as "viewer" | "editor")
                  }
                >
                  <SelectTrigger id="share-permission" className="w-full sm:w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={isSavingShare}>
                {isSavingShare ? "Sharing..." : "Share"}
              </Button>
            </div>
            <section aria-label="People with access" className="space-y-3">
              <h3 className="text-sm font-semibold">People with access</h3>
              {isLoadingShares ? (
                <p role="status" className="text-sm text-slate-500">
                  Loading access list...
                </p>
              ) : itemShares.length === 0 ? (
                <p className="text-sm text-slate-500">
                  This item is not shared with anyone yet.
                </p>
              ) : (
                <ul className="max-h-60 space-y-2 overflow-y-auto">
                  {itemShares.map((share) => (
                    <li
                      key={share.share_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {share.user?.full_name || "User"}
                        </p>
                        <p className="truncate text-sm text-slate-500">
                          {share.user?.email || "Account unavailable"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Select
                          value={share.permission}
                          disabled={processingShareId === share.share_id}
                          onValueChange={(value) =>
                            void updateSharePermission(
                              share.share_id,
                              value as "viewer" | "editor",
                            )
                          }
                        >
                          <SelectTrigger
                            aria-label={`Permission for ${share.user?.email ?? "user"}`}
                            className="w-28"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="viewer">Viewer</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={processingShareId === share.share_id}
                          onClick={() => void removeShare(share.share_id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </form>
          <Button
            variant="outline"
            onClick={() => setShareDialogOpen(false)}
            className="w-full"
          >
            Close
          </Button>
        </DialogContent>
      </Dialog>

      {/* Context Menu */}
      <ContextMenu
        visible={contextMenu.visible}
        x={contextMenu.x}
        y={contextMenu.y}
        item={contextMenu.item}
        onRename={handleRename}
        onDownload={(item) => {
          if (item.type === "file") {
            handleDownloadFile(item.originalData as File);
          }
        }}
        onDelete={handleDelete}
        onArchive={(item) => setItemToArchive(item)}
        onMove={openMoveDialog}
        onActivity={(item) => {
          if (item.originalData.id !== null) {
            setActivityTarget({
              type: item.type,
              id: item.originalData.id,
              name: item.name,
            });
          }
        }}
        onShare={handleShare}
        onDetails={handleDetails}
        onOpen={(item) => {
          if (item.type === "folder") {
            const folder = item.originalData as Folder;
            setCurrentFolderId(folder.id);
          } else {
            handleFilePreview(item.originalData as File);
          }
        }}
        onClose={() =>
          setContextMenu({ visible: false, x: 0, y: 0, item: null })
        }
      />

      {/* Empty Space Context Menu */}
      {emptySpaceContextMenu.visible && (
        <div
          className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[160px]"
          style={{
            left: Math.min(emptySpaceContextMenu.x, window.innerWidth - 180),
            top: Math.min(emptySpaceContextMenu.y, window.innerHeight - 200),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
            onClick={() => {
              setUploadDialogOpen(true);
              setEmptySpaceContextMenu({ visible: false, x: 0, y: 0 });
            }}
          >
            <Upload className="w-4 h-4" />
            Upload File
          </button>
          <button
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
            onClick={() => {
              setCreateFolderDialogOpen(true);
              setEmptySpaceContextMenu({ visible: false, x: 0, y: 0 });
            }}
          >
            <FolderPlus className="w-4 h-4" />
            New Folder
          </button>
        </div>
      )}

      {/* Floating Action Button Group - Bottom Right */}
      <div className="fixed bottom-8 right-8 z-40">
        <div className="relative">
          {floatingMenuOpen && (
            <>
              {/* BACKDROP */}
              <div
                className="fixed inset-0 z-30"
                onClick={() => setFloatingMenuOpen(false)}
              />

              {/* MENU */}
              <div className="absolute bottom-20 right-0 z-40 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[200px] mb-2">
                <button
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                  onClick={() => {
                    setUploadDialogOpen(true);
                    setFloatingMenuOpen(false);
                  }}
                >
                  <Upload className="w-4 h-4" />
                  Upload File
                </button>

                <button
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm"
                  onClick={() => {
                    setCreateFolderDialogOpen(true);
                    setFloatingMenuOpen(false);
                  }}
                >
                  <FolderPlus className="w-4 h-4" />
                  New Folder
                </button>
              </div>
            </>
          )}

          <Button
            onClick={() => setFloatingMenuOpen(!floatingMenuOpen)}
            className="rounded-full w-14 h-14 p-0 shadow-lg hover:shadow-xl"
          >
            <Plus
              aria-hidden="true"
              className={`w-6 h-6 transition-transform ${floatingMenuOpen ? "rotate-45" : ""}`}
            />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboardPage;
