/**
 * useImageInput Hook
 *
 * Handles image input via paste, drag-drop, and file picker.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { PendingImage } from '../lib/types';

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export interface UseImageInputOptions {
  onError?: (error: string) => void;
  maxSizeBytes?: number;
  allowedTypes?: string[];
}

export interface UseImageInputResult {
  pendingImage: PendingImage | null;
  isDragging: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handlePaste: (e: React.ClipboardEvent) => void;
  handleDrop: (e: React.DragEvent) => void;
  handleDragOver: (e: React.DragEvent) => void;
  handleDragLeave: (e: React.DragEvent) => void;
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  openFilePicker: () => void;
  clearImage: () => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix: "data:image/png;base64,"
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function useImageInput(options: UseImageInputOptions = {}): UseImageInputResult {
  const {
    onError,
    maxSizeBytes = MAX_SIZE_BYTES,
    allowedTypes = ALLOWED_TYPES,
  } = options;

  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URLs on unmount or when image changes
  useEffect(() => {
    return () => {
      if (pendingImage?.previewUrl) {
        URL.revokeObjectURL(pendingImage.previewUrl);
      }
    };
  }, [pendingImage]);

  const processImageFile = useCallback(
    async (file: File) => {
      // Validate file type
      if (!allowedTypes.some((type) => file.type === type || file.type.startsWith(type.replace('/*', '/')))) {
        onError?.(`Invalid file type. Allowed: ${allowedTypes.join(', ')}`);
        return;
      }

      // Validate file size
      if (file.size > maxSizeBytes) {
        onError?.(`Image too large. Maximum size is ${Math.round(maxSizeBytes / 1024 / 1024)}MB`);
        return;
      }

      try {
        // Revoke previous URL if exists
        if (pendingImage?.previewUrl) {
          URL.revokeObjectURL(pendingImage.previewUrl);
        }

        // Create preview URL
        const previewUrl = URL.createObjectURL(file);

        // Convert to base64
        const base64 = await fileToBase64(file);

        setPendingImage({
          file,
          previewUrl,
          base64,
          mimeType: file.type,
        });
      } catch (err) {
        onError?.('Failed to process image');
      }
    },
    [allowedTypes, maxSizeBytes, onError, pendingImage?.previewUrl]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            processImageFile(file);
          }
          return; // Single image only
        }
      }
    },
    [processImageFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file?.type.startsWith('image/')) {
        processImageFile(file);
      }
    },
    [processImageFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        processImageFile(file);
      }
      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [processImageFile]
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const clearImage = useCallback(() => {
    if (pendingImage?.previewUrl) {
      URL.revokeObjectURL(pendingImage.previewUrl);
    }
    setPendingImage(null);
  }, [pendingImage?.previewUrl]);

  return {
    pendingImage,
    isDragging,
    fileInputRef,
    handlePaste,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleFileSelect,
    openFilePicker,
    clearImage,
  };
}
