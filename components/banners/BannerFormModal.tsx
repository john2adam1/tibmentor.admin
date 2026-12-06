'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banner,
  BannerAppPage,
  BannerBackground,
  BannerCreateBody,
  BannerTarget,
  Course,
  Lesson,
  Module,
  MultilangText,
  Subject,
} from '@/types';
import { bannerService } from '@/services/banner.service';
import { uploadService } from '@/services/upload.service';
import { moduleService } from '@/services/module.service';
import { lessonService } from '@/services/lesson.service';
import { getMediaUrl } from '@/lib/mediaUtils';
import { getMultilangValue } from '@/lib/utils/multilang';
import { getApiErrorMessage, remindSendNotification } from '@/lib/notifyReminder';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { MultilangInput } from '@/components/ui/MultilangInput';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/switch';
import { BannerPreview } from './BannerPreview';
import { toast } from 'sonner';

interface BannerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBanner: Banner | null;
  defaultOrderNum: number;
  courses: Course[];
  subjects: Subject[];
  onSaved: () => void;
}

const APP_PAGES: { value: BannerAppPage; label: string }[] = [
  { value: 'home', label: 'Bosh sahifa (home)' },
  { value: 'my_courses', label: 'Kurslarim (my_courses)' },
  { value: 'rating', label: 'Reyting (rating)' },
  { value: 'subjects', label: 'Barcha fanlar (subjects)' },
  { value: 'free_courses', label: 'Bepul kurslar (free_courses)' },
  { value: 'notifications', label: 'Bildirishnomalar (notifications)' },
  { value: 'profile', label: 'Profil (profile)' },
];

const TARGET_TYPES: { value: BannerTarget['type']; label: string }[] = [
  { value: 'course', label: 'Kurs (course)' },
  { value: 'lesson', label: 'Dars (lesson)' },
  { value: 'subject', label: 'Fan (subject)' },
  { value: 'page', label: 'Ilova sahifasi (page)' },
  { value: 'premium', label: 'Premium ekrani (premium)' },
  { value: 'url', label: 'Tashqi havola (url)' },
  { value: 'none', label: 'Bosilmaydigan e\'lon (none)' },
];

const GRADIENT_PRESETS: { name: string; colors: string[]; angle: number }[] = [
  { name: "Ko'k (Kurs)", colors: ['#0B1D4F', '#1E56D6', '#31D0FC'], angle: 120 },
  { name: 'Binafsha (Premium)', colors: ['#2E1065', '#6D28D9', '#A855F7'], angle: 120 },
  { name: 'Zumrad (Klinik)', colors: ['#064E3B', '#059669', '#34D399'], angle: 120 },
  { name: 'Olovrang (Aksiya)', colors: ['#7C2D12', '#EA580C', '#FB923C'], angle: 120 },
  { name: 'Tun (Klassik)', colors: ['#0F172A', '#1E293B', '#334155'], angle: 135 },
];

const emptyMultilang = (): MultilangText => ({ uz: '', ru: '', en: '' });

function formatToDateTimeLocal(dateStr?: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function normalizeWithUzFallback(val: MultilangText): MultilangText {
  const uz = val.uz?.trim() || '';
  const ru = val.ru?.trim() || '';
  const en = val.en?.trim() || '';
  return {
    uz,
    ru: ru || uz,
    en: en || uz,
  };
}

function resolveInitialTarget(banner: Banner | null): BannerTarget {
  if (banner?.target && banner.target.type) {
    return banner.target;
  }
  if (banner?.link_url) {
    return { type: 'url', url: banner.link_url };
  }
  return { type: 'course', id: '' };
}

function resolveInitialBackground(banner: Banner | null): BannerBackground {
  if (banner?.background) {
    if (banner.background.type === 'image') {
      return { type: 'image', image_url: banner.background.image_url || '' };
    }
    if (banner.background.type === 'gradient') {
      return {
        type: 'gradient',
        colors:
          banner.background.colors?.length >= 2
            ? banner.background.colors.slice(0, 3)
            : ['#0B1D4F', '#1E56D6', '#31D0FC'],
        angle: banner.background.angle ?? 120,
      };
    }
  }
  const legacyImg = banner?.image_url?.uz || banner?.image_url?.ru || banner?.image_url?.en;
  if (legacyImg) {
    return { type: 'image', image_url: legacyImg };
  }
  return { type: 'gradient', colors: ['#0B1D4F', '#1E56D6', '#31D0FC'], angle: 120 };
}

export function BannerFormModal({
  isOpen,
  onClose,
  editingBanner,
  defaultOrderNum,
  courses,
  subjects,
  onSaved,
}: BannerFormModalProps) {
  const [previewLang, setPreviewLang] = useState<'uz' | 'ru' | 'en'>('uz');
  const [saving, setSaving] = useState(false);

  const [label, setLabel] = useState<MultilangText>(emptyMultilang());
  const [title, setTitle] = useState<MultilangText>(emptyMultilang());
  const [ctaText, setCtaText] = useState<MultilangText>(emptyMultilang());
  const [background, setBackground] = useState<BannerBackground>({
    type: 'gradient',
    colors: ['#0B1D4F', '#1E56D6', '#31D0FC'],
    angle: 120,
  });
  const [artworkUrl, setArtworkUrl] = useState('');
  const [target, setTarget] = useState<BannerTarget>({ type: 'course', id: '' });
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [orderNum, setOrderNum] = useState(1);

  // Legacy fields (collapsed by default)
  const [showLegacy, setShowLegacy] = useState(false);
  const [legacyDescription, setLegacyDescription] = useState<MultilangText>(emptyMultilang());
  const [legacyImageUrl, setLegacyImageUrl] = useState<MultilangText>(emptyMultilang());

  // Cascading state for target.type === 'lesson'
  const [lessonSubjectId, setLessonSubjectId] = useState('');
  const [lessonCourseId, setLessonCourseId] = useState('');
  const [lessonModuleId, setLessonModuleId] = useState('');
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState(false);

  // Uploads
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingArtwork, setUploadingArtwork] = useState(false);
  const [uploadingLegacy, setUploadingLegacy] = useState(false);
  const bgFileRef = useRef<HTMLInputElement>(null);
  const artworkFileRef = useRef<HTMLInputElement>(null);
  const legacyFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    setPreviewLang('uz');
    setLabel(editingBanner?.label || emptyMultilang());
    setTitle(editingBanner?.title || emptyMultilang());
    setCtaText(editingBanner?.cta_text || emptyMultilang());
    setBackground(resolveInitialBackground(editingBanner));
    setArtworkUrl(editingBanner?.artwork_url || '');
    const initTarget = resolveInitialTarget(editingBanner);
    setTarget(initTarget);
    setIsActive(editingBanner?.is_active ?? true);
    setStartsAt(formatToDateTimeLocal(editingBanner?.starts_at));
    setEndsAt(formatToDateTimeLocal(editingBanner?.ends_at));
    setOrderNum(editingBanner?.order_num ?? defaultOrderNum);

    setLegacyDescription(editingBanner?.description || emptyMultilang());
    setLegacyImageUrl(editingBanner?.image_url || emptyMultilang());
    setShowLegacy(false);

    setLessonSubjectId('');
    setLessonCourseId('');
    setLessonModuleId('');
    setModules([]);
    setLessons([]);

    if (initTarget.type === 'lesson' && initTarget.id) {
      preloadLessonCascade(initTarget.id);
    }
  }, [isOpen, editingBanner, defaultOrderNum]);

  const preloadLessonCascade = async (lessonId: string) => {
    try {
      const lesson = await lessonService.getById(lessonId);
      if (!lesson?.module_id) return;
      const mod = await moduleService.getById(lesson.module_id);
      if (!mod?.course_id) return;
      const course = courses.find((c) => c.id === mod.course_id);
      if (course?.subject_id) {
        setLessonSubjectId(course.subject_id);
      }
      setLessonCourseId(mod.course_id);
      setLessonModuleId(lesson.module_id);
    } catch {
      // If lookup fails, target.id still remains preserved
    }
  };

  useEffect(() => {
    if (!lessonCourseId) {
      setModules([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoadingModules(true);
        const res = await moduleService.getAll(lessonCourseId, 1, 200);
        if (!cancelled) setModules(res.data || []);
      } catch {
        if (!cancelled) setModules([]);
      } finally {
        if (!cancelled) setLoadingModules(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonCourseId]);

  useEffect(() => {
    if (!lessonModuleId) {
      setLessons([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoadingLessons(true);
        const res = await lessonService.getAll(lessonModuleId, 1, 200);
        if (!cancelled) setLessons(res.data || []);
      } catch {
        if (!cancelled) setLessons([]);
      } finally {
        if (!cancelled) setLoadingLessons(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonModuleId]);

  const filteredCoursesForLesson = useMemo(() => {
    if (!lessonSubjectId) return courses;
    return courses.filter((c) => c.subject_id === lessonSubjectId);
  }, [courses, lessonSubjectId]);

  const handleUpload = async (
    file: File | undefined,
    setBusy: (v: boolean) => void,
    onDone: (url: string) => void,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) => {
    if (!file) return;
    try {
      setBusy(true);
      const res = await uploadService.upload(file);
      onDone(res.url);
      toast.success('Rasm muvaffaqiyatli yuklandi');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Rasmni yuklashda xatolik'));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleTargetTypeChange = (nextType: BannerTarget['type']) => {
    switch (nextType) {
      case 'course':
        setTarget({ type: 'course', id: courses[0]?.id || '' });
        break;
      case 'subject':
        setTarget({ type: 'subject', id: subjects[0]?.id || '' });
        break;
      case 'lesson':
        setTarget({ type: 'lesson', id: '' });
        break;
      case 'page':
        setTarget({ type: 'page', page: 'free_courses' });
        break;
      case 'premium':
        setTarget({ type: 'premium' });
        break;
      case 'url':
        setTarget({ type: 'url', url: '' });
        break;
      case 'none':
        setTarget({ type: 'none' });
        break;
    }
  };

  const updateGradientColor = (index: number, color: string) => {
    if (background.type !== 'gradient') return;
    const nextColors = [...background.colors];
    nextColors[index] = color;
    setBackground({ ...background, colors: nextColors });
  };

  const toggleThirdColor = () => {
    if (background.type !== 'gradient') return;
    if (background.colors.length >= 3) {
      setBackground({ ...background, colors: background.colors.slice(0, 2) });
    } else {
      setBackground({ ...background, colors: [...background.colors, '#31D0FC'] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.uz?.trim()) {
      toast.error('Sarlavhani kiriting (UZ)');
      return;
    }

    if (background.type === 'image' && !background.image_url?.trim()) {
      toast.error('Fon rasmini yuklang yoki gradientni tanlang');
      return;
    }

    if (target.type === 'course' && !target.id) {
      toast.error('Yo\'nalish uchun kursni tanlang');
      return;
    }
    if (target.type === 'subject' && !target.id) {
      toast.error('Yo\'nalish uchun fanni tanlang');
      return;
    }
    if (target.type === 'lesson' && !target.id) {
      toast.error('Yo\'nalish uchun darsni tanlang');
      return;
    }
    if (target.type === 'url' && !target.url.trim()) {
      toast.error('Tashqi havolani (URL) kiriting');
      return;
    }

    if (startsAt && endsAt && new Date(startsAt) > new Date(endsAt)) {
      toast.error('Tugash vaqti boshlanish vaqtidan keyin bo\'lishi kerak');
      return;
    }

    const cleanTitle = normalizeWithUzFallback(title);
    const cleanLabel = label.uz?.trim() ? normalizeWithUzFallback(label) : { uz: label.uz?.trim() || '', ru: label.ru?.trim() || '', en: label.en?.trim() || '' };
    const cleanCta =
      target.type === 'none'
        ? emptyMultilang()
        : ctaText.uz?.trim()
          ? normalizeWithUzFallback(ctaText)
          : { uz: ctaText.uz?.trim() || '', ru: ctaText.ru?.trim() || '', en: ctaText.en?.trim() || '' };

    const cleanTarget: BannerTarget =
      target.type === 'premium'
        ? target.id
          ? { type: 'premium', id: target.id }
          : { type: 'premium' }
        : target.type === 'url'
          ? { type: 'url', url: target.url.trim() }
          : target;

    const payload: BannerCreateBody = {
      label: cleanLabel,
      title: cleanTitle,
      cta_text: cleanCta,
      background,
      artwork_url: artworkUrl.trim(),
      target: cleanTarget,
      is_active: isActive,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      order_num: Number(orderNum) || 1,
    };

    // Preserve/sync legacy fields so older app versions remain compatible
    if (legacyDescription.uz || legacyDescription.ru || legacyDescription.en) {
      payload.description = normalizeWithUzFallback(legacyDescription);
    }
    if (legacyImageUrl.uz || legacyImageUrl.ru || legacyImageUrl.en) {
      payload.image_url = legacyImageUrl;
    } else if (background.type === 'image' && background.image_url) {
      payload.image_url = {
        uz: background.image_url,
        ru: background.image_url,
        en: background.image_url,
      };
    }
    if (cleanTarget.type === 'url') {
      payload.link_url = cleanTarget.url;
    } else if (editingBanner?.link_url && !showLegacy) {
      payload.link_url = '';
    }

    try {
      setSaving(true);
      if (editingBanner) {
        await bannerService.update(editingBanner.id, payload);
        toast.success('Banner yangilandi');
      } else {
        await bannerService.create(payload);
        toast.success('Banner yaratildi');
      }
      onClose();
      onSaved();
      remindSendNotification();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Bannerni saqlashda xatolik'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBanner ? 'Bannerni tahrirlash' : 'Banner yaratish'}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Live Preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ilovadagi ko&apos;rinishi (jonli preview)
            </span>
            <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
              {(['uz', 'ru', 'en'] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => setPreviewLang(lng)}
                  className={`px-2.5 py-0.5 text-xs font-medium rounded-md transition-colors ${
                    previewLang === lng
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {lng.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <BannerPreview
            label={label}
            title={title}
            ctaText={ctaText}
            background={background}
            artworkUrl={artworkUrl}
            targetType={target.type}
            lang={previewLang}
          />
        </div>

        {/* Multilingual Text Fields */}
        <div className="rounded-xl border p-4 space-y-2 bg-muted/10">
          <h3 className="text-sm font-semibold mb-2">Matnlar (ko&apos;p tilli)</h3>
          <MultilangInput
            label="Ustki kichik yozuv (label, ixtiyoriy)"
            value={label}
            onChange={setLabel}
            placeholder={{ uz: 'Masalan: Yangi mavzular', ru: 'Новые темы', en: 'New topics' }}
          />
          <MultilangInput
            label="Asosiy sarlavha (title)"
            value={title}
            onChange={setTitle}
            placeholder={{
              uz: 'Masalan: Biokimyo: fermentlar va metabolizm',
              ru: 'Биохимия: ферменты и метаболизм',
              en: 'Biochemistry: enzymes and metabolism',
            }}
            required
          />
          {target.type !== 'none' ? (
            <MultilangInput
              label="Tugma matni (cta_text — strelkasiz, → ilovada qo'shiladi)"
              value={ctaText}
              onChange={setCtaText}
              placeholder={{ uz: 'Masalan: 20 ta mavzu', ru: '20 тем', en: '20 topics' }}
            />
          ) : (
            <p className="text-xs text-muted-foreground">
              Bosilmaydigan e&apos;lon (`none`) turida tugma matni (`cta_text`) ilovada ko&apos;rsatilmaydi.
            </p>
          )}
        </div>

        {/* Background & Artwork */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border p-4 space-y-3 bg-muted/10">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Fon (background)</h3>
              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setBackground({
                      type: 'gradient',
                      colors:
                        background.type === 'gradient'
                          ? background.colors
                          : ['#0B1D4F', '#1E56D6', '#31D0FC'],
                      angle: background.type === 'gradient' ? background.angle : 120,
                    })
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    background.type === 'gradient'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground'
                  }`}
                >
                  Gradient
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBackground({
                      type: 'image',
                      image_url: background.type === 'image' ? background.image_url : '',
                    })
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    background.type === 'image'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground'
                  }`}
                >
                  Rasm
                </button>
              </div>
            </div>

            {background.type === 'gradient' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {GRADIENT_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        setBackground({
                          type: 'gradient',
                          colors: preset.colors,
                          angle: preset.angle,
                        })
                      }
                      className="flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] hover:bg-accent transition-colors"
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.colors.join(', ')})`,
                        }}
                      />
                      {preset.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {background.colors.map((color, idx) => (
                    <label key={idx} className="flex items-center gap-1.5 text-xs">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => updateGradientColor(idx, e.target.value)}
                        className="w-8 h-8 rounded cursor-pointer border bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] text-muted-foreground">{color}</span>
                    </label>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={toggleThirdColor}>
                    {background.colors.length >= 3 ? '2 rangga tushirish' : '+ 3-rang'}
                  </Button>
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-xs text-muted-foreground whitespace-nowrap">
                    Burchak: {background.angle}°
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={background.angle}
                    onChange={(e) =>
                      setBackground({ ...background, angle: Number(e.target.value) || 120 })
                    }
                    className="w-full"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {background.image_url && (
                  <div className="w-full h-24 rounded-lg overflow-hidden border">
                    <img
                      src={getMediaUrl(background.image_url)}
                      alt="Fon rasmi"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <input
                  ref={bgFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload(
                      e.target.files?.[0],
                      setUploadingBg,
                      (url) => setBackground({ type: 'image', image_url: url }),
                      bgFileRef
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingBg}
                  onClick={() => bgFileRef.current?.click()}
                >
                  {uploadingBg
                    ? 'Yuklanmoqda...'
                    : background.image_url
                      ? 'Fon rasmini almashtirish'
                      : 'Fon rasmini yuklash'}
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-xl border p-4 space-y-3 bg-muted/10">
            <div>
              <h3 className="text-sm font-semibold">O&apos;ng tomondagi bezak (artwork_url)</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Shaffof fonli PNG yoki SVG tavsiya etiladi. Ixtiyoriy.
              </p>
            </div>
            {artworkUrl && (
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-background/60">
                <img
                  src={getMediaUrl(artworkUrl)}
                  alt="Artwork preview"
                  className="w-16 h-16 object-contain rounded"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setArtworkUrl('')}
                >
                  Olib tashlash
                </Button>
              </div>
            )}
            <input
              ref={artworkFileRef}
              type="file"
              accept="image/png,image/svg+xml,image/webp,image/*"
              className="hidden"
              onChange={(e) =>
                handleUpload(e.target.files?.[0], setUploadingArtwork, setArtworkUrl, artworkFileRef)
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingArtwork}
              onClick={() => artworkFileRef.current?.click()}
            >
              {uploadingArtwork
                ? 'Yuklanmoqda...'
                : artworkUrl
                  ? 'Bezak rasmini almashtirish'
                  : 'Bezak rasmini yuklash (PNG/SVG)'}
            </Button>
          </div>
        </div>

        {/* Navigation Target */}
        <div className="rounded-xl border p-4 space-y-3 bg-muted/10">
          <h3 className="text-sm font-semibold">Bosilganda qayerga o&apos;tadi (target)</h3>

          <Select
            label="Yo'nalish turi"
            value={target.type}
            options={TARGET_TYPES}
            onChange={(e) => handleTargetTypeChange(e.target.value as BannerTarget['type'])}
          />

          {target.type === 'course' && (
            <Select
              label="Kursni tanlang"
              value={target.id}
              options={[
                { value: '', label: 'Kursni tanlang...' },
                ...courses.map((c) => ({
                  value: c.id,
                  label: getMultilangValue(c.name) || 'Nomsiz kurs',
                })),
              ]}
              onChange={(e) => setTarget({ type: 'course', id: e.target.value })}
              required
            />
          )}

          {target.type === 'subject' && (
            <Select
              label="Fanni tanlang"
              value={target.id}
              options={[
                { value: '', label: 'Fanni tanlang...' },
                ...subjects.map((s) => ({
                  value: s.id,
                  label: getMultilangValue(s.name) || 'Nomsiz fan',
                })),
              ]}
              onChange={(e) => setTarget({ type: 'subject', id: e.target.value })}
              required
            />
          )}

          {target.type === 'lesson' && (
            <div className="space-y-3 rounded-lg border bg-background/40 p-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Select
                  label="1. Fan (ixtiyoriy filtr)"
                  value={lessonSubjectId}
                  options={[
                    { value: '', label: 'Barcha fanlar' },
                    ...subjects.map((s) => ({
                      value: s.id,
                      label: getMultilangValue(s.name) || 'Nomsiz fan',
                    })),
                  ]}
                  onChange={(e) => {
                    setLessonSubjectId(e.target.value);
                    setLessonCourseId('');
                    setLessonModuleId('');
                    setTarget({ type: 'lesson', id: '' });
                  }}
                />
                <Select
                  label="2. Kurs"
                  value={lessonCourseId}
                  options={[
                    { value: '', label: 'Kursni tanlang...' },
                    ...filteredCoursesForLesson.map((c) => ({
                      value: c.id,
                      label: getMultilangValue(c.name) || 'Nomsiz kurs',
                    })),
                  ]}
                  onChange={(e) => {
                    setLessonCourseId(e.target.value);
                    setLessonModuleId('');
                    setTarget({ type: 'lesson', id: '' });
                  }}
                />
                <Select
                  label="3. Modul"
                  value={lessonModuleId}
                  disabled={!lessonCourseId || loadingModules}
                  options={[
                    {
                      value: '',
                      label: loadingModules ? 'Yuklanmoqda...' : 'Modulni tanlang...',
                    },
                    ...modules.map((m) => ({
                      value: m.id,
                      label: getMultilangValue(m.name) || 'Nomsiz modul',
                    })),
                  ]}
                  onChange={(e) => {
                    setLessonModuleId(e.target.value);
                    setTarget({ type: 'lesson', id: '' });
                  }}
                />
                <Select
                  label="4. Dars"
                  value={target.id}
                  disabled={!lessonModuleId || loadingLessons}
                  options={[
                    {
                      value: '',
                      label: loadingLessons ? 'Yuklanmoqda...' : 'Darsni tanlang...',
                    },
                    ...lessons.map((l) => ({
                      value: l.id,
                      label: getMultilangValue(l.name) || 'Nomsiz dars',
                    })),
                  ]}
                  onChange={(e) => setTarget({ type: 'lesson', id: e.target.value })}
                />
              </div>
              {target.id && (
                <p className="text-xs text-muted-foreground font-mono">
                  Tanlangan dars ID: {target.id}
                </p>
              )}
            </div>
          )}

          {target.type === 'page' && (
            <Select
              label="Ilova sahifasi"
              value={target.page}
              options={APP_PAGES}
              onChange={(e) =>
                setTarget({ type: 'page', page: e.target.value as BannerAppPage })
              }
              required
            />
          )}

          {target.type === 'premium' && (
            <div className="space-y-2">
              <Select
                label="Fan kartochkasi (ixtiyoriy)"
                value={target.id || ''}
                options={[
                  { value: '', label: "Tanlanmagan (Premium ro'yxati boshidan ochiladi)" },
                  ...subjects
                    .filter((s) => (s.premium_price ?? 0) > 0)
                    .map((s) => ({
                      value: s.id,
                      label: `${getMultilangValue(s.name)} (${(s.premium_price || 0).toLocaleString()} so'm)`,
                    })),
                ]}
                onChange={(e) =>
                  setTarget(
                    e.target.value
                      ? { type: 'premium', id: e.target.value }
                      : { type: 'premium' }
                  )
                }
              />
              <p className="text-xs text-amber-500">
                Eslatma: `premium` turidagi bannerlar faqat `show_premium: true` (O&apos;zbekiston IP) foydalanuvchilariga ko&apos;rsatiladi.
              </p>
            </div>
          )}

          {target.type === 'url' && (
            <Input
              label="Tashqi havola (URL)"
              type="url"
              value={target.url}
              onChange={(e) => setTarget({ type: 'url', url: e.target.value })}
              placeholder="https://t.me/imedteam"
              required
            />
          )}
        </div>

        {/* Schedule & Order */}
        <div className="rounded-xl border p-4 space-y-4 bg-muted/10">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Faollik va muddat</h3>
              <p className="text-xs text-muted-foreground">
                Muddat bo&apos;sh qoldirilsa banner muddatsiz ko&apos;rinadi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{isActive ? 'Faol' : 'Nofaol'}</span>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="Boshlanish vaqti"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
            <Input
              label="Tugash vaqti"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
            <Input
              label="Tartib raqami"
              type="number"
              min={1}
              value={orderNum}
              onChange={(e) => setOrderNum(parseInt(e.target.value, 10) || 1)}
              required
            />
          </div>
        </div>

        {/* Legacy Compatibility Collapsible */}
        <div className="rounded-xl border p-3 bg-muted/5">
          <button
            type="button"
            onClick={() => setShowLegacy((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <span>Eski ilova versiyalari uchun qo&apos;shimcha maydonlar (ixtiyoriy)</span>
            <span>{showLegacy ? '▲' : '▼'}</span>
          </button>

          {showLegacy && (
            <div className="mt-4 space-y-3">
              <MultilangInput
                label="Tavsif (legacy description)"
                value={legacyDescription}
                onChange={setLegacyDescription}
              />
              <div>
                <label className="block text-sm font-medium mb-2">Eski formatdagi to&apos;liq rasm (legacy image_url)</label>
                {(legacyImageUrl.uz || legacyImageUrl.ru || legacyImageUrl.en) && (
                  <img
                    src={getMediaUrl(legacyImageUrl.uz || legacyImageUrl.ru || legacyImageUrl.en)}
                    alt="Legacy banner"
                    className="w-40 h-20 object-cover rounded border mb-2"
                  />
                )}
                <input
                  ref={legacyFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload(
                      e.target.files?.[0],
                      setUploadingLegacy,
                      (url) => setLegacyImageUrl({ uz: url, ru: url, en: url }),
                      legacyFileRef
                    )
                  }
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingLegacy}
                    onClick={() => legacyFileRef.current?.click()}
                  >
                    {uploadingLegacy ? 'Yuklanmoqda...' : 'Legacy rasm yuklash'}
                  </Button>
                  {(legacyImageUrl.uz || legacyImageUrl.ru || legacyImageUrl.en) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setLegacyImageUrl(emptyMultilang())}
                    >
                      Tozalash
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
