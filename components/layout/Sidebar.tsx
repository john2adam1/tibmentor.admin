'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';

type IconProps = { className?: string };

const svg = (children: React.ReactNode) =>
  function Icon({ className = 'w-[18px] h-[18px]' }: IconProps) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    );
  };

const icons = {
  dashboard: svg(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  tree: svg(<><path d="M4 5h6M4 12h6M4 19h6" /><path d="M14 5h6M14 12h6M14 19h6" opacity="0" /><circle cx="5" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="19" r="1.5" /><path d="M5 6.5V12h5.5M12 13.5V19h5.5" /></>),
  folder: svg(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />),
  image: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-9 9" /></>),
  bell: svg(<><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7Z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  users: svg(<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 5.2a3.2 3.2 0 0 1 0 6M18 14.4c1.8.8 3 2.6 3 4.6" /></>),
  trophy: svg(<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v1a3 3 0 0 0 4 2.8M16 6h4v1a3 3 0 0 1-4 2.8M12 13v4M8 20h8M10 17h4" /></>),
  teacher: svg(<><circle cx="12" cy="8" r="3.4" /><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" /><path d="m9.5 15.5 2.5 2.5 2.5-2.5" /></>),
  star: svg(<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />),
  map: svg(<><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" /></>),
  info: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  phone: svg(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />),
  tag: svg(<><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.3" /></>),
  cart: svg(<><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2.5l2.2 11h10.6L21 8H6.5" /></>),
  help: svg(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" /></>),
};

type MenuItem = { path: string; label: string; icon: keyof typeof icons };

const groups: { title?: string; items: MenuItem[] }[] = [
  {
    items: [
      { path: '/admin/dashboard', label: 'Asosiy', icon: 'dashboard' },
    ],
  },
  {
    title: 'Kontent',
    items: [
      { path: '/admin/content', label: 'Kontent daraxti', icon: 'tree' },
      { path: '/admin/subjects', label: 'Fanlar', icon: 'folder' },
      { path: '/admin/teachers', label: 'O\'qituvchilar', icon: 'teacher' },
      { path: '/admin/banners', label: 'Bannerlar', icon: 'image' },
      { path: '/admin/notifications', label: 'Xabarnomalar', icon: 'bell' },
    ],
  },
  {
    title: 'Foydalanuvchilar',
    items: [
      { path: '/admin/users', label: 'Foydalanuvchilar', icon: 'users' },
      { path: '/admin/users/rating', label: 'Reyting', icon: 'trophy' },
    ],
  },
  {
    title: 'Savdo',
    items: [
      { path: '/admin/premium', label: 'Premium', icon: 'star' },
      { path: '/admin/orders', label: 'Buyurtmalar', icon: 'cart' },
      { path: '/admin/promocodes', label: 'Promokodlar', icon: 'tag' },
    ],
  },
  {
    title: 'Ilova',
    items: [
      { path: '/admin/app-routes', label: 'Ilova yo\'nalishlari', icon: 'map' },
      { path: '/admin/about', label: 'Biz haqimizda', icon: 'info' },
      { path: '/admin/contact', label: 'Aloqa', icon: 'phone' },
      { path: '/admin/faq', label: 'Savol-javoblar', icon: 'help' },
    ],
  },
];

const allPaths = groups.flatMap((g) => g.items.map((i) => i.path));

export function Sidebar() {
  const pathname = usePathname();

  // most specific match wins (so /users/rating doesn't also highlight /users)
  const activePath = allPaths
    .filter((p) => pathname === p || pathname.startsWith(p + '/'))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside className="w-64 shrink-0 border-r bg-card/60 backdrop-blur sticky top-0 h-screen flex flex-col">
      <div className="px-5 h-16 flex items-center gap-3 border-b">
        <img src="/logo.png" alt="TibMentor" className="w-9 h-9 rounded-xl bg-white object-contain p-0.5" />
        <div className="leading-tight">
          <h1 className="text-sm font-semibold">TibMentor</h1>
          <p className="text-xs text-muted-foreground">Admin panel</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group, gi) => (
          <div key={gi}>
            {group.title && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = icons[item.icon];
                const isActive = item.path === activePath;
                return (
                  <li key={item.path}>
                    <Link
                      href={item.path}
                      className={`group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${isActive
                        ? 'bg-primary/15 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary" />
                      )}
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
