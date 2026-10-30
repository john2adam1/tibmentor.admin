'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Subject, Course, Module, Lesson, Source, SourceType, Test } from '@/types';
import { subjectService } from '@/services/subject.service';
import { courseService } from '@/services/course.service';
import { moduleService } from '@/services/module.service';
import { lessonService } from '@/services/lesson.service';
import { sourceService } from '@/services/source.service';
import { testService } from '@/services/test.service';
import { uploadService } from '@/services/upload.service';
import { remindSendNotification, getApiErrorMessage } from '@/lib/notifyReminder';
import { toast } from 'sonner';
import { getMultilangValue } from '@/lib/utils/multilang';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { MultilangInput } from '@/components/ui/MultilangInput';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { getMediaUrl } from '@/lib/mediaUtils';
import { Separator } from '@/components/ui/separator';
import { SearchFilters } from '@/components/ui/SearchFilters';

export default function LessonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = params.subjectId as string;
  const courseId = params.courseId as string;
  const moduleId = params.moduleId as string;
  const lessonId = params.lessonId as string;

  const [subject, setSubject] = useState<Subject | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [module, setModule] = useState<Module | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [testForm, setTestForm] = useState({
    title: { uz: '', ru: '', en: '' },
    time_limit_sec: '' as string,
    order_num: 1,
  });
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 1000;
  const [uploading, setUploading] = useState(false);
  const [editingSource, setEditingSource] = useState<Source | null>(null);

  const [formData, setFormData] = useState({
    lesson_id: lessonId,
    order_num: 1,
    type: 'video' as SourceType,
    name: { uz: '', ru: '', en: '' },
    url: { uz: '', ru: '', en: '' },
    video_url: { uz: '', ru: '', en: '' },
  });

  useEffect(() => {
    if (subjectId && courseId && moduleId && lessonId) {
      loadData();
    }
  }, [subjectId, courseId, moduleId, lessonId, activeFilters, page]);


  const loadData = async () => {
    try {
      const [subjectData, courseData, moduleData, lessonData, sourcesResponse] = await Promise.all([
        subjectService.getById(subjectId),
        courseService.getById(courseId),
        moduleService.getById(moduleId),
        lessonService.getById(lessonId),
        sourceService.getAll(lessonId, page, limit, activeFilters),
      ]);


      if (!subjectData || !courseData || !moduleData || !lessonData) {
        router.push('/admin/subjects');
        return;
      }

      setSubject(subjectData);
      setCourse(courseData);
      setModule(moduleData);
      setLesson(lessonData);
      setSources(sourcesResponse.data);
      setTotalItems(sourcesResponse.total);

      try {
        const testsResponse = await testService.getAll(lessonId, 1, 100);
        setTests(testsResponse.data || []);
      } catch (testError) {
        console.error('Failed to load tests:', testError);
        setTests([]);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = (type: SourceType = 'video') => {
    setEditingSource(null);
    setFormData({
      lesson_id: lessonId,
      order_num: sources.length + 1,
      type,
      name: { uz: '', ru: '', en: '' },
      url: { uz: '', ru: '', en: '' },
      video_url: { uz: '', ru: '', en: '' },
    });
    setIsModalOpen(true);
  };

  const handleFileUpload = async (file: File, language: 'uz' | 'ru' | 'en', field: 'url' | 'video_url' = 'url') => {
    try {
      setUploading(true);
      const uploadResult = formData.type === 'audio' && field === 'url'
        ? await uploadService.uploadS3(file)
        : await uploadService.upload(file);
      setFormData((prev: any) => ({
        ...prev,
        [field]: {
          ...prev[field],
          [language]: uploadResult.url,
        },
      }));
      alert('Fayl muvaffaqiyatli yuklandi!');
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('Fayl yuklashda xatolik');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (source: Source) => {
    setEditingSource(source);
    setFormData({
      lesson_id: source.lesson_id || lessonId, // Fallback if missing?
      order_num: source.order_num,
      type: source.type,
      name: source.name,
      url: source.url,
      video_url: source.video_url || { uz: '', ru: '', en: '' },
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (source: Source) => {
    if (!confirm(`Ushbu manbani o'chirishni xohlaysizmi?`)) {
      return;
    }

    try {
      await sourceService.delete(source.id);
      loadData();
    } catch (error) {
      console.error('Failed to delete source:', error);
      alert('Manbani o\'chirishda xatolik');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingSource) {
        await sourceService.update(editingSource.id, {
          ...formData,
          type: formData.type
        });
      } else {
        await sourceService.create({
          ...formData,
          type: formData.type
        });
      }
      setIsModalOpen(false);
      loadData();
      remindSendNotification();
    } catch (error) {
      console.error('Failed to save source:', error);
      toast.error(getApiErrorMessage(error, 'Manbani saqlashda xatolik'));
    }
  };

  const openTestModal = (test?: Test) => {
    if (test) {
      setEditingTest(test);
      setTestForm({
        title: test.title || { uz: '', ru: '', en: '' },
        time_limit_sec: test.time_limit_sec != null ? String(test.time_limit_sec) : '',
        order_num: test.order_num || tests.length + 1,
      });
    } else {
      setEditingTest(null);
      setTestForm({
        title: { uz: '', ru: '', en: '' },
        time_limit_sec: '',
        order_num: tests.length + 1,
      });
    }
    setIsTestModalOpen(true);
  };

  const handleDeleteTest = async (test: Test) => {
    if (!confirm('Ushbu testni o\'chirishni xohlaysizmi?')) return;
    try {
      await testService.delete(test.id);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Testni o\'chirishda xatolik'));
    }
  };

  const handleSubmitTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleUz = testForm.title.uz?.trim() || '';
    const titleRu = testForm.title.ru?.trim() || '';
    const titleEn = testForm.title.en?.trim() || '';
    if (!titleUz || !titleRu || !titleEn) {
      toast.error('Test nomini barcha tillarda to\'ldiring');
      return;
    }

    const timeLimit = testForm.time_limit_sec.trim() === ''
      ? null
      : Number(testForm.time_limit_sec);

    if (timeLimit !== null && (Number.isNaN(timeLimit) || timeLimit < 0)) {
      toast.error('Vaqt chegarasi soniyalarda musbat son bo\'lishi kerak');
      return;
    }

    const payload = {
      title: { uz: titleUz, ru: titleRu, en: titleEn },
      time_limit_sec: timeLimit,
      order_num: testForm.order_num,
    };

    try {
      if (editingTest) {
        await testService.update(editingTest.id, payload);
        setIsTestModalOpen(false);
        loadData();
      } else {
        const created = await testService.create({
          lesson_id: lessonId,
          ...payload,
        });
        setIsTestModalOpen(false);
        if (created.id) {
          router.push(`/admin/subjects/${subjectId}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/tests/${created.id}`);
        } else {
          loadData();
        }
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Testni saqlashda xatolik'));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Yuklanmoqda...</p>
      </div>
    );
  }

  if (!subject || !course || !module || !lesson) {
    return null;
  }

  const breadcrumbItems = [
    { label: 'Fanlar', href: '/admin/subjects' },
    { label: subject?.name?.uz || subject?.name?.ru || subject?.name?.en || 'Nomsiz fan', href: `/admin/subjects/${subjectId}` },
    { label: course?.name?.uz || course?.name?.ru || course?.name?.en || 'Nomsiz kurs', href: `/admin/subjects/${subjectId}/courses/${courseId}` },
    { label: module?.name?.uz || module?.name?.ru || module?.name?.en || 'Nomsiz modul', href: `/admin/subjects/${subjectId}/courses/${courseId}/modules/${moduleId}` },
    { label: lesson?.name?.uz || lesson?.name?.ru || lesson?.name?.en || 'Nomsiz dars' },
  ];

  const sourceTypeOptions = [
    { value: 'video', label: 'Video' },
    { value: 'audio', label: 'Audio' },
    { value: 'document', label: 'Hujjat' },
    { value: 'test', label: 'Eski PDF test (ilovada ko‘rinmaydi)' },
  ];

  const sourceTypeLabel = (type: SourceType) => {
    if (type === 'video') return 'Video';
    if (type === 'audio') return 'Audio';
    if (type === 'document') return 'Hujjat';
    return 'Eski PDF test';
  };

  const testDetailPath = (testId: string) =>
    `/admin/subjects/${subjectId}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/tests/${testId}`;

  return (
    <div className="space-y-6">
      <Breadcrumb items={breadcrumbItems} />

      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {lesson?.name?.uz || lesson?.name?.ru || lesson?.name?.en || 'Nomsiz dars'}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-sm text-muted-foreground">{lesson.duration} daqiqa</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => handleCreate('video')}>Video qo'shish</Button>
          <Button onClick={() => handleCreate('audio')} variant="outline">Audio qo'shish</Button>
          <Button onClick={() => handleCreate('document')} variant="outline">Hujjat qo'shish</Button>
          <Button onClick={() => openTestModal()} variant="secondary">Test qo'shish</Button>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Testlar</CardTitle>
              <CardDescription>
                {tests.length === 0
                  ? 'Ushbu darsda testlar mavjud emas'
                  : `${tests.length} ta test ushbu darsda`}
              </CardDescription>
            </div>
            <Button onClick={() => openTestModal()} size="sm">Test qo'shish</Button>
          </div>
        </CardHeader>
        <CardContent>
          {tests.length === 0 ? (
            <p className="text-muted-foreground text-sm">Yangi testlar shu yerda yaratiladi. Eski PDF testlar pastdagi manbalarda qoladi.</p>
          ) : (
            <div className="space-y-2">
              {tests
                .slice()
                .sort((a, b) => a.order_num - b.order_num)
                .map((test) => (
                  <Card key={test.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-semibold">{getMultilangValue(test.title)}</h3>
                        <p className="text-sm text-muted-foreground">
                          {test.question_count ?? test.questions?.length ?? 0} ta savol
                          {' · '}
                          {test.time_limit_sec ? `${test.time_limit_sec} soniya` : 'Vaqt cheklanmagan'}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" onClick={() => router.push(testDetailPath(test.id))}>
                          Savollar
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openTestModal(test)}>
                          Tahrirlash
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDeleteTest(test)}>
                          O'chirish
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Manbalar</CardTitle>
              <CardDescription>
                {sources.length === 0
                  ? 'Ushbu darsda manbalar mavjud emas'
                  : `${sources.length} ta manba ushbu darsda`}
              </CardDescription>
            </div>
          </div>
          <div className="mt-4">
            <SearchFilters
              configs={[
                { key: 'name', label: 'Manba nomi', type: 'text', placeholder: 'Manba nomi bo\'yicha qidirish...' },
                { key: 'type', label: 'Tur', type: 'select', options: [{ value: 'video', label: 'Video' }, { value: 'audio', label: 'Audio' }, { value: 'document', label: 'Hujjat' }, { value: 'test', label: 'Eski PDF test' }] }
              ]}
              onFilter={setActiveFilters}
            />
          </div>
        </CardHeader>
        <CardContent>
          {sources.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">Manbalar topilmadi</p>
              <Button onClick={() => handleCreate('video')}>Birinchi manbani yaratish</Button>
            </div>
          ) : (
            <div className="space-y-2">
              {sources
                .sort((a, b) => a.order_num - b.order_num)
                .map((source) => (
                  <Card key={source.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-semibold">
                            {source.order_num}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold">
                              {source.name?.uz || source.name?.ru || source.name?.en || 'Nomsiz manba'}
                            </h3>
                            <div className="flex flex-col gap-1">
                              <a
                                href={getMediaUrl(source.url?.uz || source.url?.ru || source.url?.en)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-500 hover:underline flex items-center"
                                download={source.type !== 'video'}
                              >
                                {source.type !== 'video' && (
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="7 10 12 15 17 10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                  </svg>
                                )}
                                {source.url?.uz || source.url?.ru || source.url?.en}
                              </a>
                              {source.type !== 'video' && (
                                <span className="text-xs text-muted-foreground italic">
                                  Faylni yuklab olish uchun bosing
                                </span>
                              )}
                              {source.type === 'video' && source.video_url && (source.video_url.uz || source.video_url.ru || source.video_url.en) && (
                                <div className="mt-1">
                                  <a
                                    href={getMediaUrl(source.video_url?.uz || source.video_url?.ru || source.video_url?.en)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-green-600 hover:underline flex items-center"
                                  >
                                    Server Video URL: {source.video_url?.uz || source.video_url?.ru || source.video_url?.en}
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                          <Badge variant="outline">{sourceTypeLabel(source.type)}</Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleEdit(source)}
                            variant="outline"
                            size="sm"
                          >
                            Tahrirlash
                          </Button>
                          <Button
                            onClick={() => handleDelete(source)}
                            variant="destructive"
                            size="sm"
                          >
                            O'chirish
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* <Pagination
        currentPage={page}
        totalItems={totalItems}
        perPage={limit}
        onPageChange={setPage}
      /> */}


      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSource ? 'Manbani tahrirlash' : 'Manba qo\'shish'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <MultilangInput
            label="Nom"
            value={formData.name}
            onChange={(name) => setFormData({ ...formData, name })}
            required
          />
          <div className="space-y-4">
            <label className="text-sm font-medium">
              {formData.type === 'video' ? 'YouTube URLlari' : formData.type === 'audio' ? 'Audio URL yoki fayl' : 'URLlar yoki Fayl yuklash'}
            </label>
            {(['uz', 'ru', 'en'] as const).map((lang) => (
              <div key={lang} className="space-y-2">
                <label className="text-xs font-medium uppercase">{lang}</label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={formData.url[lang] || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      url: { ...formData.url, [lang]: e.target.value }
                    })}
                    placeholder={
                      formData.type === 'video'
                        ? `${lang.toUpperCase()} YouTube URLini kiriting`
                        : `${lang.toUpperCase()} URLini kiriting yoki fayl yuklang`
                    }
                    className="flex-1"
                  />
                  {formData.type !== 'video' && (
                    <>
                      <input
                        type="file"
                        id={`file-upload-${lang}`}
                        accept={formData.type === 'audio' ? 'audio/*' : 'application/pdf'}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, lang);
                          }
                        }}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById(`file-upload-${lang}`)?.click()}
                        disabled={uploading}
                      >
                        {uploading ? 'Yuklanmoqda...' : 'Yuklash'}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* EXTRA EDIT FIELD FOR VIDEO SOURCES */}
          {formData.type === 'video' && editingSource && (
            <div className="space-y-4 pt-4 border-t">
              <label className="text-sm font-medium">
                Server Video URL / Fayl yuklash (Faqat Tahrirlash)
              </label>
              {(['uz', 'ru', 'en'] as const).map((lang) => (
                <div key={lang} className="space-y-2">
                  <label className="text-xs font-medium uppercase">{lang} Video</label>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      value={formData.video_url?.[lang] || ''}
                      onChange={(e) => setFormData((prev: any) => ({
                        ...prev,
                        video_url: { ...prev.video_url, [lang]: e.target.value }
                      }))}
                      placeholder={`${lang.toUpperCase()} Server Video URLini kiriting`}
                      className="flex-1"
                    />
                    <input
                      type="file"
                      id={`video-upload-${lang}`}
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleFileUpload(file, lang, 'video_url');
                        }
                      }}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById(`video-upload-${lang}`)?.click()}
                      disabled={uploading}
                    >
                      {uploading ? 'Yuklanmoqda...' : 'Video Yuklash'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Select
            label="Tur"
            options={sourceTypeOptions}
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as SourceType })}
            required
          />
          <Input
            label="Tartib raqami"
            type="number"
            value={formData.order_num}
            onChange={(e) => setFormData({ ...formData, order_num: parseInt(e.target.value) || 1 })}
            required
          />
          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit">Saqlash</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isTestModalOpen}
        onClose={() => setIsTestModalOpen(false)}
        title={editingTest ? 'Testni tahrirlash' : 'Test yaratish'}
      >
        <form onSubmit={handleSubmitTest} className="space-y-4">
          <MultilangInput
            label="Nom"
            value={testForm.title}
            onChange={(title) => setTestForm({ ...testForm, title })}
            required
          />
          <Input
            label="Vaqt chegarasi (soniya)"
            type="number"
            min={0}
            value={testForm.time_limit_sec}
            onChange={(e) => setTestForm({ ...testForm, time_limit_sec: e.target.value })}
            placeholder="Bo'sh qoldiring — cheklanmagan"
          />
          <Input
            label="Tartib raqami"
            type="number"
            value={testForm.order_num}
            onChange={(e) => setTestForm({ ...testForm, order_num: parseInt(e.target.value) || 1 })}
            required
          />
          <p className="text-sm text-muted-foreground">
            Yaratgandan so'ng savollarni qo'shishingiz yoki Excel'dan import qilishingiz mumkin.
          </p>
          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsTestModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit">Saqlash</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

