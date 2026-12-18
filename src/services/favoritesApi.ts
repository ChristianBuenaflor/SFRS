import api from "@/lib/api";
import type { File, Folder } from "@/types/TeacherTypes";

export interface FavoriteOwner {
  id: number;
  full_name: string;
  email: string;
}

export interface FavoriteEntry<T> {
  favorite_id: number;
  favorited_at: string | null;
  permission: "owner" | "editor" | "viewer";
  owner: FavoriteOwner | null;
  file?: T;
  folder?: T;
}

export interface FavoritesData {
  files: FavoriteEntry<File>[];
  folders: FavoriteEntry<Folder>[];
}

interface FavoriteResponse {
  isSuccess: boolean;
  message?: string;
  data?: { is_favorite: boolean };
}

interface FavoritesResponse {
  isSuccess: boolean;
  message?: string;
  data?: FavoritesData;
}

export type FavoriteType = "file" | "folder";

export const favoritesApi = {
  getFavorites: () => api<FavoritesResponse>("/favorites"),
  toggle: (type: FavoriteType, id: number, isFavorite: boolean) =>
    api<FavoriteResponse>(`/${type === "file" ? "files" : "folders"}/${id}/favorite`, {
      method: isFavorite ? "DELETE" : "POST",
    }),
};
