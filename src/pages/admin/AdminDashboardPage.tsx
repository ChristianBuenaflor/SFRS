import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import StorageUsageCard from '@/components/StorageUsageCard';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { toast } from 'sonner';
import { DetailsDialog } from "../../teacher/components/DetailsDialog";
import { ContextMenu } from "../../teacher/components/ContextMenu";
import SettingsPage from "@/pages/SettingsPage";
import { getDefaultFileView, setDefaultFileView } from "@/lib/userPreferences";
import {
    FileText,
    LogOut,
    Loader2,
    Check,
    X,
    Users,
    Search,
    FolderOpen,
    Folder as FolderIcon,
    ChevronRight,
    Home,
    Mail,
    Clock,
    Shield,
    AlertCircle,
    CheckCircle2,
    Download,
    Eye,
    X as CloseIcon,
    FileImage,
    File as FileIcon,
    FileVideo,
    FileAudio,
    Archive,
    Settings as SettingsIcon,
    ListChecks,
    Grid3x3,
    List,
    ArrowUpDown,
} from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type { User, Folder, File, PendingUsersResponse, ApprovalHistoryItem, ApprovalHistoryResponse, ApiResponse, RepositoryResponse, RepositoryItem } from '@/types/adminTypes'

const SetupManagerPage = React.lazy(() => import("@/pages/admin/SetupManagerPage"));


interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    item: RepositoryItem | null;
}

interface PaginationState {
    currentPage: number;
    itemsPerPage: number;
    totalItems: number;
}

interface ActivityLogEntry {
    id: number;
    userName: string;
    role: string;
    action: string;
    itemName: string;
    timestamp: string;
}

interface AdminUserRow {
    id: number;
    full_name: string;
    email?: string;
    role: string;
    status: string;
    created_at?: string;
    updated_at?: string;
}

const sampleActivityLogs: ActivityLogEntry[] = [
    { id: 1, userName: 'Avery Taylor', role: 'Teacher', action: 'Uploaded', itemName: 'Science Fair Proposal.pdf', timestamp: '2026-12-17T09:42:00' },
    { id: 2, userName: 'Jordan Lee', role: 'Teacher', action: 'Updated', itemName: 'Math Syllabus.docx', timestamp: '2026-12-17T09:18:00' },
    { id: 3, userName: 'Morgan Chen', role: 'Teacher', action: 'Deleted', itemName: 'Outdated Schedule.xlsx', timestamp: '2026-12-17T08:55:00' },
    { id: 4, userName: 'Avery Taylor', role: 'Teacher', action: 'Created folder', itemName: 'Term 2 Resources', timestamp: '2026-12-16T15:24:00' },
    { id: 5, userName: 'Casey Reed', role: 'Principal', action: 'Downloaded', itemName: 'Classroom Safety Guide.pdf', timestamp: '2026-12-16T14:10:00' },
];

const AdminDashboardPage: React.FC = () => {
    const navigate = useNavigate();
    const [files, setFiles] = useState<File[]>([]);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const [approvalHistory, setApprovalHistory] = useState<ApprovalHistoryItem[]>([]);
    const [isLoadingFiles, setIsLoadingFiles] = useState(true);
    const [isLoadingFolders, setIsLoadingFolders] = useState(true);
    const [isLoadingAdmins, setIsLoadingAdmins] = useState(true);
    const [processingAdminId, setProcessingAdminId] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(null);
    const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
    const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
    const [activeTab, setActiveTab] = useState<string>('dashboard');
    const [accountTab, setAccountTab] = useState('all-users');
    const [approvalTab, setApprovalTab] = useState('pending');
    const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);
    const [isUserDetailsOpen, setIsUserDetailsOpen] = useState(false);

    // Preview states
    const [previewFile, setPreviewFile] = useState<File | null>(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);

    // New states for enhanced functionality
    const [viewMode, setViewMode] = useState<"grid" | "list">(getDefaultFileView);
    const [sortBy, setSortBy] = useState<"name" | "date" | "size" | "type">("name");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const [contextMenu, setContextMenu] = useState<ContextMenuState>({
        visible: false,
        x: 0,
        y: 0,
        item: null,
    });
    const [detailsDialogOpen, setDetailsDialogOpen] = useState<boolean>(false);
    const [itemWithDetails, setItemWithDetails] = useState<RepositoryItem | null>(null);
    const [pagination, setPagination] = useState<PaginationState>({
        currentPage: 1,
        itemsPerPage: 20,
        totalItems: 0,
    });

    const principalService = {
        async viewAllRepositories(search?: string): Promise<RepositoryResponse> {
            const token = localStorage.getItem('token');
            const url = new URL('https://api-sfrs.slarenasitsolutions.com/public/api/all-repositories');
            if (search) {
                url.searchParams.append('search', search);
            }

            const response = await fetch(url.toString(), {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.json();
        },

        async getPendingUsers(): Promise<PendingUsersResponse> {
            const token = localStorage.getItem('token');
            const response = await fetch('https://api-sfrs.slarenasitsolutions.com/public/api/pending-users', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.json();
        },

        async approveUser(id: number): Promise<ApiResponse> {
            const token = localStorage.getItem('token');
            const response = await fetch(`https://api-sfrs.slarenasitsolutions.com/public/api/approve-user/${id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.json();
        },

        async rejectUser(id: number): Promise<ApiResponse> {
            const token = localStorage.getItem('token');
            const response = await fetch(`https://api-sfrs.slarenasitsolutions.com/public/api/reject-user/${id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.json();
        },

        async getApprovalHistory(): Promise<ApprovalHistoryResponse> {
            const token = localStorage.getItem('token');
            const response = await fetch('https://api-sfrs.slarenasitsolutions.com/public/api/history', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.json();
        },

        async previewFile(fileId: number): Promise<string> {
            const token = localStorage.getItem('token');
            const response = await fetch(`https://api-sfrs.slarenasitsolutions.com/public/api/preview/files/${fileId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Failed to preview file');
            }

            const blob = await response.blob();
            return URL.createObjectURL(blob);
        },
    };

    // File preview handler
    const handlePreviewFile = async (file: File) => {
        setIsLoadingPreview(true);
        setPreviewFile(file);
        setIsPreviewOpen(true);

        try {
            const previewUrl = await principalService.previewFile(file.id);

            // Update the preview file with the blob URL
            setPreviewFile({
                ...file,
                file_url: previewUrl
            });
        } catch (error: any) {
            console.error('Error previewing file:', error);
            toast.error("Failed to preview file");

            // Fallback to direct file URL if preview endpoint fails
            if (file.file_url) {
                setPreviewFile({
                    ...file,
                    file_url: file.file_url
                });
            } else {
                setIsPreviewOpen(false);
                setPreviewFile(null);
            }
        } finally {
            setIsLoadingPreview(false);
        }
    };

    // Close preview
    const handleClosePreview = () => {
        setIsPreviewOpen(false);
        setPreviewFile(null);
    };

    // Get file icon based on file type
    const getFileIcon = (fileType: string) => {
        if (fileType.startsWith('image/')) {
            return <FileImage className="w-4 h-4 text-green-600" />;
        } else if (fileType.startsWith('video/')) {
            return <FileVideo className="w-4 h-4 text-red-600" />;
        } else if (fileType.startsWith('audio/')) {
            return <FileAudio className="w-4 h-4 text-purple-600" />;
        } else if (fileType.includes('pdf')) {
            return <FileText className="w-4 h-4 text-red-500" />;
        } else if (fileType.includes('zip') || fileType.includes('rar')) {
            return <Archive className="w-4 h-4 text-amber-600" />;
        } else {
            return <FileIcon className="w-4 h-4 text-blue-600" />;
        }
    };

    // Check if file type is previewable in browser
    const isPreviewable = (fileType: string) => {
        const previewableTypes = [
            'image/',
            'video/',
            'audio/',
            'application/pdf',
            'text/',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        return previewableTypes.some(type => fileType.includes(type));
    };

    // Render preview content based on file type
    const renderPreviewContent = () => {
        if (!previewFile) return null;

        const fileType = previewFile.file_type;

        if (fileType.startsWith('image/')) {
            return (
                <img
                    src={previewFile.file_url}
                    alt={previewFile.file_name}
                    className="max-w-full max-h-full object-contain"
                />
            );
        } else if (fileType.startsWith('video/')) {
            return (
                <video
                    controls
                    className="max-w-full max-h-full"
                >
                    <source src={previewFile.file_url} type={fileType} />
                    Your browser does not support the video tag.
                </video>
            );
        } else if (fileType.startsWith('audio/')) {
            return (
                <audio
                    controls
                    className="w-full"
                >
                    <source src={previewFile.file_url} type={fileType} />
                    Your browser does not support the audio tag.
                </audio>
            );
        } else if (fileType.includes('pdf')) {
            return (
                <iframe
                    src={previewFile.file_url}
                    className="w-full h-full"
                    title={previewFile.file_name}
                />
            );
        } else {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center p-8">
                    <FileText className="w-16 h-16 text-slate-400 mb-4" />
                    <p className="text-lg text-slate-700 mb-2">File Preview Not Available</p>
                    <p className="text-sm text-slate-500 mb-4">
                        This file type cannot be previewed in the browser.
                    </p>
                    <Button onClick={() => handleDownloadFile(previewFile)}>
                        <Download className="w-4 h-4 mr-2" />
                        Download File
                    </Button>
                </div>
            );
        }
    };

    // Rest of your existing functions remain the same...
    const fetchRepositories = async (search?: string) => {
        setIsLoadingFiles(true);
        setIsLoadingFolders(true);
        try {
            const response = await principalService.viewAllRepositories(search);
            console.log('Repository Response:', response);

            if (response.isSuccess && response.data) {
                setFolders(response.data.folders || []);
                setFiles(response.data.files || []);
            } else {
                toast.error(response.message || "Failed to load repositories");
                setFiles([]);
                setFolders([]);
            }
        } catch (error: any) {
            console.error('Error fetching repositories:', error);
            toast.error("Error connecting to server");
            setFiles([]);
            setFolders([]);
        } finally {
            setIsLoadingFiles(false);
            setIsLoadingFolders(false);
        }
    };

    const fetchPendingUsers = async () => {
        setIsLoadingAdmins(true);
        try {
            const response = await principalService.getPendingUsers();
            if (response.isSuccess && response.data) {
                setPendingUsers(response.data);
            } else {
                toast.error(response.message || "Failed to load pending approvals");
                setPendingUsers([]);
            }
        } catch (error: any) {
            console.error('Error fetching pending users:', error);
            toast.error("Error loading pending approvals");
            setPendingUsers([]);
        } finally {
            setIsLoadingAdmins(false);
        }
    };

    const fetchApprovalHistory = async () => {
        try {
            const response = await principalService.getApprovalHistory();
            if (response.isSuccess && response.data) {
                setApprovalHistory(response.data);
            } else {
                toast.error(response.message || "Failed to load approval history");
                setApprovalHistory([]);
            }
        } catch (error: any) {
            console.error('Error fetching approval history:', error);
            toast.error("Error loading approval history");
            setApprovalHistory([]);
        }
    };

    useEffect(() => {
        fetchRepositories();
        fetchPendingUsers();
    }, []);

    useEffect(() => {
        if (activeTab === 'manage-accounts') {
            fetchApprovalHistory();
        }
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === 'dashboard') {
            setViewMode(getDefaultFileView());
        }
    }, [activeTab]);

    // Close context menu when clicking outside
    useEffect(() => {
        const handleClickOutside = () => {
            setContextMenu({ visible: false, x: 0, y: 0, item: null });
        };

        document.addEventListener("click", handleClickOutside);
        return () => {
            document.removeEventListener("click", handleClickOutside);
        };
    }, []);

    const handleApprove = async (id: number) => {
        setProcessingAdminId(id);
        try {
            const response = await principalService.approveUser(id);
            if (response.isSuccess) {
                toast.success('User approved successfully');
                await Promise.all([fetchPendingUsers(), fetchApprovalHistory()]);
                setSelectedAdmin(null);
            } else {
                toast.error(response.message || 'Failed to approve user');
            }
        } catch (error: any) {
            toast.error('Failed to approve user');
        } finally {
            setProcessingAdminId(null);
        }
    };

    const handleReject = async (id: number) => {
        setProcessingAdminId(id);
        try {
            const response = await principalService.rejectUser(id);
            if (response.isSuccess) {
                toast.success('User rejected successfully');
                await Promise.all([fetchPendingUsers(), fetchApprovalHistory()]);
                setSelectedAdmin(null);
            } else {
                toast.error(response.message || 'Failed to reject user');
            }
        } catch (error: any) {
            toast.error('Failed to reject user');
        } finally {
            setProcessingAdminId(null);
        }
    };

    const handleLogout = async () => {
        const token = localStorage.getItem('token');
        try {
            if (token) {
                const response = await fetch('https://api-sfrs.slarenasitsolutions.com/public/api/logout', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
                if (!response.ok) throw new Error("Server logout failed");
            }
            toast.success("Logged out successfully");
        } catch (error) {
            console.error('Logout error:', error);
            toast.error("Your local session was cleared, but server logout failed.");
        } finally {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            navigate("/", { replace: true });
        }
    };

    const handleDownloadFile = async (file: File): Promise<void> => {
        try {
            const fixedUrl = file.file_url?.replace(/\\/g, "/");

            if (fixedUrl) {
                const link = document.createElement("a");
                link.href = fixedUrl;
                link.download = file.file_name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success("Download started");
                return;
            }

            const response = await fetch(
                `https://api-sfrs.slarenasitsolutions.com/public/api/download/${file.id}`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );

            if (!response.ok) throw new Error("Failed to download file");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = file.file_name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            toast.success("Download started");
        } catch (error) {
            console.error("Error downloading file:", error);
            toast.error("Failed to download file");
        }
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Helper function to apply filtering and sorting
    const applyFilterAndSort = (items: RepositoryItem[]): RepositoryItem[] => {
        let filtered = items;

        // Apply search filter
        if (searchQuery.trim()) {
            const term = searchQuery.toLowerCase();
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

    // Convert file/folder to RepositoryItem
    const fileToRepositoryItem = (file: File): RepositoryItem => {
        return {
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
    };

    const folderToRepositoryItem = (folder: Folder): RepositoryItem => {
        return {
            id: `folder-${folder.id}`,
            type: "folder",
            name: folder.folder_name,
            createdAt: folder.created_at || "",
            updatedAt: folder.updated_at || "",
            itemCount: (folder.children?.length || 0) + (folder.files?.length || 0),
            url: folder.folder_url,
            originalData: folder,
        };
    };

    const getArchivedItems = (): RepositoryItem[] => {
        const archivedItems = new Map<string, RepositoryItem>();
        const addArchivedFiles = (items: File[]) => {
            items.filter(file => file.is_archived).forEach(file => {
                const item = fileToRepositoryItem(file);
                archivedItems.set(item.id, item);
            });
        };
        const addArchivedFolders = (items: Folder[]) => {
            items.forEach(folder => {
                if (folder.is_archived) {
                    const item = folderToRepositoryItem(folder);
                    archivedItems.set(item.id, item);
                }
                addArchivedFiles(folder.files || []);
                addArchivedFolders(folder.children || []);
            });
        };

        addArchivedFiles(files);
        addArchivedFolders(folders);
        return Array.from(archivedItems.values());
    };

    const archivedItems = getArchivedItems();

    const handleContextMenu = (event: React.MouseEvent, item: RepositoryItem): void => {
        event.preventDefault();
        setContextMenu({
            visible: true,
            x: event.clientX,
            y: event.clientY,
            item,
        });
    };

    const handleDetails = (item: RepositoryItem): void => {
        setItemWithDetails(item);
        setDetailsDialogOpen(true);
        setContextMenu({ visible: false, x: 0, y: 0, item: null });
    };

    const handlePageChange = (newPage: number): void => {
        setPagination((prev) => ({ ...prev, currentPage: newPage }));
    };

    const handleItemsPerPageChange = (newItemsPerPage: number): void => {
        setPagination((prev) => ({
            ...prev,
            itemsPerPage: newItemsPerPage,
            currentPage: 1,
        }));
    };

    // Get unique teachers with their data
    const teachers = Array.from(
        new Map(
            [...folders, ...files]
                .filter(item => item.user)
                .map(item => [item.user_id, {
                    id: item.user_id,
                    name: item.user?.full_name || 'Unknown Teacher',
                    email: item.user?.email
                }])
        ).values()
    );
    const allUsers = Array.from(
        new Map<number, AdminUserRow>([
            ...teachers.map((teacher) => [
                teacher.id,
                {
                    id: teacher.id,
                    full_name: teacher.name,
                    email: teacher.email,
                    role: 'Teacher',
                    status: 'Repository user',
                },
            ] as const),
            ...pendingUsers.map((user) => [
                user.id,
                {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role,
                    status: 'Pending',
                    created_at: user.created_at,
                    updated_at: user.updated_at,
                },
            ] as const),
        ]).values()
    ).sort((a, b) => a.full_name.localeCompare(b.full_name));
    const rejectedApprovalHistory = approvalHistory.filter(
        (item) => item.action.toLowerCase() === 'rejected'
    );

    // Helper function to find folder by ID (including nested children)
    const findFolderById = (folders: Folder[], targetId: number | null): Folder | null => {
        for (const folder of folders) {
            if (folder.id === targetId) return folder;
            if (folder.children) {
                const found = findFolderById(folder.children, targetId);
                if (found) return found;
            }
        }
        return null;
    };

    const getBreadcrumbPath = (): Folder[] => {
        const findPath = (
            items: Folder[],
            currentPath: Folder[],
        ): Folder[] | null => {
            for (const folder of items) {
                const nextPath = [...currentPath, folder];
                if (folder.id === currentFolderId) return nextPath;
                const nestedPath = findPath(folder.children || [], nextPath);
                if (nestedPath) return nestedPath;
            }
            return null;
        };

        return currentFolderId === null ? [] : findPath(folders, []) || [];
    };

    // Get current teacher's folders at current level
    const getCurrentFolders = () => {
        if (selectedTeacherId === null) {
            return folders.filter(folder => !folder.parent_id);
        }

        if (currentFolderId === null) {
            return folders.filter(f =>
                f.user_id === selectedTeacherId && !f.parent_id
            );
        } else {
            const currentFolder = findFolderById(folders, currentFolderId);
            return currentFolder?.children?.filter(child =>
                child.user_id === selectedTeacherId
            ) || [];
        }
    };

    const getCurrentFiles = () => {
        if (selectedTeacherId === null) {
            return files;
        }

        if (currentFolderId === null) {
            const rootFiles = files.filter(file => file.user_id === selectedTeacherId);
            const folderFiles = folders
                .filter(folder => folder.user_id === selectedTeacherId)
                .flatMap(folder => folder.files || []);

            return [...rootFiles, ...folderFiles];
        } else {
            const currentFolder = findFolderById(folders, currentFolderId);
            return currentFolder?.files?.filter(file => file.user_id === selectedTeacherId) || [];
        }
    };

    // Get initials for avatar
    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase();
    };

    // Statistics
    const totalFiles = files.length + folders.reduce((total, folder) => {
        return total + (folder.files?.length || 0) + (folder.children?.reduce((childTotal, child) => {
            return childTotal + (child.files?.length || 0);
        }, 0) || 0);
    }, 0);

    const totalFolders = folders.length + folders.reduce((total, folder) => {
        return total + (folder.children?.length || 0);
    }, 0);

    const totalTeachers = teachers.length;
    const selectedTeacher = teachers.find(teacher => teacher.id === selectedTeacherId);

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-10">
                <div className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                            <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-slate-900 text-base sm:text-lg">Principal Dashboard</h1>
                            <p className="text-xs sm:text-sm text-slate-600 truncate">{Users?.name}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button variant="outline" onClick={() => navigate("/recent-files")} className="min-h-11 px-2 sm:px-4" aria-label="Recent Files">
                            <Clock aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Recent Files</span>
                        </Button>
                        <Button variant="outline" onClick={() => navigate("/resources")} className="min-h-11 px-2 sm:px-4" aria-label="Repository Guide">
                            <FolderOpen aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Repository Guide</span>
                        </Button>
                        <Button variant="outline" onClick={handleLogout} className="min-h-11 px-2 sm:px-4 lg:hidden" aria-label="Log Out">
                            <LogOut aria-hidden="true" className="h-4 w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Log Out</span>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex flex-col lg:flex-row min-h-[calc(100vh-73px)]">
                {/* Sidebar */}
                <aside className="flex w-full flex-col border-b bg-white lg:sticky lg:top-[73px] lg:h-[calc(100vh-73px)] lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
                    <Tabs
                        value={activeTab}
                        orientation="vertical"
                        onValueChange={(value) => {
                            setActiveTab(value);
                            setSelectedAdmin(null);
                            if (value !== 'dashboard') {
                                setSelectedTeacherId(null);
                                setCurrentFolderId(null);
                            }
                        }}
                        className="flex w-full flex-col gap-0 lg:flex-1"
                    >
                        <div className="flex flex-col border-b p-4 lg:flex-1 lg:border-b-0">
                            <h2 className="text-sm text-slate-500 mb-3">Navigation</h2>
                            <TabsList className="h-auto w-full flex-col items-stretch justify-start gap-1 bg-transparent p-0 lg:flex-1">
                                <TabsTrigger
                                    value="dashboard"
                                    className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800"
                                    onClick={() => {
                                        setSelectedTeacherId(null);
                                        setCurrentFolderId(null);
                                    }}
                                >
                                    <Home className="mr-2 h-4 w-4" />
                                    Dashboard
                                </TabsTrigger>
                                <TabsTrigger value="manage-accounts" className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800">
                                    <Users className="mr-2 h-4 w-4" />
                                    Manage Accounts
                                </TabsTrigger>
                                <TabsTrigger value="logs" className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800">
                                    <Clock className="mr-2 h-4 w-4" />
                                    Logs
                                </TabsTrigger>
                                <TabsTrigger value="archives" className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800">
                                    <Archive className="mr-2 h-4 w-4" />
                                    Archives
                                </TabsTrigger>
                                <TabsTrigger value="setup-manager" className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800">
                                    <ListChecks aria-hidden="true" className="mr-2 h-4 w-4" />
                                    Setup Manager
                                </TabsTrigger>
                            </TabsList>
                        </div>
                        <StorageUsageCard />
                        <div className="flex flex-col gap-1 border-t p-3">
                            <TabsList className="h-auto w-full flex-col items-stretch gap-1 bg-transparent p-0">
                                <TabsTrigger value="settings" className="h-11 w-full flex-none justify-start rounded-lg px-3 text-slate-800 transition-colors hover:bg-slate-100 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:hover:bg-slate-800">
                                    <SettingsIcon aria-hidden="true" className="mr-2 h-4 w-4" />
                                    Settings
                                </TabsTrigger>
                            </TabsList>
                            <Button
                                type="button"
                                variant="ghost"
                                className="hidden min-h-11 w-full justify-start lg:flex"
                                onClick={handleLogout}
                            >
                                <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
                                Log Out
                            </Button>
                        </div>
                    </Tabs>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
                    {activeTab === 'manage-accounts' ? (
                        // Approvals Main View
                        <div className="flex-1 overflow-auto">
                            {selectedAdmin ? (
                                // Detailed Admin View
                                <div className="max-w-4xl mx-auto p-6">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelectedAdmin(null)}
                                        className="mb-6"
                                    >
                                        ← Back to list
                                    </Button>

                                    <Card className="mb-6">
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start gap-4">
                                                    <Avatar className="w-20 h-20">
                                                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-2xl">
                                                            {getInitials(selectedAdmin.full_name)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <CardTitle className="mb-2">{selectedAdmin.full_name}</CardTitle>
                                                        <CardDescription className="space-y-1">
                                                            <div className="flex items-center gap-2">
                                                                <Mail className="w-4 h-4" />
                                                                {selectedAdmin.email}
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Shield className="w-4 h-4" />
                                                                Teacher
                                                            </div>
                                                        </CardDescription>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary" className="text-sm">
                                                    Pending Approval
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="grid grid-cols-2 gap-4 mb-6">
                                                <div className="p-4 bg-slate-50 rounded-lg">
                                                    <p className="text-sm text-slate-600 mb-1">Application Date</p>
                                                    <p className="text-slate-900">{formatDate(selectedAdmin.created_at || new Date().toISOString())}</p>
                                                </div>
                                                <div className="p-4 bg-slate-50 rounded-lg">
                                                    <p className="text-sm text-slate-600 mb-1">Status</p>
                                                    <Badge variant="outline">Pending Review</Badge>
                                                </div>
                                            </div>

                                            <Separator className="my-6" />

                                            <div className="mb-6">
                                                <h3 className="text-sm text-slate-900 mb-3">Application Details</h3>
                                                <div className="space-y-3">
                                                    <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                                        <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                                        <div className="flex-1">
                                                            <p className="text-sm text-slate-900 mb-1">Requesting Teacher Access</p>
                                                            <p className="text-xs text-slate-600">
                                                                This user is requesting access to the school file repository system as a teacher.
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="p-3 bg-slate-50 rounded-lg">
                                                        <p className="text-sm text-slate-900 mb-2">Account Information</p>
                                                        <div className="space-y-1 text-sm">
                                                            <p className="text-slate-600">
                                                                <span className="text-slate-500">Name:</span> {selectedAdmin.full_name}
                                                            </p>
                                                            <p className="text-slate-600">
                                                                <span className="text-slate-500">Email:</span> {selectedAdmin.email}
                                                            </p>
                                                            <p className="text-slate-600">
                                                                <span className="text-slate-500">Role:</span> Teacher
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex gap-3">
                                                <Button
                                                    onClick={() => handleApprove(selectedAdmin.id)}
                                                    disabled={processingAdminId === selectedAdmin.id}
                                                    className="flex-1 bg-green-600 hover:bg-green-700"
                                                >
                                                    {processingAdminId === selectedAdmin.id ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Check className="w-4 h-4 mr-2" />
                                                            Approve Application
                                                        </>
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="destructive"
                                                    onClick={() => handleReject(selectedAdmin.id)}
                                                    disabled={processingAdminId === selectedAdmin.id}
                                                    className="flex-1"
                                                >
                                                    {processingAdminId === selectedAdmin.id ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <X className="w-4 h-4 mr-2" />
                                                            Reject Application
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {/* Additional Info */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-lg">Review Guidelines</CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-3 text-sm text-slate-600">
                                            <div className="flex gap-3">
                                                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                                                <p>Verify the applicant's identity and email address</p>
                                            </div>
                                            <div className="flex gap-3">
                                                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                                                <p>Ensure they have proper authorization to access teacher features</p>
                                            </div>
                                            <div className="flex gap-3">
                                                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                                                <p>Confirm their role within the educational institution</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            ) : (
                                <div className="mx-auto max-w-6xl space-y-6 p-6">
                                    <div>
                                        <h2 className="mb-2 text-2xl text-slate-900">Manage Accounts</h2>
                                        <p className="text-slate-600">View users and process account approvals</p>
                                    </div>

                                    <Tabs
                                        value={accountTab}
                                        onValueChange={(value) => {
                                            setAccountTab(value);
                                            setSelectedAdmin(null);
                                        }}
                                        className="space-y-4"
                                    >
                                        <TabsList>
                                            <TabsTrigger value="all-users">All Users</TabsTrigger>
                                            <TabsTrigger value="approval">Approval</TabsTrigger>
                                        </TabsList>

                                        <TabsContent value="all-users">
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle>All Users</CardTitle>
                                                    <CardDescription>
                                                        View the account information currently available to this dashboard.
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                    <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                                                        This list combines pending applicants with users found in repository data. Accounts without repository content may not appear because there is no all-users API yet.
                                                    </p>
                                                    {isLoadingAdmins || isLoadingFiles || isLoadingFolders ? (
                                                        <div className="flex items-center justify-center py-16">
                                                            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                                                        </div>
                                                    ) : allUsers.length === 0 ? (
                                                        <p className="py-12 text-center text-slate-600">No users are available.</p>
                                                    ) : (
                                                        <div className="overflow-x-auto rounded-lg border">
                                                            <Table>
                                                                <TableHeader>
                                                                    <TableRow>
                                                                        <TableHead>Name</TableHead>
                                                                        <TableHead>Email</TableHead>
                                                                        <TableHead>Role</TableHead>
                                                                        <TableHead>Status</TableHead>
                                                                        <TableHead className="text-right">Action</TableHead>
                                                                    </TableRow>
                                                                </TableHeader>
                                                                <TableBody>
                                                                    {allUsers.map((user) => (
                                                                        <TableRow key={user.id}>
                                                                            <TableCell className="font-medium">{user.full_name}</TableCell>
                                                                            <TableCell>{user.email || "—"}</TableCell>
                                                                            <TableCell>{user.role}</TableCell>
                                                                            <TableCell>
                                                                                <Badge variant={user.status === "Pending" ? "secondary" : "outline"}>
                                                                                    {user.status}
                                                                                </Badge>
                                                                            </TableCell>
                                                                            <TableCell className="text-right">
                                                                                <Button
                                                                                    variant="outline"
                                                                                    size="sm"
                                                                                    onClick={() => {
                                                                                        setSelectedUser(user);
                                                                                        setIsUserDetailsOpen(true);
                                                                                    }}
                                                                                >
                                                                                    <Eye aria-hidden="true" className="mr-2 h-4 w-4" />
                                                                                    View
                                                                                </Button>
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    ))}
                                                                </TableBody>
                                                            </Table>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </TabsContent>

                                        <TabsContent value="approval">
                                            <Tabs value={approvalTab} onValueChange={setApprovalTab} className="space-y-4">
                                                <TabsList>
                                                    <TabsTrigger value="pending">Pending ({pendingUsers.length})</TabsTrigger>
                                                    <TabsTrigger value="rejected">
                                                        Rejected ({rejectedApprovalHistory.length})
                                                    </TabsTrigger>
                                                </TabsList>

                                                <TabsContent value="pending">
                                                    <Card>
                                                        <CardHeader>
                                                            <CardTitle>Pending</CardTitle>
                                                            <CardDescription>Review teacher account requests.</CardDescription>
                                                        </CardHeader>
                                                        <CardContent>
                                                            {isLoadingAdmins ? (
                                                                <div className="flex items-center justify-center py-16">
                                                                    <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                                                                </div>
                                                            ) : pendingUsers.length === 0 ? (
                                                                <p className="py-16 text-center text-slate-600">No pending approvals.</p>
                                                            ) : (
                                                                <div className="overflow-x-auto rounded-lg border">
                                                                    <Table>
                                                                        <TableHeader>
                                                                            <TableRow>
                                                                                <TableHead>Applicant</TableHead>
                                                                                <TableHead>Email</TableHead>
                                                                                <TableHead>Submitted</TableHead>
                                                                                <TableHead className="text-right">Actions</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            {pendingUsers.map((admin) => (
                                                                                <TableRow
                                                                                    key={admin.id}
                                                                                    className="cursor-pointer hover:bg-slate-50"
                                                                                    onClick={() => setSelectedAdmin(admin)}
                                                                                >
                                                                                    <TableCell>
                                                                                        <div className="flex items-center gap-3">
                                                                                            <Avatar className="h-8 w-8">
                                                                                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-xs text-white">
                                                                                                    {getInitials(admin.full_name)}
                                                                                                </AvatarFallback>
                                                                                            </Avatar>
                                                                                            <span>{admin.full_name}</span>
                                                                                        </div>
                                                                                    </TableCell>
                                                                                    <TableCell>{admin.email}</TableCell>
                                                                                    <TableCell>{formatDate(admin.created_at || new Date().toISOString())}</TableCell>
                                                                                    <TableCell className="text-right">
                                                                                        <div className="flex items-center justify-end gap-2">
                                                                                            <Button
                                                                                                size="sm"
                                                                                                onClick={(event) => {
                                                                                                    event.stopPropagation();
                                                                                                    handleApprove(admin.id);
                                                                                                }}
                                                                                                disabled={processingAdminId === admin.id}
                                                                                                className="bg-green-600 hover:bg-green-700"
                                                                                            >
                                                                                                <Check aria-hidden="true" className="mr-1 h-3 w-3" />
                                                                                                Approve
                                                                                            </Button>
                                                                                            <Button
                                                                                                size="sm"
                                                                                                variant="destructive"
                                                                                                onClick={(event) => {
                                                                                                    event.stopPropagation();
                                                                                                    handleReject(admin.id);
                                                                                                }}
                                                                                                disabled={processingAdminId === admin.id}
                                                                                            >
                                                                                                <X aria-hidden="true" className="mr-1 h-3 w-3" />
                                                                                                Reject
                                                                                            </Button>
                                                                                        </div>
                                                                                    </TableCell>
                                                                                </TableRow>
                                                                            ))}
                                                                        </TableBody>
                                                                    </Table>
                                                                </div>
                                                            )}
                                                        </CardContent>
                                                    </Card>
                                                </TabsContent>

                                                <TabsContent value="rejected">
                                                    <Card>
                                                        <CardHeader>
                                                            <CardTitle>Rejected</CardTitle>
                                                            <CardDescription>Account requests that were rejected.</CardDescription>
                                                        </CardHeader>
                                                        <CardContent>
                                                            {rejectedApprovalHistory.length === 0 ? (
                                                                <p className="py-16 text-center text-slate-600">No rejected applications.</p>
                                                            ) : (
                                                                <div className="overflow-x-auto rounded-lg border">
                                                                    <Table>
                                                                        <TableHeader>
                                                                            <TableRow>
                                                                                <TableHead>Applicant</TableHead>
                                                                                <TableHead>Reviewed By</TableHead>
                                                                                <TableHead>Rejected On</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            {rejectedApprovalHistory.map((item) => (
                                                                                    <TableRow key={item.id}>
                                                                                        <TableCell className="font-medium">{item.user_name}</TableCell>
                                                                                        <TableCell>{item.performed_by}</TableCell>
                                                                                        <TableCell>{formatDateTime(item.created_at)}</TableCell>
                                                                                    </TableRow>
                                                                                ))}
                                                                        </TableBody>
                                                                    </Table>
                                                                </div>
                                                            )}
                                                        </CardContent>
                                                    </Card>
                                                </TabsContent>
                                            </Tabs>
                                        </TabsContent>
                                    </Tabs>
                                </div>
                            )}
                        </div>
                    ) : activeTab === 'logs' ? (
                        <div className="flex-1 overflow-auto p-6">
                            <div className="mx-auto max-w-6xl space-y-6">
                                <div>
                                    <h2 className="text-2xl text-slate-900 mb-2">Activity Logs</h2>
                                    <p className="text-slate-600">Example file activity across user accounts</p>
                                </div>
                                <Card>
                                    <CardContent className="divide-y p-0">
                                        <div className="border-b bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                            Static preview only — these sample events are not live user activity.
                                        </div>
                                        {sampleActivityLogs.map(item => (
                                            <div key={item.id} className="flex items-center gap-4 p-4">
                                                <Avatar className="h-10 w-10">
                                                    <AvatarFallback className="bg-slate-200 text-slate-700">
                                                        {getInitials(item.userName)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm text-slate-900">{item.userName}</p>
                                                    <p className="text-xs text-slate-500">{item.role} · {item.itemName}</p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <Badge variant="secondary">{item.action}</Badge>
                                                    <p className="mt-1 text-xs text-slate-500">{formatDateTime(item.timestamp)}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    ) : activeTab === 'archives' ? (
                        <div className="flex-1 overflow-auto p-6">
                            <div className="mx-auto max-w-6xl space-y-6">
                                <div>
                                    <h2 className="text-2xl text-slate-900 mb-2">Archives</h2>
                                    <p className="text-slate-600">Files and folders marked as archived in the repository</p>
                                </div>
                                {isLoadingFiles || isLoadingFolders ? (
                                    <div className="flex items-center justify-center py-16">
                                        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                                    </div>
                                ) : archivedItems.length === 0 ? (
                                    <Card>
                                        <CardContent className="py-16 text-center text-slate-600">
                                            No archived files or folders were returned by the repository.
                                        </CardContent>
                                    </Card>
                                ) : (
                                    <Card>
                                        <CardContent className="divide-y p-0">
                                            {archivedItems.map(item => (
                                                <div key={item.id} className="flex items-center gap-3 p-4">
                                                    {item.type === 'folder' ? (
                                                        <FolderIcon className="h-5 w-5 text-amber-500" aria-hidden="true" />
                                                    ) : (
                                                        <FileText className="h-5 w-5 text-blue-500" aria-hidden="true" />
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                                                        <p className="text-xs text-slate-500">{item.type === 'folder' ? 'Folder' : 'File'}</p>
                                                    </div>
                                                    {item.type === 'folder' ? (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => {
                                                                const folder = item.originalData as Folder;
                                                                setSelectedTeacherId(folder.user_id);
                                                                setCurrentFolderId(folder.id);
                                                                setActiveTab('dashboard');
                                                            }}
                                                        >
                                                            Open folder
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleDownloadFile(item.originalData as File)}
                                                        >
                                                            <Download className="mr-2 h-4 w-4" />
                                                            Download
                                                        </Button>
                                                    )}
                                                </div>
                                            ))}
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        </div>
                    ) : activeTab === 'setup-manager' ? (
                        <div className="flex-1 overflow-auto">
                            <React.Suspense
                                fallback={
                                    <p role="status" className="p-6 text-sm text-slate-600">
                                        Loading Setup Manager…
                                    </p>
                                }
                            >
                                <SetupManagerPage
                                    onOpenApprovals={() => {
                                        setAccountTab('approval');
                                        setSelectedAdmin(null);
                                        setActiveTab('manage-accounts');
                                    }}
                                />
                            </React.Suspense>
                        </div>
                    ) : activeTab === 'settings' ? (
                        <div className="flex-1 overflow-auto">
                            <SettingsPage />
                        </div>
                    ) : selectedTeacherId === null ? (
                        // Overview Content
                        <div className="flex-1 overflow-auto p-6">
                            <div className="max-w-6xl mx-auto space-y-6">
                                <div>
                                    <h2 className="text-2xl text-slate-900 mb-2">Repository Overview</h2>
                                    <p className="text-slate-600">System-wide statistics and information</p>
                                </div>

                                {/* Statistics Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card>
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm">Total Files</CardTitle>
                                            <FileText className="h-4 w-4 text-slate-500" />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl">{totalFiles}</div>
                                            <p className="text-xs text-slate-500 mt-1">Across all teachers</p>
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm">Total Folders</CardTitle>
                                            <FolderIcon className="h-4 w-4 text-slate-500" />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl">{totalFolders}</div>
                                            <p className="text-xs text-slate-500 mt-1">Organized structure</p>
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm">Active Teachers</CardTitle>
                                            <Users className="h-4 w-4 text-slate-500" />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl">{totalTeachers}</div>
                                            <p className="text-xs text-slate-500 mt-1">Contributing members</p>
                                        </CardContent>
                                    </Card>
                                </div>

                                {/* Teachers Grid */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>All Teachers</CardTitle>
                                        <CardDescription>Click a teacher to view their files</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {teachers.map((teacher) => {
                                                const teacherFolders = folders.filter(f => f.user_id === teacher.id);
                                                const teacherFiles = files.filter(f => f.user_id === teacher.id);
                                                return (
                                                    <button
                                                        key={teacher.id}
                                                        onClick={() => {
                                                            setSelectedTeacherId(teacher.id);
                                                            setCurrentFolderId(null);
                                                            setActiveTab('dashboard');
                                                        }}
                                                        className="p-4 rounded-lg border-2 border-dashed border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
                                                    >
                                                        <div className="flex items-center gap-3 mb-3">
                                                            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center text-white">
                                                                {getInitials(teacher.name)}
                                                            </div>
                                                            <div>
                                                                <p className="text-slate-900">{teacher.name}</p>
                                                                <p className="text-sm text-slate-500">Teacher</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4 text-sm text-slate-600">
                                                            <div className="flex items-center gap-1">
                                                                <FolderIcon className="w-4 h-4" />
                                                                {teacherFolders.length}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <FileText className="w-4 h-4" />
                                                                {teacherFiles.length}
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    ) : (
                        // File Explorer Content
                        <>
                            {/* File/Folder List */}
                            <div className="flex-1 overflow-auto p-6">
                                {isLoadingFiles || isLoadingFolders ? (
                                    <div className="flex items-center justify-center py-16">
                                        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                    </div>
                                ) : (
                                    <div className="space-y-6 max-w-6xl mx-auto">
                                        <Breadcrumb>
                                            <BreadcrumbList>
                                                <BreadcrumbItem>
                                                    {currentFolderId === null ? (
                                                        <BreadcrumbPage>
                                                            {selectedTeacher?.name || "Teacher Repository"}
                                                        </BreadcrumbPage>
                                                    ) : (
                                                        <BreadcrumbLink asChild>
                                                            <button
                                                                type="button"
                                                                onClick={() => setCurrentFolderId(null)}
                                                                className="inline-flex items-center gap-1"
                                                            >
                                                                <Home aria-hidden="true" className="h-4 w-4" />
                                                                {selectedTeacher?.name || "Teacher Repository"}
                                                            </button>
                                                        </BreadcrumbLink>
                                                    )}
                                                </BreadcrumbItem>
                                                {getBreadcrumbPath().map((folder, index, path) => (
                                                    <React.Fragment key={folder.id}>
                                                        <BreadcrumbSeparator>
                                                            <ChevronRight className="h-4 w-4" />
                                                        </BreadcrumbSeparator>
                                                        <BreadcrumbItem>
                                                            {index === path.length - 1 ? (
                                                                <BreadcrumbPage>{folder.folder_name}</BreadcrumbPage>
                                                            ) : (
                                                                <BreadcrumbLink asChild>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setCurrentFolderId(folder.id)}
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

                                        {/* View Controls and Search */}
                                        <div className="flex items-center justify-between gap-3 flex-wrap">
                                            <div className="flex-1 min-w-48">
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                    <Input
                                                        placeholder="Search files and folders..."
                                                        value={searchQuery}
                                                        onChange={(e) => {
                                                            setSearchQuery(e.target.value);
                                                            setPagination((prev) => ({
                                                                ...prev,
                                                                currentPage: 1,
                                                            }));
                                                        }}
                                                        className="pl-10"
                                                    />
                                                </div>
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
                                                <Select
                                                    value={sortBy}
                                                    onValueChange={(value) => setSortBy(value as any)}
                                                >
                                                    <SelectTrigger className="text-sm border rounded-md px-3 py-2 bg-white w-40">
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
                                                >
                                                    <ArrowUpDown className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Items List */}
                                        {(() => {
                                            const items: RepositoryItem[] = [];
                                            
                                            // Add current folders
                                            const currentFolders = getCurrentFolders();
                                            currentFolders.forEach(folder => {
                                                items.push(folderToRepositoryItem(folder));
                                            });
                                            
                                            // Add current files
                                            const currentFiles = getCurrentFiles();
                                            currentFiles.forEach(file => {
                                                items.push(fileToRepositoryItem(file));
                                            });
                                            
                                            // Apply filtering and sorting
                                            const processedItems = applyFilterAndSort(items);
                                            
                                            // Pagination
                                            const startIndex = (pagination.currentPage - 1) * pagination.itemsPerPage;
                                            const endIndex = startIndex + pagination.itemsPerPage;
                                            const paginatedItems = processedItems.slice(startIndex, endIndex);
                                            const totalPages = Math.ceil(processedItems.length / pagination.itemsPerPage);

                                            return (
                                                <>
                                                    {paginatedItems.length > 0 ? (
                                                        <>
                                                            {viewMode === "grid" ? (
                                                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                                                    {paginatedItems.map((item) => (
                                                                        <Card
                                                                            key={item.id}
                                                                            className="group relative cursor-pointer transition-all hover:shadow-md"
                                                                            onDoubleClick={() => {
                                                                                if (item.type === "folder") {
                                                                                    const folder = item.originalData as Folder;
                                                                                    setCurrentFolderId(folder.id!);
                                                                                } else {
                                                                                    const file = item.originalData as File;
                                                                                    handlePreviewFile(file);
                                                                                }
                                                                            }}
                                                                            onClick={() => {
                                                                                if (item.type === "file") {
                                                                                    const file = item.originalData as File;
                                                                                    handlePreviewFile(file);
                                                                                }
                                                                            }}
                                                                            onContextMenu={(e) => handleContextMenu(e, item)}
                                                                        >
                                                                            <CardContent className="p-4">
                                                                                <div className="flex flex-col items-center gap-3 text-center">
                                                                                    {item.type === "folder" ? (
                                                                                        <FolderIcon className="w-12 h-12 text-amber-500" />
                                                                                    ) : (
                                                                                        <div className="w-12 h-12 flex items-center justify-center">
                                                                                            {getFileIcon(item.fileType || "")}
                                                                                        </div>
                                                                                    )}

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
                                                                                <TableHead className="text-right">Actions</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            {paginatedItems.map((item) => (
                                                                                <TableRow
                                                                                    key={item.id}
                                                                                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                                                                                    onDoubleClick={() => {
                                                                                        if (item.type === "folder") {
                                                                                            const folder = item.originalData as Folder;
                                                                                            setCurrentFolderId(folder.id!);
                                                                                        } else {
                                                                                            const file = item.originalData as File;
                                                                                            handlePreviewFile(file);
                                                                                        }
                                                                                    }}
                                                                                    onClick={() => {
                                                                                        if (item.type === "file") {
                                                                                            const file = item.originalData as File;
                                                                                            handlePreviewFile(file);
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
                                                                                            <div>
                                                                                                {getFileIcon(item.fileType || "")}
                                                                                            </div>
                                                                                        )}
                                                                                    </TableCell>
                                                                                    <TableCell className="font-medium text-slate-900">
                                                                                        {item.name}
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
                                                                                    <TableCell className="text-right">
                                                                                        <div className="flex justify-end gap-2">
                                                                                            {item.type === "file" && isPreviewable((item.originalData as File).file_type) && (
                                                                                                <Button
                                                                                                    size="sm"
                                                                                                    variant="outline"
                                                                                                    onClick={(e) => {
                                                                                                        e.stopPropagation();
                                                                                                        handlePreviewFile(item.originalData as File);
                                                                                                    }}
                                                                                                    title="Preview File"
                                                                                                >
                                                                                                    <Eye className="w-4 h-4" />
                                                                                                </Button>
                                                                                            )}
                                                                                            {item.type === "file" && (
                                                                                                <Button
                                                                                                    size="sm"
                                                                                                    variant="outline"
                                                                                                    onClick={(e) => {
                                                                                                        e.stopPropagation();
                                                                                                        handleDownloadFile(item.originalData as File);
                                                                                                    }}
                                                                                                    title="Download File"
                                                                                                >
                                                                                                    <Download className="w-4 h-4" />
                                                                                                </Button>
                                                                                            )}
                                                                                        </div>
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
                                                                            ← Previous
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
                                                                            Next →
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <div className="text-center py-16">
                                                            <FolderOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                                            <p className="text-slate-600 mb-2">
                                                                {searchQuery ? "No matching files or folders" : "This folder is empty"}
                                                            </p>
                                                            <p className="text-sm text-slate-500">
                                                                {searchQuery ? "Try a different search term" : "No files or folders to display"}
                                                            </p>
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </main>
            </div>

            {/* Context Menu */}
            <ContextMenu
                visible={contextMenu.visible}
                x={contextMenu.x}
                y={contextMenu.y}
                item={contextMenu.item}
                onRename={() => {
                    setContextMenu({ visible: false, x: 0, y: 0, item: null });
                }}
                onDownload={(item) => {
                    if (item.type === "file") {
                        handleDownloadFile(item.originalData as File);
                    }
                }}
                onDelete={() => {
                    setContextMenu({ visible: false, x: 0, y: 0, item: null });
                }}
                onShare={() => {
                    setContextMenu({ visible: false, x: 0, y: 0, item: null });
                }}
                onDetails={handleDetails}
                onOpen={(item) => {
                    if (item.type === "folder") {
                        const folder = item.originalData as Folder;
                        setCurrentFolderId(folder.id!);
                    } else {
                        const file = item.originalData as File;
                        handlePreviewFile(file);
                    }
                }}
                onClose={() =>
                    setContextMenu({ visible: false, x: 0, y: 0, item: null })
                }
            />

            {/* Details Dialog */}
            <DetailsDialog
                open={detailsDialogOpen}
                onOpenChange={setDetailsDialogOpen}
                item={itemWithDetails}
            />
            <Dialog open={isPreviewOpen} onOpenChange={handleClosePreview}>
                <DialogContent className="max-w-4xl max-h-[90vh]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                {previewFile && getFileIcon(previewFile.file_type)}
                                <span className="truncate">{previewFile?.file_name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => previewFile && handleDownloadFile(previewFile)}
                                >
                                    <Download className="w-4 h-4 mr-1" />
                                    Download
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={handleClosePreview}
                                >
                                    <CloseIcon className="w-4 h-4" />
                                </Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 overflow-auto min-h-[400px] flex items-center justify-center bg-slate-50 rounded-lg">
                        {isLoadingPreview ? (
                            <div className="flex flex-col items-center gap-3">
                                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                <p className="text-slate-600">Loading preview...</p>
                            </div>
                        ) : previewFile ? (
                            renderPreviewContent()
                        ) : (
                            <div className="text-center text-slate-500">
                                <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                                <p>No file selected for preview</p>
                            </div>
                        )}
                    </div>

                    {previewFile && (
                        <div className="flex items-center justify-between text-sm text-slate-600 border-t pt-4">
                            <div>
                                <span className="font-medium">File Type:</span> {previewFile.file_type}
                            </div>
                            <div>
                                <span className="font-medium">Size:</span> {formatFileSize(previewFile.file_size)}
                            </div>
                            <div>
                                <span className="font-medium">Uploaded:</span> {formatDate(previewFile.created_at)}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            <Dialog open={isUserDetailsOpen} onOpenChange={setIsUserDetailsOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{selectedUser?.full_name || "User details"}</DialogTitle>
                        <DialogDescription>Account information</DialogDescription>
                    </DialogHeader>
                    {selectedUser && (
                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between gap-4 border-b pb-3">
                                <dt className="font-medium text-slate-600">Email</dt>
                                <dd className="break-all text-right">{selectedUser.email || "Not available"}</dd>
                            </div>
                            <div className="flex justify-between gap-4 border-b pb-3">
                                <dt className="font-medium text-slate-600">Role</dt>
                                <dd>{selectedUser.role}</dd>
                            </div>
                            <div className="flex justify-between gap-4 border-b pb-3">
                                <dt className="font-medium text-slate-600">Status</dt>
                                <dd>{selectedUser.status}</dd>
                            </div>
                            <div className="flex justify-between gap-4 border-b pb-3">
                                <dt className="font-medium text-slate-600">Created</dt>
                                <dd>{selectedUser.created_at ? formatDate(selectedUser.created_at) : "Not available"}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="font-medium text-slate-600">Updated</dt>
                                <dd>{selectedUser.updated_at ? formatDate(selectedUser.updated_at) : "Not available"}</dd>
                            </div>
                        </dl>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default AdminDashboardPage;