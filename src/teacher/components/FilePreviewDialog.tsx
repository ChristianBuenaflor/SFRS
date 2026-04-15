// components/FilePreviewDialog.tsx
import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, FileText, Image, File, Edit } from "lucide-react";

interface FilePreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    file: any;
    onDownload: (file: any) => void;
    onRename: (file: any) => void;
}

export const FilePreviewDialog: React.FC<FilePreviewDialogProps> = ({
    open,
    onOpenChange,
    file,
    onDownload,
    onRename,
}) => {
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (file && open) {
            setIsLoading(true);
            setHasError(false);
        }
    }, [file, open]);

    const handleLoad = () => {
        setIsLoading(false);
    };

    const handleError = () => {
        setIsLoading(false);
        setHasError(true);
    };

    if (!file) return null;

    const getFileIcon = (fileType: string) => {
        if (fileType.startsWith('image/')) {
            return <Image className="w-16 h-16 text-blue-500" />;
        }
        if (fileType === 'application/pdf') {
            return <FileText className="w-16 h-16 text-red-500" />;
        }
        return <File className="w-16 h-16 text-gray-500" />;
    };

    const canPreview = file.file_type.startsWith('image/') || file.file_type === 'application/pdf';

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Construct the preview URL using the preview endpoint
    const previewUrl = `https://api-sfrs.slarenasitsolutions.com/public/api/preview/files/${file.id}`;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[60vh] p-4">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {getFileIcon(file.file_type)}
                        <div className="flex-1">
                            <p className="text-lg truncate">{file.file_name}</p>
                            <p className="text-sm text-gray-500 font-normal">
                                {file.file_type} • {formatFileSize(file.file_size)}
                            </p>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="flex justify-center items-center bg-gray-100 rounded-lg p-4 min-h-[250px] max-h-[350px] overflow-hidden">
                    {hasError ? (
                        <div className="flex flex-col items-center justify-center text-center">
                            <FileText className="w-16 h-16 text-gray-400 mb-3" />
                            <p className="text-gray-500 text-base">Preview not available</p>
                            <p className="text-gray-400 text-sm mt-1">
                                Failed to load preview for this file.
                            </p>
                            <Button className="mt-3" onClick={() => onDownload(file)}>
                                <Download className="w-4 h-4 mr-2" /> Download File
                            </Button>
                        </div>
                    ) : (
                        <>
                            {canPreview ? (
                                <>
                                    {file.file_type.startsWith("image/") ? (
                                        <img
                                            src={previewUrl}
                                            alt={file.file_name}
                                            className={` max-h-[150px] object-contain transition-opacity duration-200 ${isLoading ? "opacity-0" : "opacity-100"
                                                }`}
                                            onLoad={handleLoad}
                                            onError={handleError}
                                        />
                                    ) : file.file_type === "application/pdf" ? (
                                        <iframe
                                            src={previewUrl}
                                            className={`w-full h-[300px] border-0 transition-opacity duration-200 ${isLoading ? "opacity-0" : "opacity-100"
                                                }`}
                                            title={file.file_name}
                                            onLoad={handleLoad}
                                            onError={handleError}
                                        />
                                    ) : null}
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-center">
                                    <FileText className="w-16 h-16 text-gray-400 mb-3" />
                                    <p className="text-gray-500 text-base">Preview not available</p>
                                    <p className="text-gray-400 text-sm mt-1">
                                        This file type cannot be previewed
                                    </p>
                                    <Button className="mt-3" onClick={() => onDownload(file)}>
                                        <Download className="w-4 h-4 mr-2" /> Download File
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="flex gap-2 justify-end pt-3 border-t mt-3">
                    <Button variant="outline" onClick={() => onRename(file)}>
                        <Edit className="w-4 h-4 mr-2" /> Rename
                    </Button>
                    <Button onClick={() => onDownload(file)}>
                        <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                </div>
            </DialogContent>
        </Dialog>

    );
};