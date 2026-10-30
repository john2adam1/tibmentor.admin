'use client';

import { useState, useEffect } from 'react';
import { User, Course, Tariff } from '@/types';
import { userService } from '@/services/user.service';
import { courseService } from '@/services/course.service';
import { tariffService } from '@/services/tariff.service';
import { Table } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { UserCoursesModal } from '@/components/ui/UserCoursesModal';
import { UserDetailsModal } from '@/components/ui/UserDetailsModal';
import { SearchFilters, FilterConfig } from '@/components/ui/SearchFilters';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/notifyReminder';

function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' });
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
      if (searchVal) {
        if (isPhone) {
          backendFilters.phone_number = searchVal;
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

  const handleUstozToggle = async (user: User, isUstoz: boolean) => {
    const name = user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'foydalanuvchi';
    const confirmed = confirm(
      isUstoz
        ? `${name} ga "Ustoz" unvonini berasizmi? Barcha kurslar doimiy ochiladi.`
        : `${name} dan "Ustoz" unvonini olib tashlaysizmi?`
    );
    if (!confirmed) return;

    try {
      await userService.setUstoz(user.id, isUstoz);
      toast.success(isUstoz ? 'Ustoz unvoni berildi' : 'Ustoz unvoni olib tashlandi');
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Ustoz unvonini o\'zgartirishda xatolik'));
    }
  };


  const columns = [
    {
      key: 'name',
      header: 'Ism',
      render: (item: User) => item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Foydalanuvchi'
    },
    { key: 'phone_number', header: 'Telefon' },
    { key: 'email', header: 'Email' },
    {
      key: 'first_login_at',
      header: 'Birinchi kirish',
      render: (item: User) => formatDateTime(item.first_login_at || item.created_at),
    },
    {
      key: 'last_seen_at',
      header: 'Oxirgi faollik',
      render: (item: User) => item.last_seen_at ? formatDateTime(item.last_seen_at) : 'Hali kirmagan',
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
      header: 'Ustoz',
      render: (item: User) => (
        <Switch
          checked={!!item.is_ustoz}
          onCheckedChange={(checked) => handleUstozToggle(item, checked)}
          label={item.is_ustoz ? 'Ha' : 'Yo‘q'}
        />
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
    </div>
  );
}
