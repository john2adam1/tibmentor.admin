
import api from '@/lib/api/axios';
import {
    Test,
    TestCreateBody,
    TestUpdateBody,
    TestQuestionCreateBody,
    TestQuestionUpdateBody,
    TestImportResult,
    PaginatedResponse,
} from '@/types';

const RESOURCE_URL = 'test';

function unwrapList(raw: any, page: number, limit: number): PaginatedResponse<Test> {
    const data = raw.data || raw.tests || raw.items || [];
    const total = raw.total || raw.count || raw.meta?.total_items || data.length;

    return {
        data,
        total,
        page: raw.page || page,
        limit: raw.limit || limit,
        total_page: raw.total_page || raw.total_pages || raw.meta?.total_pages || Math.ceil(total / limit),
        has_next: raw.has_next ?? false,
        has_previous: raw.has_previous ?? false,
    };
}

export const testService = {
    getAll: async (lessonId?: string, page = 1, limit = 10): Promise<PaginatedResponse<Test>> => {
        const params: Record<string, unknown> = { page, limit };
        if (lessonId) params.lesson_id = lessonId;

        const response = await api.get<any>(RESOURCE_URL, { params });
        return unwrapList(response.data, page, limit);
    },

    getById: async (id: string): Promise<Test> => {
        const response = await api.get<any>(`${RESOURCE_URL}/${id}`);
        const raw = response.data;
        return raw.data || raw.test || raw;
    },

    create: async (data: TestCreateBody): Promise<{ id: string; message?: string }> => {
        const response = await api.post<any>(RESOURCE_URL, data);
        const raw = response.data;
        return {
            id: raw.Id || raw.id || raw.data?.Id || raw.data?.id,
            message: raw.message,
        };
    },

    update: async (id: string, data: TestUpdateBody): Promise<void> => {
        await api.put(`${RESOURCE_URL}/${id}/update`, data);
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`${RESOURCE_URL}/${id}/delete`);
    },

    addQuestion: async (testId: string, data: TestQuestionCreateBody): Promise<void> => {
        await api.post(`${RESOURCE_URL}/${testId}/question`, data);
    },

    updateQuestion: async (questionId: string, data: TestQuestionUpdateBody): Promise<void> => {
        await api.put(`${RESOURCE_URL}/question/${questionId}/update`, data);
    },

    deleteQuestion: async (questionId: string): Promise<void> => {
        await api.delete(`${RESOURCE_URL}/question/${questionId}/delete`);
    },

    downloadImportTemplate: async (): Promise<Blob> => {
        const response = await api.get(`${RESOURCE_URL}/import-template`, {
            responseType: 'blob',
        });
        return response.data;
    },

    importQuestions: async (testId: string, file: File): Promise<TestImportResult> => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post<TestImportResult>(`${RESOURCE_URL}/${testId}/import`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },
};
