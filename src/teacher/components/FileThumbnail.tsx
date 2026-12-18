// components/FileThumbnail.tsx
import React, { useState, useEffect } from 'react';
import { FileText, Image, File, Loader2 } from "lucide-react";
import type { FileThumbnailProps } from '@/types/TeacherTypes'
export const FileThumbnail: React.FC<FileThumbnailProps> = ({
    file,
    className = "w-12 h-12",
    imageClassName = className,
    showLoader = true
}) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Reset states when file changes
    useEffect(() => {
        setImageError(false);
        setImageLoaded(false);
        setIsLoading(false);
    }, [file]);

    const getFileIcon = (fileType: string) => {
        const baseClass = `${className} text-blue-400`;

        if (fileType?.startsWith('image/')) {
            return <Image className={baseClass} />;
        }
        if (fileType === 'application/pdf') {
            return <FileText className={`${className} text-red-400`} />;
        }
        if (fileType?.startsWith('video/')) {
            return <FileText className={`${className} text-purple-400`} />;
        }
        if (fileType?.startsWith('audio/')) {
            return <FileText className={`${className} text-green-400`} />;
        }
        return <File className={baseClass} />;
    };

    const isImageFile = file.file_type?.startsWith('image/');

    const handleImageLoad = () => {
        setImageLoaded(true);
        setIsLoading(false);
    };

    const handleImageError = () => {
        setImageError(true);
        setImageLoaded(false);
        setIsLoading(false);
    };

    const handleImageLoadStart = () => {
        setIsLoading(true);
    };

    if (!isImageFile || imageError) {
        return getFileIcon(file.file_type);
    }

    return (
        <div className={`relative ${imageClassName}`}>
            {/* Loading spinner */}
            {isLoading && showLoader && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                </div>
            )}

            {/* Fallback icon (shown while loading or if image fails) */}
            {(!imageLoaded || isLoading) && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <Image className={`${className} text-blue-300 opacity-70`} />
                </div>
            )}

            {/* Actual image */}
            <img
                src={`https://api-sfrs.slarenasitsolutions.com/public/api/preview/files/${file.id}`}
                alt={file.file_name}
                className={`h-full w-full object-cover rounded-lg border border-gray-200 transition-all duration-200 ${imageLoaded && !isLoading ? 'opacity-100' : 'opacity-0'
                    }`}
                onLoad={handleImageLoad}
                onError={handleImageError}
                onLoadStart={handleImageLoadStart}
                loading="lazy"
            />
        </div>
    );
};