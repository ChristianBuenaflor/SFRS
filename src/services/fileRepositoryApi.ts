// services/fileRepositoryApi.ts
import type { RepositoryResponse, ApiResponse, CreateFolderData } from '@/types/fileRepository';

const API_BASE_URL = 'https://api-sfrs.slarenasitsolutions.com/public/api';

export const fileRepositoryApi = {
    // Get user's repository with nested structure
    async getMyRepository(): Promise<RepositoryResponse> {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/my-repository`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
        });
        return response.json();
    },

    // Create a new folder
    async createFolder(folderData: CreateFolderData): Promise<ApiResponse> {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/create/folders`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(folderData)
        });
        return response.json();
    },

    // Upload a file
    async uploadFile(formData: FormData): Promise<ApiResponse> {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/file/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData
        });
        return response.json();
    },

    // Download a file
    async downloadFile(fileId: number): Promise<string> {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/download/${fileId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Download failed');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        return url;
    },

    // Delete item (file or folder)
    async deleteItem(type: 'file' | 'folder', id: number): Promise<ApiResponse> {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/delete-item`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({ type, id })
        });
        return response.json();
    }
};