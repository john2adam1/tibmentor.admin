'use client';

import { useState, useEffect, useRef } from 'react';
import { User, Course, Tariff, CoursePermission } from '@/types';
import { getMultilangValue } from '@/lib/utils/multilang';
import { courseService } from '@/services/course.service';
import { uploadService } from '@/services/upload.service';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { toast } from 'sonner';

interface UserCoursesModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: User | null;
    allCourses: Course[];
    allTariffs: Tariff[];
    showGrantForm?: boolean; // Optional prop to control if grant form should be shown
}

export function UserCoursesModal({ isOpen, onClose, user, allCourses, allTariffs, showGrantForm = false }: UserCoursesModalProps) {
    const [permissions, setPermissions] = useState<CoursePermission[]>([]);
    const [loading, setLoading] = useState(false);
    const [isGranting, setIsGranting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingCheck, setIsUploadingCheck] = useState(false);
    const checkFileInputRef = useRef<HTMLInputElement>(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [limit] = useState(50); // Increased limit to ensure recent courses are seen
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [hasPrevious, setHasPrevious] = useState(false);
    const [hasNext, setHasNext] = useState(false);

    // Grant Form State
    const todayStr = () => new Date().toISOString().split('T')[0];
    const [grantForm, setGrantForm] = useState({
        courseId: '',
        tariffId: '',
        started_at: todayStr(),
        ended_at: '',
        amount: '',
        comment: '',
        check_url: '',
        is_free: false,
    });

    useEffect(() => {
        if (isOpen && user) {
            if (!showGrantForm) {
                loadPermissions(1); // Reset to page 1 when modal opens
            }
            setIsGranting(false);
            setGrantForm({ courseId: '', tariffId: '', started_at: todayStr(), ended_at: '', amount: '', comment: '', check_url: '', is_free: false });
        }
    }, [isOpen, user?.id, showGrantForm]);

    const loadPermissions = async (page: number = currentPage) => {
        if (!user) return;
        setLoading(true);
        try {
            console.log(`Loading permissions for user ${user.id} page ${page}`);
            // Try user_id and userId and student_id to be safe
            const res = await courseService.getPermissions(page, limit, {
                user_id: user.id,
                userId: user.id,
                student_id: user.id
            } as any);
            console.log('Permissions loaded:', res);
            setPermissions(res.data);

            // Update pagination state from API response
            // The API returns: total, page, limit, total_page, has_previous, has_next directly
            setCurrentPage(res.page);
            setTotal(res.total);
            setTotalPages(res.total_page);
            setHasPrevious(res.has_previous);
            setHasNext(res.has_next);
        } catch (error) {
            console.error('Failed to load permissions:', error);
            toast.error('Ruxsatlarni yuklashda xatolik');
        } finally {
            setLoading(false);
        }
    };

    const handlePrevPage = () => {
        if (currentPage > 1) {
            loadPermissions(currentPage - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            loadPermissions(currentPage + 1);
        }
    };



    // ... existing useEffect ...



    const handleGrantAccess = async () => {
        console.log('>>> BUTTON CLICKED: handleGrantAccess started');
        if (!user || !grantForm.courseId || !grantForm.tariffId) {
            toast.error('Iltimos, kurs va tarif tanlang');
            return;
        }
        if (!grantForm.comment.trim()) {
            toast.error('Iltimos, izoh kiriting');
            return;
        }

        const selectedTariff = allTariffs.find(t => t.id === grantForm.tariffId);
        if (!selectedTariff) {
            toast.error('Tarif topilmadi');
            return;
        }

        const selectedCourse = allCourses.find(c => c.id === grantForm.courseId);
        if (!selectedCourse) {
            toast.error('Kurs topilmadi');
            return;
        }

        // Skip price validation for free courses
        if (!grantForm.is_free) {
            // Validate that the course has a price option for this tariff
            // Both tariff.duration and priceOption.duration are in MONTHS
            const tariffDurationInMonths = Number(selectedTariff.duration);
            const hasPriceOption = selectedCourse.price?.some(priceOption => {
                const priceDurationInMonths = Number(priceOption.duration);
                return priceDurationInMonths === tariffDurationInMonths;
            });

            if (!hasPriceOption) {
                toast.error('Bu kurs uchun tanlangan tarif mavjud emas. Iltimos, avval kurs uchun narx belgilang.');
                return;
            }
        }



        setIsSaving(true);
        try {
            const startDate = grantForm.started_at || new Date().toISOString().split('T')[0];
            const endDate = grantForm.ended_at || (() => {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + selectedTariff.duration);
                return d.toISOString().split('T')[0];
            })();

            const payload: any = {
                user_id: user.id,
                course_id: grantForm.courseId,
                tariff_id: grantForm.tariffId,
                started_at: startDate,
                ended_at: endDate,
                is_free: grantForm.is_free,
                comment: grantForm.comment,
                ...(grantForm.amount && !grantForm.is_free ? { amount: Number(grantForm.amount) } : {}),
                ...(grantForm.check_url ? { check_url: grantForm.check_url } : {}),
            };

            console.log('Granting permission with payload:', payload);

            await courseService.grantPermission(payload);

            toast.success('Ruxsat berildi');
            setIsGranting(false);
            setGrantForm({ courseId: '', tariffId: '', started_at: todayStr(), ended_at: '', amount: '', comment: '', check_url: '', is_free: false });

            // Close the modal after success
            onClose();
            // Reload the list to show the new permission
            loadPermissions(1);
        } catch (error: any) {
            const errorData = error.response?.data;
            let errorMessage = 'Ruxsat berishda xatolik';
            let isKnownError = false;

            // Check for specific errors to handle gracefully
            if (errorData?.message) {
                const lowerMsg = errorData.message.toLowerCase();
                if (lowerMsg.includes('price option not found')) {
                    errorMessage = 'Bu kurs uchun tanlangan tarif mavjud emas. Iltimos, avval kurs uchun narx belgilang.';
                    isKnownError = true;
                } else if (lowerMsg.includes('course is still active')) {
                    errorMessage = 'Tizim xatosi: Serverda bu kurs allaqachon faol deb ko\'rsatilgan, lekin ro\'yxatda ko\'rinmayapti. Iltimos, ma\'lumotlar bazasini tekshiring.';
                    isKnownError = true;
                } else {
                    errorMessage = errorData.message;
                }
            } else if (errorData?.error) {
                errorMessage = errorData.error;
            }

            if (isKnownError) {
                console.warn('Handled known error during permission grant:', errorMessage);
            } else {
                console.error('Failed to grant permission:', error);
                console.error('Error response:', error.response?.data);
            }

            toast.error(`Xatolik: ${errorMessage}`);
        } finally {
            setIsSaving(false);
        }
    };

    // ... handleRevoke ... (unchanged)

    const handleDeletePermission = async (row: CoursePermission) => {
        if (!confirm('Haqiqatan ham ushbu ruxsatni o\'chirmoqchimisiz? Bu amalni ortga qaytarib bo\'lmaydi.')) {
            return;
        }

        try {
            setLoading(true);
            await courseService.deletePermission(row.id);
            toast.success('Ruxsat muvaffaqiyatli o\'chirildi');
            loadPermissions(currentPage);
        } catch (error) {
            console.error('Failed to delete permission:', error);
            toast.error('Ruxsatni o\'chirishda xatolik yuz berdi');
        } finally {
            setLoading(false);
        }
    };

    const columns = [
        {
            key: 'course',
            header: 'Kurs',
            render: (row: CoursePermission) => {
                const course = row.course || allCourses.find(c => c.id === row.course_id);
                return course ? getMultilangValue(course.name) : <span className="text-muted-foreground">Noma'lum kurs</span>;
            }
        },
        {
            key: 'tariff',
            header: 'Tarif',
            render: (row: CoursePermission) => {
                const tariff = row.tariff || allTariffs.find(t => t.id === row.tariff_id);
                return tariff ? getMultilangValue(tariff.name) : <span className="text-muted-foreground">Noma'lum tarif</span>;
            }
        },
        {
            key: 'started_at',
            header: 'Boshlanish',
            render: (row: CoursePermission) => new Date(row.started_at).toLocaleDateString(),
        },
        {
            key: 'ended_at',
            header: 'Tugash',
            render: (row: CoursePermission) => new Date(row.ended_at).toLocaleDateString(),
        },
        {
            key: 'status',
            header: 'Holat',
            render: (row: CoursePermission) => {
                const isActive = new Date(row.ended_at) > new Date();
                return (
                    <span className={`px-2 py-1 rounded text-xs ${isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-red-500/15 text-red-500'}`}>
                        {isActive ? 'Faol' : 'Yakunlangan'}
                    </span>
                );
            }
        },

    ];

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Kurslar: ${user?.name || 'Foydalanuvchi'}`}>
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Foydalanuvchi kurslari</h2>
                    {!isGranting && !showGrantForm && (
                        <Button onClick={() => setIsGranting(true)}>Ruxsat berish</Button>
                    )}
                </div>

                {isGranting || showGrantForm ? (
                    <div className="border p-4 rounded-md bg-muted/50">
                        <h3 className="font-medium mb-4">Yangi kurs ochish</h3>
                        <div className="grid grid-cols-1 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Kurs <span className="text-red-500">*</span></label>
                                <select
                                    className="w-full border rounded p-2"
                                    value={grantForm.courseId}
                                    onChange={(e) => setGrantForm({ ...grantForm, courseId: e.target.value })}
                                >
                                    <option value="">Tanlang</option>
                                    {allCourses.map(c => (
                                        <option key={c.id} value={c.id}>{getMultilangValue(c.name)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Tarif <span className="text-red-500">*</span></label>
                                <select
                                    className="w-full border rounded p-2"
                                    value={grantForm.tariffId}
                                    onChange={(e) => {
                                        const newTariffId = e.target.value;
                                        setGrantForm(prev => {
                                            const updated = { ...prev, tariffId: newTariffId };
                                            if (newTariffId) {
                                                const selectedT = allTariffs.find(t => t.id === newTariffId);
                                                if (selectedT) {
                                                    const startDate = prev.started_at ? new Date(prev.started_at) : new Date();
                                                    const endDate = new Date(startDate);
                                                    endDate.setMonth(endDate.getMonth() + selectedT.duration);

                                                    if (!prev.started_at) updated.started_at = startDate.toISOString().split('T')[0];
                                                    updated.ended_at = endDate.toISOString().split('T')[0];
                                                }
                                            }
                                            return updated;
                                        });
                                    }}
                                >
                                    <option value="">Tanlang</option>
                                    {/* Valid Tariffs Logic */}
                                    {
                                        (() => {
                                            if (!grantForm.courseId) return null;

                                            const selectedCourse = allCourses.find(c => c.id === grantForm.courseId);

                                            if (!selectedCourse || !selectedCourse.price || selectedCourse.price.length === 0) {
                                                return <option value="" disabled>Bu kurs uchun narx belgilanmagan</option>;
                                            }

                                            // Filter tariffs to only those with price options for this course
                                            // Both Tariff.duration and CoursePriceOption.duration are in MONTHS
                                            const validTariffs = allTariffs.filter(tariff => {
                                                const match = selectedCourse.price.some(priceOption => {
                                                    const tariffDuration = Number(tariff.duration);
                                                    const priceDuration = Number(priceOption.duration);
                                                    return tariffDuration === priceDuration;
                                                });
                                                return match;
                                            });

                                            if (validTariffs.length === 0) {
                                                return <option value="" disabled>Bu kurs uchun hech qanday tarif mavjud emas</option>;
                                            }

                                            return validTariffs.map(t => (
                                                <option key={t.id} value={t.id}>
                                                    {getMultilangValue(t.name)} ({t.duration} oy)
                                                </option>
                                            ));
                                        })()
                                    }
                                </select >
                                {
                                    grantForm.courseId && (() => {
                                        const selectedCourse = allCourses.find(c => c.id === grantForm.courseId);
                                        if (!selectedCourse || !selectedCourse.price || selectedCourse.price.length === 0) {
                                            return (
                                                <p className="text-xs text-amber-600 mt-1">
                                                    ⚠️ Iltimos, avval bu kurs uchun narx belgilang
                                                </p>
                                            );
                                        }
                                    })()
                                }
                            </div >
                        </div >
                        <div className="mb-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Boshlanish sanasi <span className="text-muted-foreground font-normal text-xs">(ixtiyoriy)</span></label>
                                <input
                                    type="date"
                                    className="w-full border rounded p-2"
                                    value={grantForm.started_at}
                                    onChange={(e) => {
                                        const newStartDate = e.target.value;
                                        setGrantForm(prev => {
                                            const updated = { ...prev, started_at: newStartDate };
                                            // Recalculate end date based on selected tariff
                                            if (prev.tariffId) {
                                                const selectedT = allTariffs.find(t => t.id === prev.tariffId);
                                                if (selectedT && newStartDate) {
                                                    const endDate = new Date(newStartDate);
                                                    endDate.setMonth(endDate.getMonth() + selectedT.duration);
                                                    updated.ended_at = endDate.toISOString().split('T')[0];
                                                }
                                            }
                                            return updated;
                                        });
                                    }}
                                />
                                {grantForm.ended_at && (
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Tugash sanasi: <strong>{grantForm.ended_at}</strong> (Tarif davomiyligi asosida)
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-4 mb-4">
                            {/* is_free toggle */}
                            <div className="flex items-center gap-3 p-3 rounded-md border bg-amber-500/10 border-amber-500/30">
                                <input
                                    id="is_free_toggle"
                                    type="checkbox"
                                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                                    checked={grantForm.is_free}
                                    onChange={(e) => setGrantForm(prev => ({ ...prev, is_free: e.target.checked }))}
                                />
                                <label htmlFor="is_free_toggle" className="text-sm font-medium cursor-pointer select-none">
                                    Bepul kirish (is_free)
                                </label>
                                {grantForm.is_free && (
                                    <span className="ml-auto text-xs bg-amber-500/15 text-amber-500 px-2 py-0.5 rounded-full font-medium">Bepul</span>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Summa (UZS) <span className="text-muted-foreground font-normal text-xs">(ixtiyoriy)</span></label>
                                <input
                                    type="number"
                                    min="0"
                                    className={`w-full border rounded p-2 ${grantForm.is_free ? 'opacity-50 cursor-not-allowed bg-muted' : ''}`}
                                    placeholder="Masalan: 500000"
                                    value={grantForm.is_free ? '' : grantForm.amount}
                                    disabled={grantForm.is_free}
                                    onChange={(e) => setGrantForm(prev => ({ ...prev, amount: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Chek (rasm) <span className="text-muted-foreground font-normal text-xs">(ixtiyoriy)</span></label>
                                <input
                                    ref={checkFileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        setIsUploadingCheck(true);
                                        try {
                                            const res = await uploadService.upload(file);
                                            setGrantForm(prev => ({ ...prev, check_url: res.url }));
                                            toast.success('Rasm yuklandi');
                                        } catch {
                                            toast.error('Rasmni yuklashda xatolik');
                                        } finally {
                                            setIsUploadingCheck(false);
                                            if (checkFileInputRef.current) checkFileInputRef.current.value = '';
                                        }
                                    }}
                                />
                                {grantForm.check_url ? (
                                    <div className="relative w-full border rounded overflow-hidden">
                                        <img
                                            src={grantForm.check_url}
                                            alt="Chek"
                                            className="w-full max-h-48 object-contain bg-muted/50"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setGrantForm(prev => ({ ...prev, check_url: '' }))}
                                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => checkFileInputRef.current?.click()}
                                        disabled={isUploadingCheck}
                                        className="w-full border-2 border-dashed border-border rounded p-4 text-center text-sm text-muted-foreground hover:border-border hover:text-muted-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isUploadingCheck ? (
                                            <span>Yuklanmoqda...</span>
                                        ) : (
                                            <span>📎 Rasm tanlash uchun bosing</span>
                                        )}
                                    </button>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Izoh (Comment) <span className="text-red-500">*</span></label>
                                <textarea
                                    className="w-full border rounded p-2"
                                    rows={2}
                                    placeholder="Qo'shimcha izoh..."
                                    value={grantForm.comment}
                                    onChange={(e) => setGrantForm(prev => ({ ...prev, comment: e.target.value }))}
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                            <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>Bekor qilish</Button>
                            <Button
                                size="sm"
                                onClick={handleGrantAccess}
                                disabled={!grantForm.courseId || !grantForm.tariffId || !grantForm.comment.trim() || isSaving}
                            >
                                {isSaving ? 'Saqlanmoqda...' : 'Saqlash'}
                            </Button>
                        </div>
                    </div >
                ) : (
                    <>
                        {loading ? (
                            <div className="text-center py-4">Yuklanmoqda...</div>
                        ) : (
                            <>
                                <div className="max-h-[400px] overflow-y-auto">
                                    <Table
                                        data={permissions}
                                        columns={columns}
                                        onDelete={handleDeletePermission}
                                    />
                                    {permissions.length === 0 && !loading && (
                                        <div className="text-center py-8 text-muted-foreground text-sm">
                                            Hozircha kurslar yo'q
                                        </div>
                                    )}
                                </div>

                                {/* Pagination Controls */}
                                {permissions.length > 0 && (
                                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                        <div className="text-sm text-muted-foreground">
                                            Sahifa {currentPage} / {totalPages} (Jami: {total})
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handlePrevPage}
                                                disabled={!hasPrevious || currentPage === 1}
                                            >
                                                Oldingi
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleNextPage}
                                                disabled={!hasNext || currentPage >= totalPages}
                                            >
                                                Keyingi
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )
                }

                <div className="flex justify-end pt-2">
                    <Button variant="outline" onClick={onClose}>Yopish</Button>
                </div>
            </div >
        </Modal >
    );
}
