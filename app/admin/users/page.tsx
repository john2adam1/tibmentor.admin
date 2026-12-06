'use client';

import { useState, useEffect } from 'react';
import { User, Course, Tariff } from '@/types';
import { userService } from '@/services/user.service';
import { courseService } from '@/services/course.service';
import { tariffService } from '@/services/tariff.service';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/badge';
import { UserCoursesModal } from '@/components/ui/UserCoursesModal';
import { UserDetailsModal } from '@/components/ui/UserDetailsModal';
import { SearchFilters, FilterConfig } from '@/components/ui/SearchFilters';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/notifyReminder';

const TZ = 'Asia/Tashkent';

function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short', timeZone: TZ });
}

/** DD.MM.YYYY (Toshkent vaqti) */
function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return `${get('day')}.${get('month')}.${get('year')}`;
}

/** HH:MM, 24 soatlik (Toshkent vaqti) */
function formatTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(date);
}

function displayName(user: User) {
  return user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Foydalanuvchi';
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUserCoursesModalOpen, setIsUserCoursesModalOpen] = useState(false);
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [selectedUserForCourses, setSelectedUserForCourses] = useState<User | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [ustozTarget, setUstozTarget] = useState<{ user: User; grant: boolean } | null>(null);
  const [ustozSaving, setUstozSaving] = useState(false);
  const limit = 10;


  useEffect(() => {
    setPage(1); // Reset to first page when filters change
  }, [activeFilters]);

  useEffect(() => {
    loadData();
  }, [activeFilters, page]);


  const loadData = async () => {
    try {
      setLoading(true);

      const searchVal = activeFilters.search || '';
      // If it looks like a phone number, we use backend's phone_number filter
      const isPhone = /^\+?[0-9\s\-]{5,}$/.test(searchVal);

      const backendFilters: any = { ...activeFilters };
      delete backendFilters.title;
      if (activeFilters.title === 'ustoz') backendFilters.is_ustoz = true;
      if (activeFilters.title === 'regular') backendFilters.is_ustoz = false;
      if (searchVal) {
        if (isPhone) {
          backendFilters.phone_number = searchVal.replace(/[\s\-()]/g, '');
        }
        delete backendFilters.search;
      }

      // If we are searching by email or name (combined), we might need local filtering
      const isEmailSearch = !!(searchVal && !isPhone && (searchVal.includes('@') || searchVal.includes('.')));
      const searchLimit = isEmailSearch ? 1000 : limit;

      const [usersResponse, coursesResponse, tariffsResponse] = await Promise.all([
        userService.getAll(page, searchLimit, backendFilters),
        courseService.getAllWithoutPagination(undefined, { is_public: false }),
        tariffService.getAll(),
      ]);

      let filteredUsers = usersResponse.data;

      // Local filtering fallback for Email and Name when using combined search
      if (searchVal && !isPhone) {
        const lowerSearch = searchVal.toLowerCase();
        filteredUsers = filteredUsers.filter(u =>
          u.email?.toLowerCase().includes(lowerSearch) ||
          `${u.first_name || ''} ${u.last_name || ''} ${u.name || ''}`.toLowerCase().includes(lowerSearch)
        );
      }

      // Unvon filtri: backend qo'llamasa ham to'g'ri ishlashi uchun lokal tekshiruv
      if (activeFilters.title === 'ustoz') filteredUsers = filteredUsers.filter((u) => !!u.is_ustoz);
      if (activeFilters.title === 'regular') filteredUsers = filteredUsers.filter((u) => !u.is_ustoz);

      setUsers(filteredUsers);

      const total = usersResponse.total;

      if (searchVal && !isPhone && filteredUsers.length < total) {
        setTotalItems(filteredUsers.length);
      } else {
        setTotalItems(total);
      }

      setCourses(coursesResponse.data);
      setTariffs(tariffsResponse.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };


  const handleUserCoursesClick = (user: User) => {
    setSelectedUserForCourses(user);
    setIsUserCoursesModalOpen(true);
  };

  const handleGrantPermissionClick = (user: User) => {
    setSelectedUserForCourses(user);
    setIsGrantModalOpen(true);
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`Haqiqatan ham ${user.name} foydalanuvchisini o'chirmoqchimisiz?`)) {
      return;
    }

    try {
      await userService.delete(user.id);
      loadData();
    } catch (error) {
      console.error('Failed to delete user:', error);
      alert('Foydalanuvchini o\'chirishda xatolik');
    }
  };

  const confirmUstoz = async () => {
    if (!ustozTarget) return;
    const { user, grant } = ustozTarget;
    try {
      setUstozSaving(true);
      await userService.setUstoz(user.id, grant);
      toast.success(grant ? 'Ustoz unvoni berildi' : 'Ustoz unvoni olib tashlandi');
      setUstozTarget(null);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Ustoz unvonini o\'zgartirishda xatolik'));
    } finally {
      setUstozSaving(false);
    }
  };


  const columns = [
    {
      key: 'name',
      header: 'Ism',
      render: (item: User) => {
        const fullName = item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim();
        return fullName || <span className="text-muted-foreground italic">Ism kiritilmagan</span>;
      }
    },
    { key: 'phone_number', header: 'Telefon' },
    {
      key: 'email',
      header: 'Email',
      render: (item: User) => item.email || <span className="text-muted-foreground">—</span>,
    },
    {
      key: 'last_seen_date',
      header: 'Ilovaga kirgan sanasi',
      render: (item: User) => (
        <div>
          <div>{formatDate(item.last_seen_at)}</div>
          {item.first_login_at && (
            <div className="text-xs text-muted-foreground">birinchi: {formatDate(item.first_login_at)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'last_seen_time',
      header: 'Oxirgi marta kirgan vaqti',
      render: (item: User) => formatTime(item.last_seen_at),
    },
    {
      key: 'premium',
      header: 'Premium',
      render: (item: User) => item.is_premium ? (
        <div>
          <Badge variant="success">Premium</Badge>
          {item.premium_until && (
            <div className="text-xs text-muted-foreground mt-1">{formatDateTime(item.premium_until)}</div>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground">Yo‘q</span>
      ),
    },
    {
      key: 'is_ustoz',
      header: 'Unvon',
      render: (item: User) => item.is_ustoz ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-500">🎓 Ustoz</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'actions',
      header: 'Amallar',
      render: (item: User) => (
        <div className="flex gap-2">
          <Button onClick={() => setSelectedUserId(item.id)} variant="outline" size="sm">
            Batafsil
          </Button>
          <Button onClick={() => handleUserCoursesClick(item)} variant="outline" size="sm">
            Kurslar
          </Button>
          <Button onClick={() => handleGrantPermissionClick(item)} variant="default" size="sm">
            Ruxsat berish
          </Button>
          <Button
            onClick={() => setUstozTarget({ user: item, grant: !item.is_ustoz })}
            variant={item.is_ustoz ? 'secondary' : 'outline'}
            size="sm"
            className={item.is_ustoz ? '' : 'border-amber-500/40 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 hover:text-amber-500'}
          >
            {item.is_ustoz ? 'Unvonni olib tashlash' : '🎓 Ustoz unvoni berish'}
          </Button>
          <Button onClick={() => handleDelete(item)} variant="destructive" size="sm">
            O'chirish
          </Button>
        </div>
      ),
    },
  ];

  const filterConfigs: FilterConfig[] = [
    { key: 'name', label: 'Ism', type: 'text', placeholder: 'Ism bo\'yicha qidirish...' },
    { key: 'search', label: 'Telefon yoki Email', type: 'text', placeholder: 'Telefon yoki Email...' },
    { key: 'title', label: 'Unvon', type: 'select', options: [{ value: 'ustoz', label: 'Ustozlar' }, { value: 'regular', label: 'Oddiy' }] },
  ];

  if (loading && users.length === 0) {
    return <div className="text-center py-8">Yuklanmoqda...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Foydalanuvchilar</h1>

      <SearchFilters configs={filterConfigs} onFilter={setActiveFilters} />

      <Table data={users} columns={columns} />

      <Pagination
        currentPage={page}
        totalItems={totalItems || users.length}
        perPage={limit}
        onPageChange={setPage}
      />



      <UserCoursesModal
        isOpen={isUserCoursesModalOpen}
        onClose={() => {
          setIsUserCoursesModalOpen(false);
          setSelectedUserForCourses(null);
        }}
        user={selectedUserForCourses}
        allCourses={courses}
        allTariffs={tariffs}
        showGrantForm={false}
      />

      <UserCoursesModal
        isOpen={isGrantModalOpen}
        onClose={() => {
          setIsGrantModalOpen(false);
          setSelectedUserForCourses(null);
        }}
        user={selectedUserForCourses}
        allCourses={courses}
        allTariffs={tariffs}
        showGrantForm={true}
      />

      <UserDetailsModal
        isOpen={!!selectedUserId}
        onClose={() => setSelectedUserId(null)}
        userId={selectedUserId}
        onUpdated={loadData}
      />

      <Modal
        isOpen={!!ustozTarget}
        onClose={() => setUstozTarget(null)}
        title={ustozTarget ? (ustozTarget.grant ? `${displayName(ustozTarget.user)}'ga Ustoz unvoni berilsinmi?` : `${displayName(ustozTarget.user)}dan Ustoz unvoni olib tashlansinmi?`) : ''}
        maxWidth="max-w-md"
      >
        {ustozTarget && (
          <div className="space-y-4">
            {ustozTarget.user.phone_number && (
              <p className="text-sm text-muted-foreground">{ustozTarget.user.phone_number}</p>
            )}
            {ustozTarget.grant ? (
              <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
                <li>Ilovadagi <b>barcha kurslar</b> doimiy ochiladi (Premium'siz, muddatsiz)</li>
                <li>Profilda «🎓 Ustoz» belgisi chiqadi</li>
                <li>Unvonni istalgan vaqtda olib tashlash mumkin</li>
              </ul>
            ) : (
              <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
                <li>Doimiy kirish yopiladi va «Ustoz» belgisi yo'qoladi.</li>
                <li>Faol Premium bo'lsa, u tugaguncha kirish davom etadi.</li>
              </ul>
            )}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setUstozTarget(null)}>Bekor qilish</Button>
              <Button
                onClick={confirmUstoz}
                disabled={ustozSaving}
                className={ustozTarget.grant ? 'bg-amber-500 text-black hover:bg-amber-400' : ''}
              >
                {ustozSaving ? 'Saqlanmoqda...' : ustozTarget.grant ? 'Unvon berish' : 'Olib tashlash'}
              </Button>
            </div>
            {ustozTarget.grant && (
              <p className="text-xs text-muted-foreground">Tasdiqlangach unvon darhol amal qiladi</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
