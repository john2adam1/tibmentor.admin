'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Lesson, Module, MultilangText } from '@/types';
import { moduleService } from '@/services/module.service';
import { lessonService } from '@/services/lesson.service';
import { getApiErrorMessage, remindSendNotification } from '@/lib/notifyReminder';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { MultilangInput } from '@/components/ui/MultilangInput';

const emptyText = (): MultilangText => ({ uz: '', ru: '', en: '' });

/* ───────── Module ───────── */

interface ModuleFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    courseId: string;
    module?: Module | null;
    nextOrder?: number;
    onSaved: (module?: { id: string }) => void;
}

export function ModuleFormModal({ isOpen, onClose, courseId, module, nextOrder = 1, onSaved }: ModuleFormModalProps) {
    const [name, setName] = useState<MultilangText>(emptyText());
    const [description, setDescription] = useState<MultilangText>(emptyText());
    const [orderNum, setOrderNum] = useState(1);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setName(module?.name || emptyText());
        setDescription(module?.description || emptyText());
        setOrderNum(module?.order_num ?? nextOrder);
    }, [isOpen, module, nextOrder]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const payload = { course_id: courseId, name, description, order_num: orderNum };
            if (module) {
                await moduleService.update(module.id, payload);
                onSaved({ id: module.id });
            } else {
                const created: any = await moduleService.create(payload);
                onSaved({ id: created?.id || created?.Id || created?.data?.id });
            }
            remindSendNotification();
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Modulni saqlashda xatolik'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={module ? 'Modulni tahrirlash' : 'Modul qo\'shish'}>
            <form onSubmit={submit} className="space-y-4">
                <MultilangInput label="Nom" value={name} onChange={setName} required />
                <MultilangInput label="Tavsif" value={description} onChange={setDescription} />
                <Input
                    label="Tartib raqami"
                    type="number"
                    value={orderNum}
                    onChange={(e) => setOrderNum(parseInt(e.target.value) || 1)}
                    required
                />
                <div className="flex gap-2 justify-end pt-4">
                    <Button type="button" variant="outline" onClick={onClose}>Bekor qilish</Button>
                    <Button type="submit" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</Button>
                </div>
            </form>
        </Modal>
    );
}

/* ───────── Lesson ───────── */

interface LessonFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    moduleId: string;
    lesson?: Lesson | null;
    nextOrder?: number;
    onSaved: (lesson?: { id: string }) => void;
}

export function LessonFormModal({ isOpen, onClose, moduleId, lesson, nextOrder = 1, onSaved }: LessonFormModalProps) {
    const [name, setName] = useState<MultilangText>(emptyText());
    const [type, setType] = useState<'lesson' | 'test'>('lesson');
    const [duration, setDuration] = useState(0);
    const [orderNum, setOrderNum] = useState(1);
    const [isPublic, setIsPublic] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setName(lesson?.name || emptyText());
        setType((lesson?.type as 'lesson' | 'test') || 'lesson');
        setDuration(lesson?.duration ?? 0);
        setOrderNum(lesson?.order_num ?? nextOrder);
        setIsPublic(lesson?.is_public ?? false);
    }, [isOpen, lesson, nextOrder]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const payload = {
                module_id: moduleId,
                name,
                type,
                duration,
                order_num: orderNum,
                is_public: isPublic,
                is_free: lesson?.is_free ?? false,
            };
            if (lesson) {
                await lessonService.update(lesson.id, payload);
                onSaved({ id: lesson.id });
            } else {
                const created: any = await lessonService.create(payload);
                onSaved({ id: created?.id || created?.Id || created?.data?.id });
            }
            remindSendNotification();
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Darsni saqlashda xatolik'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={lesson ? 'Darsni tahrirlash' : 'Dars qo\'shish'}>
            <form onSubmit={submit} className="space-y-4">
                <MultilangInput label="Nom" value={name} onChange={setName} required />
                <Select
                    label="Tur"
                    options={[{ value: 'lesson', label: 'Dars' }, { value: 'test', label: 'Test' }]}
                    value={type}
                    onChange={(e) => setType(e.target.value as 'lesson' | 'test')}
                    required
                />
                <Input
                    label="Davomiyligi (daqiqada)"
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                    required
                />
                <Input
                    label="Tartib raqami"
                    type="number"
                    value={orderNum}
                    onChange={(e) => setOrderNum(parseInt(e.target.value) || 1)}
                    required
                />
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="content_lesson_public"
                        checked={isPublic}
                        onChange={(e) => setIsPublic(e.target.checked)}
                    />
                    <label htmlFor="content_lesson_public" className="text-sm">Ommaviy</label>
                </div>
                <div className="flex gap-2 justify-end pt-4">
                    <Button type="button" variant="outline" onClick={onClose}>Bekor qilish</Button>
                    <Button type="submit" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</Button>
                </div>
            </form>
        </Modal>
    );
}
