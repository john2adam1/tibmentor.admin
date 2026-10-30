
import api from '@/lib/api/axios';
import { FileUploadRes } from '@/types';

function extractUploadResult(data: any, file: File): FileUploadRes {
    let url = '';
    if (typeof data === 'string') {
        url = data;
    } else if (data?.url) {
        url = data.url;
    } else if (data?.Url) {
        url = data.Url;
    } else if (data?.data && typeof data.data === 'string') {
        url = data.data;
    } else if (data?.data?.url) {
        url = data.data.url;
    } else if (data?.data?.Url) {
        url = data.data.Url;
    }

    return {
        url,
        filename: file.name,
        size: file.size,
        mime_type: file.type,
        ...(typeof data === 'object' ? data : {}),
    };
}

async function postFile(endpoint: string, file: File): Promise<FileUploadRes> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<FileUploadRes | string>(endpoint, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });

    return extractUploadResult(response.data, file);
}

export const uploadService = {
    upload: async (file: File): Promise<FileUploadRes> => {
        return postFile('/file-upload', file);
    },

    uploadS3: async (file: File): Promise<FileUploadRes> => {
        return postFile('/file-upload-s3', file);
    },
};
