'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { MultilangText, TestOption } from '@/types';
import { testService } from '@/services/test.service';
import { getApiErrorMessage, remindSendNotification } from '@/lib/notifyReminder';
import { minStrToSec } from '@/lib/timeLimit';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { MultilangInput } from '@/components/ui/MultilangInput';
import { TimeLimitField } from '@/components/content/TimeLimitField';

interface QuestionDraft {
    text: string;
    options: TestOption[];
}

const emptyQuestion = (): QuestionDraft => ({
    text: '',
    options: [
        { text: '', is_correct: true },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
    ],
});

const isBlank = (q: QuestionDraft) => !q.text.trim() && q.options.every((o) => !o.text.trim());

interface TestCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    lessonId: string;
    nextOrder: number;
    onCreated: (testId?: string) => void;
}

/** One-window test creation: name, questions with options (radio = correct), optional timer. */
export function TestCreateModal({ isOpen, onClose, lessonId, nextOrder, onCreated }: TestCreateModalProps) {
    const [title, setTitle] = useState<MultilangText>({ uz: '', ru: '', en: '' });
    const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
    const [timeMin, setTimeMin] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setTitle({ uz: '', ru: '', en: '' });
        setQuestions([emptyQuestion()]);
        setTimeMin('');
    }, [isOpen]);

    const updateQuestion = (qi: number, patch: Partial<QuestionDraft>) =>
        setQuestions((prev) => prev.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

    const updateOption = (qi: number, oi: number, text: string) =>
        updateQuestion(qi, { options: questions[qi].options.map((o, i) => (i === oi ? { ...o, text } : o)) });

    const setCorrect = (qi: number, oi: number) =>
        updateQuestion(qi, { options: questions[qi].options.map((o, i) => ({ ...o, is_correct: i === oi })) });

    const addOption = (qi: number) =>
        updateQuestion(qi, { options: [...questions[qi].options, { text: '', is_correct: false }] });

    const removeOption = (qi: number, oi: number) => {
        const q = questions[qi];
        if (q.options.length <= 2) {
            toast.error('Kamida 2 ta variant bo\'lishi kerak');
            return;
        }
        let options = q.options.filter((_, i) => i !== oi);
        if (!options.some((o) => o.is_correct)) options = options.map((o, i) => ({ ...o, is_correct: i === 0 }));
        updateQuestion(qi, { options });
    };

    const removeQuestion = (qi: number) =>
        setQuestions((prev) => (prev.length <= 1 ? [emptyQuestion()] : prev.filter((_, i) => i !== qi)));

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!title.uz?.trim() || !title.ru?.trim() || !title.en?.trim()) {
            toast.error('Test nomini barcha tillarda to\'ldiring (UZ, RU, EN)');
            return;
        }

        const timeLimit = minStrToSec(timeMin);
        if (timeLimit !== null && Number.isNaN(timeLimit)) {
            toast.error('Vaqt daqiqalarda 0 dan katta son bo\'lishi kerak');
            return;
        }

        // Validate every non-blank question and say exactly which one is wrong
        const payloadQuestions = [];
        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (isBlank(q)) continue;
            if (!q.text.trim()) {
                toast.error(`${i + 1}-savol: savol matnini kiriting`);
                return;
            }
            const filled = q.options.filter((o) => o.text.trim());
            if (filled.length < 2) {
                toast.error(`${i + 1}-savol: kamida 2 ta variant to'ldiring`);
                return;
            }
            if (filled.filter((o) => o.is_correct).length !== 1) {
                toast.error(`${i + 1}-savol: aniq 1 ta to'g'ri javobni belgilang`);
                return;
            }
            payloadQuestions.push({
                text: q.text.trim(),
                options: filled.map((o) => ({ text: o.text.trim(), is_correct: o.is_correct })),
            });
        }

        try {
            setSaving(true);
            const created = await testService.create({
                lesson_id: lessonId,
                title: { uz: title.uz.trim(), ru: title.ru.trim(), en: title.en.trim() },
                time_limit_sec: timeLimit,
                order_num: nextOrder,
                questions: payloadQuestions,
            });
            toast.success('Test saqlandi');
            remindSendNotification();
            onClose();
            onCreated(created.id);
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Testni saqlashda xatolik'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Test qo'shish" maxWidth="max-w-3xl">
            <form onSubmit={submit} className="space-y-4">
                <MultilangInput label="Test nomi" value={title} onChange={setTitle} required />

                <div className="space-y-4">
                    {questions.map((q, qi) => (
                        <div key={qi} className="rounded-xl border bg-muted/30 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold">{qi + 1}-savol</span>
                                <button
                                    type="button"
                                    onClick={() => removeQuestion(qi)}
                                    className="text-xs font-medium text-red-500 hover:underline"
                                >
                                    O'chirish
                                </button>
                            </div>
                            <textarea
                                value={q.text}
                                onChange={(e) => updateQuestion(qi, { text: e.target.value })}
                                placeholder="Savol matni..."
                                rows={2}
                                className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30"
                            />
                            <div className="space-y-2">
                                {q.options.map((o, oi) => (
                                    <div key={oi} className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            name={`correct-${qi}`}
                                            checked={o.is_correct}
                                            onChange={() => setCorrect(qi, oi)}
                                            title="To'g'ri javob"
                                            className="h-4 w-4 accent-emerald-500"
                                        />
                                        <input
                                            value={o.text}
                                            onChange={(e) => updateOption(qi, oi, e.target.value)}
                                            placeholder={`${String.fromCharCode(65 + oi)} variant`}
                                            className={`flex-1 h-10 rounded-lg border px-3 text-sm bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 ${o.is_correct ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-input'
                                                }`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeOption(qi, oi)}
                                            className="text-muted-foreground hover:text-red-500 px-1"
                                            aria-label="Variantni o'chirish"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => addOption(qi)}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                + Variant qo'shish
                            </button>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    + Savol qo'shish
                </button>

                <div className="rounded-xl border p-4">
                    <TimeLimitField value={timeMin} onChange={setTimeMin} />
                </div>

                <p className="text-xs text-muted-foreground">
                    To'g'ri javob yashil doiracha (radio) bilan belgilanadi. Bo'sh qoldirilgan savol saqlanmaydi.
                    Savollarni keyinroq ham qo'shish yoki Excel'dan import qilish mumkin.
                </p>

                <div className="flex gap-2 justify-end pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>Bekor qilish</Button>
                    <Button type="submit" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</Button>
                </div>
            </form>
        </Modal>
    );
}
