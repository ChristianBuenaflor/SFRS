
export interface User {
    full_name?: string;
    name?: string;
    first_name?: string;
    last_name?: string;
}
export interface FileThumbnailProps {
    file: any;
    className?: string;
    imageClassName?: string;
    showLoader?: boolean;
}

export interface File {
    id: number;
    user_id: number;
    folder_id: number | null;
    file_name: string;
    file_path: string;
    file_type: string;
    file_size: number;
    file_url?: string;
    is_favorite?: boolean;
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
    is_favorite?: boolean;
    children?: Folder[];
    files?: File[];
}

export interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data?: any;
}

export interface RepositoryResponse {
    isSuccess: boolean;
    message: string;
    data: {
        folders: Folder[];
        files: File[];
    };
}

export interface FolderWithId extends Omit<Folder, 'id'> {
    id: number;
}

export interface RepositoryItem {
    id: string;
    type: 'folder' | 'file';
    name: string;
    createdAt: string;
    updatedAt: string;
    itemCount?: number;
    fileType?: string;
    fileSize?: number;
    url?: string;
    originalData: Folder | File;
}

export interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    item: RepositoryItem | null;
}

export interface PaginationState {
    currentPage: number;
    itemsPerPage: number;
    totalItems: number;
}
