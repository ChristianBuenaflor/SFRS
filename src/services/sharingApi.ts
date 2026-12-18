import api from "@/lib/api";
import type { File, Folder } from "@/types/TeacherTypes";

export interface ShareUser {
  id: number;
  full_name: string;
  email: string;
}

export interface FileShare {
  share_id: number;
  file_id: number | null;
  folder_id: number | null;
  permission: "viewer" | "editor";
  user: ShareUser | null;
  shared_at: string | null;
}

export interface SharedEntry<T> {
  share_id: number;
  permission: "viewer" | "editor";
  shared_at: string | null;
  owner: ShareUser;
  file?: T;
  folder?: T;
}

export interface SharedWithMeData {
  files: SharedEntry<File>[];
  folders: SharedEntry<Folder>[];
}

export interface SharedFolderData {
  permission: "owner" | "viewer" | "editor";
  owner: ShareUser;
  folder: Folder;
  folders: Folder[];
  files: File[];
}

interface ApiResponse<T = undefined> {
  isSuccess: boolean;
  message?: string;
  data?: T;
}

export const sharingApi = {
  shareFile: (fileId: number, email: string, permission: "viewer" | "editor") =>
    api<ApiResponse<FileShare>>(`/files/${fileId}/share`, {
      method: "POST",
      body: { email, permission },
    }),

  shareFolder: (
    folderId: number,
    email: string,
    permission: "viewer" | "editor",
  ) =>
    api<ApiResponse<FileShare>>(`/folders/${folderId}/share`, {
      method: "POST",
      body: { email, permission },
    }),

  getFileShares: (fileId: number) =>
    api<ApiResponse<FileShare[]>>(`/files/${fileId}/shares`),

  getFolderShares: (folderId: number) =>
    api<ApiResponse<FileShare[]>>(`/folders/${folderId}/shares`),

  updateShare: (shareId: number, permission: "viewer" | "editor") =>
    api<ApiResponse<FileShare>>(`/update/shares/${shareId}`, {
      method: "POST",
      body: { permission },
    }),

  removeShare: (shareId: number) =>
    api<ApiResponse>(`/shares/${shareId}`, { method: "DELETE" }),

  getSharedWithMe: () =>
    api<ApiResponse<SharedWithMeData>>("/shared-with-me"),

  getSharedFolder: (folderId: number) =>
    api<ApiResponse<SharedFolderData>>(`/shared/folders/${folderId}`),
};
