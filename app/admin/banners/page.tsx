'use client';

import { useState, useEffect, useMemo } from 'react';
import { Banner, BannerAppPage, Course, Subject } from '@/types';
import { bannerService } from '@/services/banner.service';
import { courseService } from '@/services/course.service';
import { subjectService } from '@/services/subject.service';
import { getMediaUrl } from '@/lib/mediaUtils';
import { getMultilangValue } from '@/lib/utils/multilang';
import { getApiErrorMessage } from '@/lib/notifyReminder';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { SearchFilters } from '@/components/ui/SearchFilters';
import { Pagination } from '@/components/ui/Pagination';
import { BannerPreview } from '@/components/banners/BannerPreview';
import { BannerFormModal } from '@/components/banners/BannerFormModal';
import { toast } from 'sonner';

const PAGE_LABELS: Record<BannerAppPage, string> = {
  home: 'Bosh sahifa',
  my_courses: 'Kurslarim',
  rating: 'Reyting',
  subjects: 'Barcha fanlar',
  free_courses: 'Bepul kurslar',
  notifications: 'Bildirishnomalar',
  profile: 'Profil',
};

function formatDateShort(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('uz-UZ');
}

export default function BannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const limit = 10;

  useEffect(() => {
    loadReferenceData();
  }, []);

  useEffect(() => {
    loadBanners();
  }, [activeFilters, page]);

  useEffect(() => {
    setPage(1);
  }, [activeFilters]);

  const loadReferenceData = async () => {
    try {
      const [coursesRes, subjectsRes] = await Promise.all([
        courseService.getAllWithoutPagination(),
        subjectService.getAll(1, 500),
      ]);
      setCourses(coursesRes.data || []);
      setSubjects(subjectsRes.data || []);
    } catch (error) {
      console.error('Failed to load courses/subjects:', error);
    }
  };

  const loadBanners = async () => {
    try {
      setLoading(true);
      const response = await bannerService.getAll(page, limit, activeFilters);
      setBanners(response.data);
      setTotalItems(response.total);
    } catch (error) {
      console.error('Failed to load banners:', error);
      toast.error(getApiErrorMessage(error, 'Bannerlarni yuklashda xatolik'));
    } finally {
      setLoading(false);
    }
  };

  const courseNameMap = useMemo(() => {
    const map = new Map<string, string>();
    courses.forEach((c) => map.set(c.id, getMultilangValue(c.name) || 'Nomsiz kurs'));
    return map;
  }, [courses]);

  const subjectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    subjects.forEach((s) => map.set(s.id, getMultilangValue(s.name) || 'Nomsiz fan'));
    return map;
  }, [subjects]);

  const renderTargetBadge = (banner: Banner) => {
    const t = banner.target;
    if (!t) {
      if (banner.link_url) {
        return (
          <div className="space-y-1">
            <Badge variant="outline">Havola</Badge>
            <p className="text-xs text-muted-foreground max-w-[200px] truncate">{banner.link_url}</p>
          </div>
        );
      }
      return <span className="text-muted-foreground text-xs">—</span>;
    }

    switch (t.type) {
      case 'course':
        return (
          <div className="space-y-1">
            <Badge variant="default">Kurs</Badge>
            <p className="text-xs text-muted-foreground max-w-[200px] truncate">
              {courseNameMap.get(t.id) || t.id}
            </p>
          </div>
        );
      case 'lesson':
        return (
          <div className="space-y-1">
            <Badge variant="secondary">Dars</Badge>
            <p className="text-xs text-muted-foreground font-mono max-w-[160px] truncate">{t.id}</p>
          </div>
        );
      case 'subject':
        return (
          <div className="space-y-1">
            <Badge variant="secondary">Fan</Badge>
            <p className="text-xs text-muted-foreground max-w-[200px] truncate">
              {subjectNameMap.get(t.id) || t.id}
            </p>
          </div>
        );
      case 'page':
        return (
          <div className="space-y-1">
            <Badge variant="outline">Sahifa</Badge>
            <p className="text-xs text-muted-foreground">{PAGE_LABELS[t.page] || t.page}</p>
          </div>
        );
      case 'premium':
        return (
          <div className="space-y-1">
            <Badge variant="success">Premium</Badge>
            <p className="text-xs text-muted-foreground max-w-[200px] truncate">
              {t.id ? subjectNameMap.get(t.id) || t.id : "Umumiy ro'yxat"}
            </p>
          </div>
        );
      case 'url':
        return (
          <div className="space-y-1">
            <Badge variant="outline">Havola</Badge>
            <p className="text-xs text-muted-foreground max-w-[200px] truncate">{t.url}</p>
          </div>
        );
      case 'none':
        return <Badge variant="secondary">Bosilmaydigan</Badge>;
      default:
        return <span className="text-xs text-muted-foreground">—</span>;
    }
  };

  const handleCreate = () => {
    setEditingBanner(null);
    setIsModalOpen(true);
  };

  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setIsModalOpen(true);
  };

  const handleDelete = async (banner: Banner) => {
    if (!confirm("Ushbu bannerni o'chirishni xohlaysizmi?")) {
      return;
    }

    try {
      await bannerService.delete(banner.id);
      toast.success("Banner o'chirildi");
      loadBanners();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Bannerni o'chirishda xatolik"));
    }
  };

  const handleToggleActive = async (banner: Banner, nextActive: boolean) => {
    try {
      setTogglingId(banner.id);
      await bannerService.update(banner.id, { is_active: nextActive });
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, is_active: nextActive } : b))
      );
      toast.success(nextActive ? 'Banner faollashtirildi' : 'Banner nofaol qilindi');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Holatni yangilashda xatolik'));
    } finally {
      setTogglingId(null);
    }
  };

  const columns = [
    {
      key: 'preview',
      header: "Ko'rinish",
      render: (item: Banner) => {
        if (item.background || item.artwork_url || item.label || item.cta_text) {
          return (
            <BannerPreview
              label={item.label}
              title={item.title}
              ctaText={item.cta_text}
              background={item.background}
              artworkUrl={item.artwork_url}
              targetType={item.target?.type}
              compact
            />
          );
        }
        const legacyUrl = item.image_url?.uz || item.image_url?.ru || item.image_url?.en;
        return legacyUrl ? (
          <img
            src={getMediaUrl(legacyUrl)}
            alt="Banner"
            className="w-36 h-16 object-cover rounded-lg border"
          />
        ) : (
          <div className="w-36 h-16 rounded-lg border bg-muted/40 flex items-center justify-center text-xs text-muted-foreground">
            Rasmsiz
          </div>
        );
      },
    },
    {
      key: 'title',
      header: 'Matnlar',
      render: (item: Banner) => {
        const labelText = getMultilangValue(item.label);
        const titleText = getMultilangValue(item.title) || 'Nomsiz';
        const ctaText = getMultilangValue(item.cta_text);
        return (
          <div className="max-w-[260px] space-y-0.5">
            {labelText && (
              <p className="text-[11px] font-medium text-primary truncate">{labelText}</p>
            )}
            <p className="font-medium text-sm line-clamp-2">{titleText}</p>
            {ctaText && item.target?.type !== 'none' && (
              <p className="text-xs text-muted-foreground">Tugma: {ctaText} →</p>
            )}
          </div>
        );
      },
    },
    {
      key: 'target',
      header: "Yo'nalish",
      render: (item: Banner) => renderTargetBadge(item),
    },
    {
      key: 'status',
      header: 'Holat va muddat',
      render: (item: Banner) => {
        const active = item.is_active ?? true;
        return (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Switch
                checked={active}
                onCheckedChange={(checked) => handleToggleActive(item, checked)}
                className={togglingId === item.id ? 'opacity-50 pointer-events-none' : ''}
              />
              <Badge variant={active ? 'success' : 'secondary'}>
                {active ? 'Faol' : 'Nofaol'}
              </Badge>
            </div>
            {(item.starts_at || item.ends_at) ? (
              <p className="text-[11px] text-muted-foreground">
                {formatDateShort(item.starts_at)} — {formatDateShort(item.ends_at)}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">Muddatsiz</p>
            )}
          </div>
        );
      },
    },
    { key: 'order_num', header: 'Tartib' },
    {
      key: 'actions',
      header: 'Amallar',
      render: (item: Banner) => (
        <div className="flex gap-2">
          <Button onClick={() => handleEdit(item)} variant="outline" size="sm">
            Tahrirlash
          </Button>
          <Button onClick={() => handleDelete(item)} variant="destructive" size="sm">
            O&apos;chirish
          </Button>
        </div>
      ),
    },
  ];

  if (loading && banners.length === 0) {
    return <div className="text-center py-8">Yuklanmoqda...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Bannerlar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Native matn, gradient fon, bezak va ilova ichidagi navigatsiya bilan boshqariladi.
          </p>
        </div>
        <Button onClick={handleCreate}>Banner yaratish</Button>
      </div>

      <SearchFilters
        configs={[
          {
            key: 'title',
            label: 'Sarlavha',
            type: 'text',
            placeholder: "Sarlavha bo'yicha qidirish...",
          },
          {
            key: 'is_active',
            label: 'Faol',
            type: 'boolean',
          },
        ]}
        onFilter={setActiveFilters}
      />

      <Table data={banners} columns={columns} />

      <Pagination
        currentPage={page}
        totalItems={totalItems || banners.length}
        perPage={limit}
        onPageChange={setPage}
      />

      <BannerFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingBanner={editingBanner}
        defaultOrderNum={banners.length + 1}
        courses={courses}
        subjects={subjects}
        onSaved={loadBanners}
      />
    </div>
  );
}
