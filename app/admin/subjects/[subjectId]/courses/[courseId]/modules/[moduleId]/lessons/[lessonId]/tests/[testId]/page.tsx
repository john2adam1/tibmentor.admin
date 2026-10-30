'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Test, TestQuestion, TestOption, MultilangText } from '@/types';
import { testService } from '@/services/test.service';
import { uploadService } from '@/services/upload.service';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { MultilangInput } from '@/components/ui/MultilangInput';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/notifyReminder';
import { getMultilangValue } from '@/lib/utils/multilang';

interface QuestionDraft {
    text: string;
    image_url: string;
    order_num?: number;
    options: TestOption[];
}

const emptyQuestion = (): QuestionDraft => ({
    text: '',
    image_url: '',
    options: [
        { text: '', is_correct: true },
        { text: '', is_correct: false },
    ],
});

function validateQuestion(draft: QuestionDraft): string | null {
    if (!draft.text.trim()) return 'Savol matnini kiriting';
    const filled = draft.options.filter((option) => option.text.trim());
    if (filled.length < 2) return 'Kamida 2 ta variant bo\'lishi kerak';
    const correctCount = filled.filter((option) => option.is_correct).length;
    if (correctCount !== 1) return 'Aniq 1 ta to\'g\'ri javob tanlang';
    return null;
}

export default function TestDetailPage() {
    const params = useParams();
    const router = useRouter();
    const subjectId = params.subjectId as string;
    const courseId = params.courseId as string;
    const moduleId = params.moduleId as string;
    const lessonId = params.lessonId as string;
    const testId = params.testId as string;

    const [test, setTest] = useState<Test | null>(null);
    const [loading, setLoading] = useState(true);
    const [savingMeta, setSavingMeta] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [importing, setImporting] = useState(false);
    const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState<TestQuestion | null>(null);
    const [questionDraft, setQuestionDraft] = useState<QuestionDraft>(emptyQuestion());
    const [metaForm, setMetaForm] = useState({
        title: { uz: '', ru: '', en: '' } as MultilangText,
        time_limit_sec: '',
        order_num: 1,
    });

    const lessonPath = `/admin/subjects/${subjectId}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`;

    const loadTest = async () => {
        try {
            setLoading(true);
            const data = await testService.getById(testId);
            setTest(data);
            setMetaForm({
                title: data.title || { uz: '', ru: '', en: '' },
                time_limit_sec: data.time_limit_sec != null ? String(data.time_limit_sec) : '',
                order_num: data.order_num || 1,
            });
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Testni yuklashda xatolik'));
            router.push(lessonPath);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (testId) loadTest();
    }, [testId]);

    const questions = test?.questions || [];

    const handleSaveMeta = async (e: React.FormEvent) => {
        e.preventDefault();
        const titleUz = metaForm.title.uz?.trim() || '';
        const titleRu = metaForm.title.ru?.trim() || '';
        const titleEn = metaForm.title.en?.trim() || '';
        if (!titleUz || !titleRu || !titleEn) {
            toast.error('Test nomini barcha tillarda to\'ldiring');
            return;
        }

        const timeLimit = metaForm.time_limit_sec.trim() === ''
            ? null
            : Number(metaForm.time_limit_sec);

        if (timeLimit !== null && (Number.isNaN(timeLimit) || timeLimit < 0)) {
            toast.error('Vaqt chegarasi noto\'g\'ri');
            return;
        }

        try {
            setSavingMeta(true);
            await testService.update(testId, {
                title: { uz: titleUz, ru: titleRu, en: titleEn },
                time_limit_sec: timeLimit,
                order_num: metaForm.order_num,
            });
            toast.success('Test saqlandi');
            loadTest();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Testni saqlashda xatolik'));
        } finally {
            setSavingMeta(false);
        }
    };

    const openQuestionModal = (question?: TestQuestion) => {
        if (question) {
            setEditingQuestion(question);
            setQuestionDraft({
                text: question.text || '',
                image_url: question.image_url || '',
                order_num: question.order_num,
                options: question.options?.length
                    ? question.options.map((option) => ({ text: option.text, is_correct: option.is_correct }))
                    : emptyQuestion().options,
            });
        } else {
            setEditingQuestion(null);
            setQuestionDraft(emptyQuestion());
        }
        setIsQuestionModalOpen(true);
    };

    const handleOptionChange = (index: number, field: 'text' | 'is_correct', value: string | boolean) => {
        setQuestionDraft((prev) => {
            const options = prev.options.map((option, optionIndex) => {
                if (field === 'is_correct') {
                    return { ...option, is_correct: optionIndex === index };
                }
                if (optionIndex === index) {
                    return { ...option, text: String(value) };
                }
                return option;
            });
            return { ...prev, options };
        });
    };

    const addOption = () => {
        setQuestionDraft((prev) => ({
            ...prev,
            options: [...prev.options, { text: '', is_correct: false }],
        }));
    };

    const removeOption = (index: number) => {
        setQuestionDraft((prev) => {
            if (prev.options.length <= 2) return prev;
            const options = prev.options.filter((_, optionIndex) => optionIndex !== index);
            if (!options.some((option) => option.is_correct) && options[0]) {
                options[0] = { ...options[0], is_correct: true };
            }
            return { ...prev, options };
        });
    };

    const handleQuestionImageUpload = async (file: File) => {
        try {
            setUploading(true);
            const result = await uploadService.upload(file);
            setQuestionDraft((prev) => ({ ...prev, image_url: result.url }));
            toast.success('Rasm yuklandi');
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Rasm yuklashda xatolik'));
        } finally {
            setUploading(false);
        }
    };

    const handleSaveQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateQuestion(questionDraft);
        if (error) {
            toast.error(error);
            return;
        }

        const payload = {
            text: questionDraft.text.trim(),
            image_url: questionDraft.image_url || '',
            options: questionDraft.options
                .filter((option) => option.text.trim())
                .map((option) => ({ text: option.text.trim(), is_correct: option.is_correct })),
            ...(editingQuestion ? { order_num: questionDraft.order_num } : {}),
        };

        try {
            if (editingQuestion?.id) {
                await testService.updateQuestion(editingQuestion.id, payload);
                toast.success('Savol yangilandi');
            } else {
                await testService.addQuestion(testId, payload);
                toast.success('Savol qo\'shildi');
            }
            setIsQuestionModalOpen(false);
            loadTest();
        } catch (err) {
            toast.error(getApiErrorMessage(err, 'Savolni saqlashda xatolik'));
        }
    };

    const handleDeleteQuestion = async (question: TestQuestion) => {
        if (!question.id) return;
        if (!confirm('Ushbu savolni o\'chirishni xohlaysizmi?')) return;
        try {
            await testService.deleteQuestion(question.id);
            toast.success('Savol o\'chirildi');
            loadTest();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Savolni o\'chirishda xatolik'));
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            const blob = await testService.downloadImportTemplate();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'test_template.xlsx';
            link.click();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Namuna faylni yuklab bo\'lmadi'));
        }
    };

    const handleImport = async (file: File) => {
        try {
            setImporting(true);
            const result = await testService.importQuestions(testId, file);
            toast.success(`${result.imported} ta savol import qilindi`);
            loadTest();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Excel importida xatolik'));
        } finally {
            setImporting(false);
        }
    };

    if (loading) {
        return <div className="text-center py-8">Yuklanmoqda...</div>;
    }

    if (!test) return null;

    return (
        <div className="space-y-6">
            <Breadcrumb
                items={[
                    { label: 'Fanlar', href: '/admin/subjects' },
                    { label: 'Dars', href: lessonPath },
                    { label: getMultilangValue(test.title) || 'Test' },
                ]}
            />

            <div className="flex justify-between items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        {getMultilangValue(test.title) || 'Test'}
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        {questions.length} ta savol
                        {' · '}
                        {test.time_limit_sec ? `${test.time_limit_sec} soniya` : 'Vaqt cheklanmagan'}
                    </p>
                </div>
                <Button variant="outline" onClick={() => router.push(lessonPath)}>
                    Darsga qaytish
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Test sozlamalari</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSaveMeta} className="space-y-4">
                        <MultilangInput
                            label="Nom"
                            value={metaForm.title}
                            onChange={(title) => setMetaForm({ ...metaForm, title })}
                            required
                        />
                        <Input
                            label="Vaqt chegarasi (soniya)"
                            type="number"
                            min={0}
                            value={metaForm.time_limit_sec}
                            onChange={(e) => setMetaForm({ ...metaForm, time_limit_sec: e.target.value })}
                            placeholder="Bo'sh = cheklanmagan"
                        />
                        <Input
                            label="Tartib raqami"
                            type="number"
                            value={metaForm.order_num}
                            onChange={(e) => setMetaForm({ ...metaForm, order_num: parseInt(e.target.value) || 1 })}
                        />
                        <div className="flex justify-end">
                            <Button type="submit" disabled={savingMeta}>
                                {savingMeta ? 'Saqlanmoqda...' : 'Saqlash'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex flex-wrap justify-between items-center gap-3">
                        <div>
                            <CardTitle>Savollar</CardTitle>
                            <CardDescription>Har savolda kamida 2 variant va aniq 1 to'g'ri javob bo'lishi kerak.</CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" onClick={handleDownloadTemplate}>
                                Namuna Excel
                            </Button>
                            <input
                                id="test-import-file"
                                type="file"
                                accept=".xlsx,.xls"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleImport(file);
                                    e.target.value = '';
                                }}
                            />
                            <Button
                                variant="outline"
                                disabled={importing}
                                onClick={() => document.getElementById('test-import-file')?.click()}
                            >
                                {importing ? 'Import...' : 'Excel import'}
                            </Button>
                            <Button onClick={() => openQuestionModal()}>Savol qo'shish</Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {questions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Hali savol yo'q. Qo'lda qo'shing yoki Excel'dan import qiling.</p>
                    ) : (
                        <div className="space-y-3">
                            {questions.map((question, index) => (
                                <Card key={question.id || index}>
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex justify-between gap-4">
                                            <div>
                                                <p className="font-medium">{index + 1}. {question.text}</p>
                                                {question.image_url && (
                                                    <img src={question.image_url} alt="" className="mt-2 h-24 rounded object-cover" />
                                                )}
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                <Button size="sm" variant="outline" onClick={() => openQuestionModal(question)}>
                                                    Tahrirlash
                                                </Button>
                                                <Button size="sm" variant="destructive" onClick={() => handleDeleteQuestion(question)}>
                                                    O'chirish
                                                </Button>
                                            </div>
                                        </div>
                                        <ul className="space-y-1">
                                            {(question.options || []).map((option, optionIndex) => (
                                                <li key={option.id || optionIndex} className="text-sm flex items-center gap-2">
                                                    <Badge variant={option.is_correct ? 'success' : 'outline'}>
                                                        {String.fromCharCode(65 + optionIndex)}
                                                    </Badge>
                                                    <span className={option.is_correct ? 'font-medium' : ''}>{option.text}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Modal
                isOpen={isQuestionModalOpen}
                onClose={() => setIsQuestionModalOpen(false)}
                title={editingQuestion ? 'Savolni tahrirlash' : 'Savol qo\'shish'}
                maxWidth="max-w-3xl"
            >
                <form onSubmit={handleSaveQuestion} className="space-y-4">
                    <Textarea
                        label="Savol"
                        value={questionDraft.text}
                        onChange={(e) => setQuestionDraft({ ...questionDraft, text: e.target.value })}
                        required
                    />
                    <div>
                        <label className="block text-sm font-medium mb-2">Rasm (ixtiyoriy)</label>
                        <div className="flex gap-2">
                            <Input
                                value={questionDraft.image_url}
                                onChange={(e) => setQuestionDraft({ ...questionDraft, image_url: e.target.value })}
                                placeholder="Rasm URL"
                            />
                            <input
                                id="question-image-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleQuestionImageUpload(file);
                                }}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={uploading}
                                onClick={() => document.getElementById('question-image-upload')?.click()}
                            >
                                {uploading ? 'Yuklanmoqda...' : 'Yuklash'}
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium">Variantlar</label>
                            <Button type="button" size="sm" variant="outline" onClick={addOption}>
                                Variant qo'shish
                            </Button>
                        </div>
                        {questionDraft.options.map((option, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <input
                                    type="radio"
                                    name="correct-option"
                                    checked={option.is_correct}
                                    onChange={() => handleOptionChange(index, 'is_correct', true)}
                                />
                                <span className="w-6 text-sm font-medium">{String.fromCharCode(65 + index)}</span>
                                <Input
                                    className="mb-0"
                                    value={option.text}
                                    onChange={(e) => handleOptionChange(index, 'text', e.target.value)}
                                    placeholder={`${String.fromCharCode(65 + index)} varianti`}
                                />
                                {questionDraft.options.length > 2 && (
                                    <Button type="button" size="sm" variant="ghost" onClick={() => removeOption(index)}>
                                        ×
                                    </Button>
                                )}
                            </div>
                        ))}
                        <p className="text-xs text-muted-foreground">To'g'ri javobni radio tugma bilan tanlang.</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => setIsQuestionModalOpen(false)}>
                            Bekor qilish
                        </Button>
                        <Button type="submit">Saqlash</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
