// types/fileRepository.ts
export interface File {
    id: number;
    user_id: number;
    folder_id: number | null;
    file_name: string;
    file_path: string;
    file_type: string;
    file_size: number;
    file_url?: string;
    is_archived: boolean;
    created_at: string;
    updated_at: string;
}

export interface Folder {
    id: number | null;
    user_id?: number;
    folder_name: string;
    parent_id?: number | null;
    path?: string;
    is_archived?: boolean;
    created_at?: string;
    updated_at?: string;
    folder_url?: string;
    children?: Folder[];
    files?: File[];
}

export interface RepositoryResponse {
    isSuccess: boolean;
    data: Folder[];
    message?: string;
}

export interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data?: any;
}

export interface CreateFolderData {
    folder_name: string;
    parent_id?: number | null;
}

export interface DeleteItemData {
    type: 'file' | 'folder';
    id: number;
}