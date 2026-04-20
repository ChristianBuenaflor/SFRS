export interface User {
    id: number;
    full_name: string;
    email: string;
    role: string;
    is_approved: boolean;
    is_active: boolean;
    is_archived: boolean;
    created_at: string;
    updated_at: string;
}

export interface File {
    id: number;
    user_id: number;
    folder_id: number | null;
    file_name: string;
    file_path: string;
    file_type: string;
    file_size: number;
    file_url?: any;
    is_archived: boolean;
    created_at: string;
    updated_at: string;
    user?: User;
}

export interface Folder {
    id: number;
    user_id: number;
    folder_name: string;
    parent_id: number | null;
    is_archived: boolean;
    created_at: string;
    updated_at: string;
    folder_url?: string;
    user?: User;
    children?: Folder[];
    files?: File[];
}

export interface RepositoryResponse {
    isSuccess: boolean;
    message: string;
    data: {
        folders: Folder[];
        files: File[];
    };
}

export interface PendingUsersResponse {
    isSuccess: boolean;
    message: string;
    data: User[];
}

export interface ApprovalHistoryItem {
    id: number;
    user_name: string;
    action: string;
    performed_by: string;
    created_at: string;
}

export interface ApprovalHistoryResponse {
    isSuccess: boolean;
    message: string;
    data: ApprovalHistoryItem[];
}

export interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data?: any;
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
