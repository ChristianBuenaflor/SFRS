import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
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
    TrendingUp,
    UserCircle2,
    Mail,
    Clock,
    Shield,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Download,
    Eye,
    X as CloseIcon,
    FileImage,
    File as FileIcon,
    FileVideo,
    FileAudio,
    Archive
} from 'lucide-react';

import type { User, Folder, File, PendingUsersResponse, ApprovalHistoryItem, ApprovalHistoryResponse, ApiResponse, RepositoryResponse } from '@/types/adminTypes'


type ViewMode = 'pending' | 'history';

const AdminDashboardPage: React.FC = () => {
    const navigate = useNavigate();
    const [files, setFiles] = useState<File[]>([]);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const [approvalHistory, setApprovalHistory] = useState<ApprovalHistoryItem[]>([]);
    const [isLoadingFiles, setIsLoadingFiles] = useState(true);
    const [isLoadingFolders, setIsLoadingFolders] = useState(true);
    const [isLoadingAdmins, setIsLoadingAdmins] = useState(true);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [processingAdminId, setProcessingAdminId] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(null);
    const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
    const [approvalView, setApprovalView] = useState<ViewMode>('pending');
    const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
    const [activeTab, setActiveTab] = useState<string>('teachers');

    // Preview states
    const [previewFile, setPreviewFile] = useState<File | null>(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);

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
        setIsLoadingHistory(true);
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
        } finally {
            setIsLoadingHistory(false);
        }
    };

    useEffect(() => {
        fetchRepositories();
        fetchPendingUsers();
    }, []);

    const handleSearch = (query: string) => {
        setSearchQuery(query);
        fetchRepositories(query);
    };

    useEffect(() => {
        if (activeTab === 'approvals' && approvalView === 'history') {
            fetchApprovalHistory();
        }
    }, [activeTab, approvalView]);

    const handleApprove = async (id: number) => {
        setProcessingAdminId(id);
        try {
            const response = await principalService.approveUser(id);
            if (response.isSuccess) {
                toast.success('User approved successfully');
                fetchPendingUsers();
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
                fetchPendingUsers();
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
        if (!token) {
            toast.error("No token found. Please login again.");
            navigate("/");
            return;
        }

        try {
            await fetch('https://api-sfrs.slarenasitsolutions.com/public/api/logout', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            localStorage.removeItem("token");
            localStorage.removeItem("user");
            toast.success("Logged out successfully");
            navigate("/");
        } catch (error) {
            console.error('Logout error:', error);
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            toast.success("Logged out successfully");
            navigate("/");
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

    // Get breadcrumb path
    const getBreadcrumbPath = (): Folder[] => {
        const path: Folder[] = [];

        const findPath = (folders: Folder[], targetId: number | null, currentPath: Folder[]): boolean => {
            for (const folder of folders) {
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
            findPath(folders, currentFolderId, []);
        }

        return path;
    };

    // Get initials for avatar
    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase();
    };

    // Filter for search
    const filteredFolders = getCurrentFolders().filter(folder => folder.folder_name?.toLowerCase().includes(searchQuery.toLowerCase()));

    const filteredFiles = getCurrentFiles().filter(file => file.file_name.toLowerCase().includes(searchQuery.toLowerCase()));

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

    // Calculate approval stats
    const approvedThisMonth = approvalHistory.filter(item =>
        item.action === 'approved' &&
        new Date(item.created_at).getMonth() === new Date().getMonth()
    ).length;

    const rejectedThisMonth = approvalHistory.filter(item =>
        item.action === 'rejected' &&
        new Date(item.created_at).getMonth() === new Date().getMonth()
    ).length;

    const currentFolders = filteredFolders;
    const currentFiles = filteredFiles;
    const breadcrumbPath = getBreadcrumbPath();
    const selectedTeacher = teachers.find(t => t.id === selectedTeacherId);

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-10">
                <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-sm">
                            <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-slate-900">Principal Dashboard</h1>
                            <p className="text-sm text-slate-600">{Users?.name}</p>
                        </div>
                    </div>
                    <Button variant="outline" onClick={handleLogout}>
                        <LogOut className="w-4 h-4 mr-2" />
                        Logout
                    </Button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex h-[calc(100vh-73px)]">
                {/* Sidebar */}
                <aside className="w-64 bg-white border-r flex flex-col">
                    <div className="p-4 border-b">
                        <h2 className="text-sm text-slate-500 mb-3">Navigation</h2>
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="teachers" className="text-xs">
                                    <Users className="w-3 h-3 mr-1" />
                                    Teachers
                                </TabsTrigger>
                                <TabsTrigger value="approvals" className="text-xs relative">
                                    <TrendingUp className="w-3 h-3 mr-1" />
                                    Approvals
                                    {pendingUsers.length > 0 && (
                                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center">
                                            {pendingUsers.length}
                                        </span>
                                    )}
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <Tabs value={activeTab} className="flex-1 flex flex-col overflow-hidden">
                        <TabsContent value="teachers" className="flex-1 overflow-hidden mt-0">
                            <ScrollArea className="h-full">
                                <div className="p-2 space-y-1">
                                    {/* Overview Option */}
                                    <button
                                        onClick={() => {
                                            setSelectedTeacherId(null);
                                            setCurrentFolderId(null);
                                        }}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${selectedTeacherId === null
                                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                            : 'hover:bg-slate-50 text-slate-700'
                                            }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedTeacherId === null ? 'bg-blue-100' : 'bg-slate-100'
                                            }`}>
                                            <Home className="w-4 h-4" />
                                        </div>
                                        <span className="text-sm">Overview</span>
                                    </button>

                                    <Separator className="my-3" />

                                    {/* Teachers List */}
                                    {isLoadingFolders ? (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                                        </div>
                                    ) : (
                                        teachers.map((teacher) => {
                                            const teacherFolders = folders.filter(f => f.user_id === teacher.id);
                                            const teacherFiles = files.filter(f => f.user_id === teacher.id);
                                            const isSelected = selectedTeacherId === teacher.id;

                                            return (
                                                <button
                                                    key={teacher.id}
                                                    onClick={() => {
                                                        setSelectedTeacherId(teacher.id);
                                                        setCurrentFolderId(null);
                                                    }}
                                                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${isSelected
                                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                        : 'hover:bg-slate-50 text-slate-700'
                                                        }`}
                                                >
                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs ${isSelected
                                                        ? 'bg-gradient-to-br from-blue-500 to-blue-600'
                                                        : 'bg-gradient-to-br from-purple-500 to-pink-500'
                                                        }`}>
                                                        {getInitials(teacher.name)}
                                                    </div>
                                                    <div className="flex-1 text-left min-w-0">
                                                        <p className="text-sm truncate">{teacher.name}</p>
                                                        <p className="text-xs text-slate-500">
                                                            {teacherFolders.length}F • {teacherFiles.length}F
                                                        </p>
                                                    </div>
                                                    {isSelected && (
                                                        <ChevronRight className="w-4 h-4 flex-shrink-0" />
                                                    )}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </ScrollArea>
                        </TabsContent>

                        <TabsContent value="approvals" className="flex-1 overflow-hidden mt-0">
                            {/* Approvals Navigation */}
                            <div className="p-3 border-b">
                                <Tabs value={approvalView} onValueChange={(v) => setApprovalView(v as ViewMode)} className="w-full">
                                    <TabsList className="grid w-full grid-cols-2 h-8">
                                        <TabsTrigger value="pending" className="text-xs">
                                            Pending
                                            {pendingUsers.length > 0 && (
                                                <Badge variant="destructive" className="ml-1 h-4 px-1 text-[10px]">
                                                    {pendingUsers.length}
                                                </Badge>
                                            )}
                                        </TabsTrigger>
                                        <TabsTrigger value="history" className="text-xs">
                                            History
                                        </TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </div>

                            <ScrollArea className="h-full">
                                <div className="p-3">
                                    {approvalView === 'pending' ? (
                                        <div className="space-y-3">
                                            {isLoadingAdmins ? (
                                                <div className="flex items-center justify-center py-8">
                                                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                                                </div>
                                            ) : pendingUsers.length === 0 ? (
                                                <div className="text-center py-8">
                                                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                                        <CheckCircle2 className="w-6 h-6 text-green-600" />
                                                    </div>
                                                    <p className="text-sm text-slate-600">All caught up!</p>
                                                    <p className="text-xs text-slate-500 mt-1">No pending approvals</p>
                                                </div>
                                            ) : (
                                                pendingUsers.map((admin) => (
                                                    <button
                                                        key={admin.id}
                                                        onClick={() => setSelectedAdmin(admin)}
                                                        className={`w-full p-3 border rounded-lg transition-all text-left ${selectedAdmin?.id === admin.id
                                                            ? 'bg-blue-50 border-blue-300'
                                                            : 'bg-white hover:border-slate-300'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <Avatar className="w-8 h-8">
                                                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-xs">
                                                                    {getInitials(admin.full_name)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm truncate">{admin.full_name}</p>
                                                                <p className="text-xs text-slate-500 truncate">{admin.email}</p>
                                                            </div>
                                                        </div>
                                                        <Badge variant="secondary" className="text-xs">
                                                            Pending
                                                        </Badge>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {isLoadingHistory ? (
                                                <div className="flex items-center justify-center py-8">
                                                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                                                </div>
                                            ) : approvalHistory.length === 0 ? (
                                                <div className="text-center py-8">
                                                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                                        <Clock className="w-6 h-6 text-slate-400" />
                                                    </div>
                                                    <p className="text-sm text-slate-600">No approval history</p>
                                                    <p className="text-xs text-slate-500 mt-1">Approval actions will appear here</p>
                                                </div>
                                            ) : (
                                                approvalHistory.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="p-3 border rounded-lg bg-white"
                                                    >
                                                        <div className="flex items-start gap-2 mb-2">
                                                            <Avatar className="w-8 h-8">
                                                                <AvatarFallback className="bg-slate-200 text-slate-700 text-xs">
                                                                    {getInitials(item.user_name)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm truncate">{item.user_name}</p>
                                                                <p className="text-xs text-slate-500 truncate">By: {item.performed_by}</p>
                                                            </div>
                                                            {item.action === 'approved' ? (
                                                                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                                                            ) : (
                                                                <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-slate-500">
                                                            <p>{formatDateTime(item.created_at)}</p>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>
                        </TabsContent>
                    </Tabs>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 flex flex-col overflow-hidden">
                    {activeTab === 'approvals' ? (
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
                                // Approvals Overview
                                <div className="p-6 max-w-6xl mx-auto">
                                    <div className="mb-6">
                                        <h2 className="text-2xl text-slate-900 mb-2">Teacher Approvals</h2>
                                        <p className="text-slate-600">Review and manage teacher account requests</p>
                                    </div>

                                    {/* Stats Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                        <Card>
                                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                                <CardTitle className="text-sm">Pending Requests</CardTitle>
                                                <Clock className="h-4 w-4 text-slate-500" />
                                            </CardHeader>
                                            <CardContent>
                                                <div className="text-2xl">{pendingUsers.length}</div>
                                                <p className="text-xs text-slate-500 mt-1">Awaiting review</p>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                                <CardTitle className="text-sm">Approved This Month</CardTitle>
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                            </CardHeader>
                                            <CardContent>
                                                <div className="text-2xl">{approvedThisMonth}</div>
                                                <p className="text-xs text-slate-500 mt-1">Successfully processed</p>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                                <CardTitle className="text-sm">Rejected This Month</CardTitle>
                                                <XCircle className="h-4 w-4 text-red-500" />
                                            </CardHeader>
                                            <CardContent>
                                                <div className="text-2xl">{rejectedThisMonth}</div>
                                                <p className="text-xs text-slate-500 mt-1">Declined applications</p>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    {/* Pending Approvals Table */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Pending Applications</CardTitle>
                                            <CardDescription>Click on an application to review details</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {isLoadingAdmins ? (
                                                <div className="flex items-center justify-center py-16">
                                                    <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                                </div>
                                            ) : pendingUsers.length === 0 ? (
                                                <div className="text-center py-16">
                                                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                                                    </div>
                                                    <p className="text-slate-600 mb-2">All applications reviewed!</p>
                                                    <p className="text-sm text-slate-500">No pending approvals at the moment</p>
                                                </div>
                                            ) : (
                                                <div className="border rounded-lg overflow-hidden">
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>Applicant</TableHead>
                                                                <TableHead>Email</TableHead>
                                                                <TableHead>Role</TableHead>
                                                                <TableHead>Status</TableHead>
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
                                                                            <Avatar className="w-8 h-8">
                                                                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-xs">
                                                                                    {getInitials(admin.full_name)}
                                                                                </AvatarFallback>
                                                                            </Avatar>
                                                                            <span>{admin.full_name}</span>
                                                                        </div>
                                                                    </TableCell>
                                                                    <TableCell>{admin.email}</TableCell>
                                                                    <TableCell>
                                                                        <Badge>Teacher</Badge>
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <Badge variant="secondary">Pending</Badge>
                                                                    </TableCell>
                                                                    <TableCell>{formatDate(admin.created_at || new Date().toISOString())}</TableCell>
                                                                    <TableCell className="text-right">
                                                                        <div className="flex items-center justify-end gap-2">
                                                                            <Button
                                                                                size="sm"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleApprove(admin.id);
                                                                                }}
                                                                                disabled={processingAdminId === admin.id}
                                                                                className="bg-green-600 hover:bg-green-700"
                                                                            >
                                                                                <Check className="w-3 h-3 mr-1" />
                                                                                Approve
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="destructive"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleReject(admin.id);
                                                                                }}
                                                                                disabled={processingAdminId === admin.id}
                                                                            >
                                                                                <X className="w-3 h-3 mr-1" />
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

                                    {/* Recent History */}
                                    {approvalHistory.length > 0 && (
                                        <Card className="mt-6">
                                            <CardHeader>
                                                <CardTitle>Recent Activity</CardTitle>
                                                <CardDescription>Recently processed applications</CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="space-y-3">
                                                    {approvalHistory.slice(0, 5).map((item) => (
                                                        <div
                                                            key={item.id}
                                                            className="flex items-center gap-4 p-4 border rounded-lg"
                                                        >
                                                            <Avatar className="w-10 h-10">
                                                                <AvatarFallback className="bg-slate-200 text-slate-700">
                                                                    {getInitials(item.user_name)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="flex-1">
                                                                <p className="text-sm">{item.user_name}</p>
                                                                <p className="text-xs text-slate-500">By: {item.performed_by}</p>
                                                            </div>
                                                            <div className="text-right">
                                                                {item.action === 'approved' ? (
                                                                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                                                                        Approved
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge variant="destructive">Rejected</Badge>
                                                                )}
                                                                <p className="text-xs text-slate-500 mt-1">
                                                                    {formatDateTime(item.created_at)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    )}
                                </div>
                            )}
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
                                                            setActiveTab('teachers');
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
                            {/* Toolbar */}
                            <div className="p-4 bg-white border-b space-y-3">
                                {/* Breadcrumb */}
                                <Breadcrumb>
                                    <BreadcrumbList>
                                        <BreadcrumbItem>
                                            <BreadcrumbLink
                                                onClick={() => setCurrentFolderId(null)}
                                                className="flex items-center gap-1 cursor-pointer hover:text-blue-600"
                                            >
                                                <UserCircle2 className="w-4 h-4" />
                                                {selectedTeacher?.name}
                                            </BreadcrumbLink>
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
                                                        <BreadcrumbLink
                                                            onClick={() => setCurrentFolderId(folder.id!)}
                                                            className="cursor-pointer hover:text-blue-600"
                                                        >
                                                            {folder.folder_name}
                                                        </BreadcrumbLink>
                                                    )}
                                                </BreadcrumbItem>
                                            </React.Fragment>
                                        ))}
                                    </BreadcrumbList>
                                </Breadcrumb>

                                {/* Search */}
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <Input
                                        placeholder="Search files and folders..."
                                        value={searchQuery}
                                        onChange={(e) => handleSearch(e.target.value)}
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            {/* File/Folder List */}
                            <div className="flex-1 overflow-auto p-6">
                                {isLoadingFiles || isLoadingFolders ? (
                                    <div className="flex items-center justify-center py-16">
                                        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                    </div>
                                ) : (
                                    <div className="space-y-6 max-w-6xl mx-auto">
                                        {/* Folders Grid */}
                                        {currentFolders.length > 0 && (
                                            <div>
                                                <h3 className="text-sm text-slate-500 mb-3 flex items-center gap-2">
                                                    <FolderIcon className="w-4 h-4" />
                                                    Folders
                                                </h3>
                                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                                                    {currentFolders.map((folder) => (
                                                        <button
                                                            key={folder.id}
                                                            onDoubleClick={() => setCurrentFolderId(folder.id!)}
                                                            className="group relative border rounded-lg p-4 hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer"
                                                        >
                                                            <div className="flex flex-col items-center gap-2">
                                                                <FolderIcon className="w-12 h-12 text-amber-500" />
                                                                <span className="text-sm text-center break-words w-full">
                                                                    {folder.folder_name}
                                                                </span>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Files List */}
                                        {currentFiles.length > 0 && (
                                            <div>
                                                <h3 className="text-sm text-slate-500 mb-3 flex items-center gap-2">
                                                    <FileText className="w-4 h-4" />
                                                    Files
                                                </h3>
                                                <div className="border rounded-lg overflow-hidden bg-white">
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>File Name</TableHead>
                                                                <TableHead>Type</TableHead>
                                                                <TableHead>Size</TableHead>
                                                                <TableHead>Uploaded</TableHead>
                                                                <TableHead className="text-right">Actions</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {currentFiles.map((file) => (
                                                                <TableRow key={file.id}>
                                                                    <TableCell className="flex items-center gap-2">
                                                                        {getFileIcon(file.file_type)}
                                                                        {file.file_name}
                                                                    </TableCell>
                                                                    <TableCell>{file.file_type}</TableCell>
                                                                    <TableCell>{formatFileSize(file.file_size)}</TableCell>
                                                                    <TableCell>{formatDate(file.created_at)}</TableCell>
                                                                    <TableCell className="text-right">
                                                                        <div className="flex justify-end gap-2">
                                                                            {isPreviewable(file.file_type) && (
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    onClick={() => handlePreviewFile(file)}
                                                                                    title="Preview File"
                                                                                >
                                                                                    <Eye className="w-4 h-4" />
                                                                                </Button>
                                                                            )}
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                onClick={() => handleDownloadFile(file)}
                                                                                title="Download File"
                                                                            >
                                                                                <Download className="w-4 h-4" />
                                                                            </Button>
                                                                        </div>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </div>
                                            </div>
                                        )}

                                        {/* Empty State */}
                                        {currentFolders.length === 0 && currentFiles.length === 0 && (
                                            <div className="text-center py-16">
                                                <FolderOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                                <p className="text-slate-600 mb-2">This folder is empty</p>
                                                <p className="text-sm text-slate-500">No files or folders to display</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </main>
            </div>

            {/* File Preview Dialog */}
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
        </div>
    );
};

export default AdminDashboardPage;