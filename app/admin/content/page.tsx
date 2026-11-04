'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Lesson, Module, Subject, Course, Test } from '@/types';
import { subjectService } from '@/services/subject.service';
import { courseService } from '@/services/course.service';
import { moduleService } from '@/services/module.service';
import { lessonService } from '@/services/lesson.service';
import { testService } from '@/services/test.service';
import { getApiErrorMessage } from '@/lib/notifyReminder';
import { getMultilangValue } from '@/lib/utils/multilang';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/badge';
import { LessonEditor } from '@/components/content/LessonEditor';
import { TestEditor } from '@/components/content/TestEditor';
import { LessonFormModal, ModuleFormModal } from '@/components/content/ContentForms';

type NodeType = 'subject' | 'course' | 'module' | 'lesson' | 'test';

interface Ctx {
  subjectId?: string;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
}

interface TreeNode {
  type: NodeType;
  id: string;
  label: string;
  ctx: Ctx; // ids of ancestors (not including itself)
  raw?: any;
}

const ICONS: Record<NodeType, string> = {
  subject: '📁',
  course: '📘',
  module: '🗂️',
  lesson: '📄',
  test: '📝',
};

const TYPE_LABEL: Record<NodeType, string> = {
  subject: 'Fan',
  course: 'Kurs',
  module: 'Modul',
  lesson: 'Dars',
  test: 'Test',
};

const keyOf = (type: NodeType, id: string) => `${type}:${id}`;
const ROOT = 'root';
const STORAGE_KEY = 'admin_content_selection';

const label = (v: any, fallback: string) => getMultilangValue(v) || fallback;

/** Ids for this node (including itself) */
function fullCtx(n: { type: NodeType; id: string; ctx: Ctx }): Ctx {
  const c: Ctx = { ...n.ctx };
  if (n.type === 'subject') c.subjectId = n.id;
  if (n.type === 'course') c.courseId = n.id;
  if (n.type === 'module') c.moduleId = n.id;
  if (n.type === 'lesson') c.lessonId = n.id;
  return c;
}

async function fetchChildren(type: NodeType | null, id: string | null, ctx: Ctx): Promise<TreeNode[]> {
  if (type === null) {
    const res = await subjectService.getAll(1, 200);
    return (res.data || [])
      .slice()
      .sort((a: Subject, b: Subject) => (a.order_num || 0) - (b.order_num || 0))
      .map((s: Subject) => ({ type: 'subject', id: s.id, label: label(s.name, 'Nomsiz fan'), ctx: {}, raw: s }));
  }
  const childCtx = fullCtx({ type, id: id!, ctx });
  if (type === 'subject') {
    const res = await courseService.getAll(id!, 1, 200);
    return (res.data || [])
      .slice()
      .sort((a: Course, b: Course) => (a.order_num || 0) - (b.order_num || 0))
      .map((c: Course) => ({ type: 'course', id: c.id, label: label(c.name, 'Nomsiz kurs'), ctx: childCtx, raw: c }));
  }
  if (type === 'course') {
    const res = await moduleService.getAll(id!, 1, 200);
    return (res.data || [])
      .slice()
      .sort((a: Module, b: Module) => (a.order_num || 0) - (b.order_num || 0))
      .map((m: Module) => ({ type: 'module', id: m.id, label: label(m.name, 'Nomsiz modul'), ctx: childCtx, raw: m }));
  }
  if (type === 'module') {
    const res = await lessonService.getAll(id!, 1, 1000);
    return (res.data || [])
      .slice()
      .sort((a: Lesson, b: Lesson) => (a.order_num || 0) - (b.order_num || 0))
      .map((l: Lesson) => ({ type: 'lesson', id: l.id, label: label(l.name, 'Nomsiz dars'), ctx: childCtx, raw: l }));
  }
  if (type === 'lesson') {
    const res = await testService.getAll(id!, 1, 100);
    return (res.data || [])
      .slice()
      .sort((a: Test, b: Test) => (a.order_num || 0) - (b.order_num || 0))
      .map((t: Test) => ({ type: 'test', id: t.id, label: label(t.title, 'Nomsiz test'), ctx: childCtx, raw: t }));
  }
  return [];
}

export default function ContentPage() {
  const [children, setChildren] = useState<Record<string, TreeNode[]>>({});
  const [nodes, setNodes] = useState<Record<string, TreeNode>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [paneVersion, setPaneVersion] = useState(0);
  const [filter, setFilter] = useState('');
  const [action, setAction] = useState<{ key: string; type: 'test' | 'video' | 'audio' | 'document'; nonce: number } | null>(null);

  // modals
  const [moduleModal, setModuleModal] = useState<{ courseId: string; module?: Module | null; nextOrder: number } | null>(null);
  const [lessonModal, setLessonModal] = useState<{ moduleId: string; lesson?: Lesson | null; nextOrder: number } | null>(null);

  // resizable / collapsible tree panel
  const [treeWidth, setTreeWidth] = useState(320);
  const [treeCollapsed, setTreeCollapsed] = useState(false);
  const resizing = useRef(false);

  useEffect(() => {
    try {
      const w = Number(localStorage.getItem('admin_tree_width'));
      if (w >= 220 && w <= 640) setTreeWidth(w);
      if (localStorage.getItem('admin_tree_collapsed') === '1') setTreeCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!resizing.current) return;
      const left = document.getElementById('content-tree-panel')?.getBoundingClientRect().left || 0;
      setTreeWidth(Math.min(640, Math.max(220, e.clientX - left)));
    };
    const onUp = () => {
      if (!resizing.current) return;
      resizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setTreeWidth((w) => {
        try {
          localStorage.setItem('admin_tree_width', String(w));
        } catch {
          /* ignore */
        }
        return w;
      });
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const toggleCollapsed = () => {
    setTreeCollapsed((v) => {
      try {
        localStorage.setItem('admin_tree_collapsed', v ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !v;
    });
  };

  const childrenRef = useRef(children);
  childrenRef.current = children;

  const registerNodes = (list: TreeNode[]) =>
    setNodes((prev) => {
      const next = { ...prev };
      list.forEach((n) => (next[keyOf(n.type, n.id)] = n));
      return next;
    });

  const load = useCallback(async (type: NodeType | null, id: string | null, ctx: Ctx) => {
    const key = type ? keyOf(type, id!) : ROOT;
    setLoadingKeys((prev) => new Set(prev).add(key));
    try {
      const list = await fetchChildren(type, id, ctx);
      setChildren((prev) => ({ ...prev, [key]: list }));
      registerNodes(list);
      return list;
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Ma\'lumotlarni yuklashda xatolik'));
      return [];
    } finally {
      setLoadingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const reload = useCallback(
    (type: NodeType | null, id: string | null, ctx: Ctx) => load(type, id, ctx),
    [load]
  );

  // initial: root + restore last selection
  useEffect(() => {
    (async () => {
      await load(null, null, {});
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as TreeNode | null;
        if (!saved) return;
        const chain: { type: NodeType; id: string; ctx: Ctx }[] = [];
        const c = saved.ctx;
        if (c.subjectId) chain.push({ type: 'subject', id: c.subjectId, ctx: {} });
        if (c.courseId) chain.push({ type: 'course', id: c.courseId, ctx: { subjectId: c.subjectId } });
        if (c.moduleId) chain.push({ type: 'module', id: c.moduleId, ctx: { subjectId: c.subjectId, courseId: c.courseId } });
        if (c.lessonId) chain.push({ type: 'lesson', id: c.lessonId, ctx: { subjectId: c.subjectId, courseId: c.courseId, moduleId: c.moduleId } });
        const open = new Set<string>();
        for (const a of chain) {
          await load(a.type, a.id, a.ctx);
          open.add(keyOf(a.type, a.id));
        }
        setExpanded(open);
        setNodes((prev) => ({ ...prev, [keyOf(saved.type, saved.id)]: prev[keyOf(saved.type, saved.id)] || saved }));
        setSelectedKey(keyOf(saved.type, saved.id));
      } catch {
        /* ignore */
      }
    })();
  }, [load]);

  // clear one-shot action
  useEffect(() => {
    if (!action) return;
    const t = setTimeout(() => setAction(null), 800);
    return () => clearTimeout(t);
  }, [action]);

  const selected = selectedKey ? nodes[selectedKey] : null;

  const select = (node: TreeNode) => {
    const key = keyOf(node.type, node.id);
    setSelectedKey(key);
    setNodes((prev) => ({ ...prev, [key]: node }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...node, raw: undefined }));
    } catch {
      /* ignore */
    }
  };

  const hasChildren = (n: TreeNode) => n.type !== 'test';

  const expand = async (node: TreeNode) => {
    const key = keyOf(node.type, node.id);
    setExpanded((prev) => new Set(prev).add(key));
    if (!childrenRef.current[key]) await load(node.type, node.id, node.ctx);
  };

  const toggle = async (node: TreeNode) => {
    const key = keyOf(node.type, node.id);
    if (expanded.has(key)) {
      setExpanded((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    } else {
      await expand(node);
    }
  };

  const reloadNode = (node: TreeNode) => reload(node.type, node.id, node.ctx);

  /** reload children of the parent of `node` (siblings list), based on ctx */
  const reloadParentOf = (type: NodeType, ctx: Ctx) => {
    if (type === 'subject') return reload(null, null, {});
    if (type === 'course') return reload('subject', ctx.subjectId!, {});
    if (type === 'module') return reload('course', ctx.courseId!, { subjectId: ctx.subjectId });
    if (type === 'lesson') return reload('module', ctx.moduleId!, { subjectId: ctx.subjectId, courseId: ctx.courseId });
    return reload('lesson', ctx.lessonId!, { subjectId: ctx.subjectId, courseId: ctx.courseId, moduleId: ctx.moduleId });
  };

  const handleDelete = async (node: TreeNode) => {
    const name = TYPE_LABEL[node.type].toLowerCase();
    if (!confirm(`Ushbu ${name}ni o'chirishni xohlaysizmi? Ichidagi barcha ma'lumotlar ham o'chib ketishi mumkin.`)) return;
    try {
      if (node.type === 'module') await moduleService.delete(node.id);
      else if (node.type === 'lesson') await lessonService.delete(node.id);
      else if (node.type === 'test') await testService.delete(node.id);
      else if (node.type === 'course') await courseService.delete(node.id);
      else if (node.type === 'subject') await subjectService.delete(node.id);
      setSelectedKey(null);
      localStorage.removeItem(STORAGE_KEY);
      await reloadParentOf(node.type, node.ctx);
      toast.success('O\'chirildi');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'O\'chirishda xatolik'));
    }
  };

  /* ───────── Tree ───────── */

  const matches = (n: TreeNode) => !filter.trim() || n.label.toLowerCase().includes(filter.trim().toLowerCase());

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const key = keyOf(node.type, node.id);
    const isOpen = expanded.has(key);
    const isSelected = selectedKey === key;
    const kids = children[key];
    const isLoading = loadingKeys.has(key);
    const c = fullCtx(node);

    return (
      <li key={key}>
        <div
          className={`group flex items-center gap-1 pr-1 rounded-lg text-sm cursor-pointer transition-colors ${isSelected ? 'bg-primary/15 text-primary font-medium' : 'text-foreground/80 hover:bg-accent hover:text-foreground'
            }`}
          style={{ paddingLeft: 4 }}
        >
          {hasChildren(node) ? (
            <button
              type="button"
              onClick={() => toggle(node)}
              className="w-5 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={isOpen ? 'Yopish' : 'Ochish'}
            >
              {isLoading ? '…' : isOpen ? '▾' : '▸'}
            </button>
          ) : (
            <span className="w-5" />
          )}
          <button
            type="button"
            onClick={() => {
              select(node);
              // children are needed for the right pane, but the tree is NOT expanded
              if (hasChildren(node) && !childrenRef.current[key]) load(node.type, node.id, node.ctx);
            }}
            className="flex-1 min-w-0 flex items-center gap-2 py-1.5 text-left"
            title={node.label}
          >
            <span className="text-sm">{ICONS[node.type]}</span>
            <span className="truncate">{node.label}</span>
          </button>
          <span className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            {node.type === 'subject' && (
              <Link
                href={`/admin/subjects/${node.id}`}
                className="px-1.5 py-0.5 text-[11px] rounded-md bg-background/60 text-muted-foreground hover:text-primary"
                title="Kurs qo'shish (fan sahifasida)"
              >
                + kurs
              </Link>
            )}
            {node.type === 'course' && (
              <button
                type="button"
                className="px-1.5 py-0.5 text-[11px] rounded-md bg-background/60 text-muted-foreground hover:text-primary"
                onClick={async () => {
                  await expand(node);
                  setModuleModal({ courseId: node.id, nextOrder: (childrenRef.current[key]?.length || 0) + 1 });
                }}
              >
                + modul
              </button>
            )}
            {node.type === 'module' && (
              <button
                type="button"
                className="px-1.5 py-0.5 text-[11px] rounded-md bg-background/60 text-muted-foreground hover:text-primary"
                onClick={async () => {
                  await expand(node);
                  setLessonModal({ moduleId: node.id, nextOrder: (childrenRef.current[key]?.length || 0) + 1 });
                }}
              >
                + dars
              </button>
            )}
            {node.type === 'lesson' && (
              <>
                <button
                  type="button"
                  className="px-1.5 py-0.5 text-[11px] rounded-md bg-background/60 text-muted-foreground hover:text-primary"
                  onClick={() => {
                    select(node);
                    setAction({ key, type: 'test', nonce: Date.now() });
                  }}
                >
                  + test
                </button>
                <button
                  type="button"
                  className="px-1.5 py-0.5 text-[11px] rounded-md bg-background/60 text-muted-foreground hover:text-primary"
                  onClick={() => {
                    select(node);
                    setAction({ key, type: 'video', nonce: Date.now() });
                  }}
                >
                  + manba
                </button>
              </>
            )}
          </span>
        </div>
        {isOpen && kids && (
          <ul className="ml-[18px] border-l border-border/70 pl-0">
            {kids.length === 0 && (
              <li className="text-xs text-muted-foreground py-1" style={{ paddingLeft: 28 }}>
                Bo'sh
              </li>
            )}
            {kids.filter(matches).map((k) => renderNode(k, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const roots = children[ROOT];

  /* ───────── Right pane ───────── */

  const renderPane = () => {
    if (!selected) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-24 gap-2">
          <div className="text-4xl">🌳</div>
          <p className="font-medium text-foreground">Chap tomondan element tanlang</p>
          <p className="text-sm max-w-sm">
            Fan, kurs, modul, dars yoki testni tanlang. Elementlar ustiga sichqoncha olib borilsa "+ modul", "+ dars",
            "+ test", "+ manba" tugmalari chiqadi.
          </p>
        </div>
      );
    }

    const c = fullCtx(selected);
    const key = keyOf(selected.type, selected.id);
    const kids = children[key] || [];

    const header = (
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-1">
        <Badge variant="outline">{TYPE_LABEL[selected.type]}</Badge>
        <PathCrumbs node={selected} nodes={nodes} onSelect={(n) => select(n)} />
      </div>
    );

    if (selected.type === 'test') {
      return (
        <div>
          {header}
          <TestEditor
            key={`${selected.id}-${paneVersion}`}
            testId={selected.id}
            embedded
            onBack={() => {
              const lessonNode = nodes[keyOf('lesson', c.lessonId!)];
              if (lessonNode) select(lessonNode);
            }}
            onChanged={() => reload('lesson', c.lessonId!, { subjectId: c.subjectId, courseId: c.courseId, moduleId: c.moduleId })}
          />
        </div>
      );
    }

    if (selected.type === 'lesson') {
      const lesson = selected.raw as Lesson | undefined;
      return (
        <div className="space-y-4">
          {header}
          <div className="flex gap-2">
            {lesson && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLessonModal({ moduleId: c.moduleId!, lesson, nextOrder: lesson.order_num })}
              >
                Dars sozlamalari
              </Button>
            )}
            <Button size="sm" variant="destructive" onClick={() => handleDelete(selected)}>
              Darsni o'chirish
            </Button>
          </div>
          <LessonEditor
            key={`${selected.id}-${paneVersion}`}
            subjectId={c.subjectId!}
            courseId={c.courseId!}
            moduleId={c.moduleId!}
            lessonId={selected.id}
            embedded
            initialAction={action && action.key === key ? { type: action.type, nonce: action.nonce } : null}
            onOpenTest={(testId) => {
              const existing = nodes[keyOf('test', testId)];
              const node: TreeNode =
                existing || { type: 'test', id: testId, label: 'Test', ctx: c };
              expand(selected);
              select(node);
            }}
            onChanged={() => reload('lesson', selected.id, selected.ctx)}
          />
        </div>
      );
    }

    if (selected.type === 'module') {
      const module = selected.raw as Module | undefined;
      return (
        <div className="space-y-4">
          {header}
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{selected.label}</h1>
              {module?.description && getMultilangValue(module.description) && (
                <p className="text-sm text-muted-foreground mt-1">{getMultilangValue(module.description)}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setLessonModal({ moduleId: selected.id, nextOrder: kids.length + 1 })}>
                + Dars qo'shish
              </Button>
              {module && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setModuleModal({ courseId: c.courseId!, module, nextOrder: module.order_num })}
                >
                  Tahrirlash
                </Button>
              )}
              <Button size="sm" variant="destructive" onClick={() => handleDelete(selected)}>
                O'chirish
              </Button>
            </div>
          </div>
          <ChildList
            title="Darslar"
            empty="Bu modulda darslar yo'q"
            items={kids}
            onEdit={(n) => setLessonModal({ moduleId: selected.id, lesson: n.raw, nextOrder: n.raw?.order_num || 1 })}
            onDelete={(n) => handleDelete(n)}
            onOpen={(n) => {
              expand(selected);
              select(n);
            }}
          />
        </div>
      );
    }

    if (selected.type === 'course') {
      const course = selected.raw as Course | undefined;
      return (
        <div className="space-y-4">
          {header}
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{selected.label}</h1>
              {course?.description && getMultilangValue(course.description) && (
                <p className="text-sm text-muted-foreground mt-1">{getMultilangValue(course.description)}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setModuleModal({ courseId: selected.id, nextOrder: kids.length + 1 })}>
                + Modul qo'shish
              </Button>
              <Link href={`/admin/subjects/${c.subjectId}/courses/${selected.id}`}>
                <Button size="sm" variant="outline">Kurs sahifasi</Button>
              </Link>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Narx, o'qituvchi, rasm va ruxsatlar kurs sahifasida tahrirlanadi.
          </p>
          <StatRow
            items={[
              { label: 'Modullar', value: kids.length },
              { label: 'Tartib', value: course?.order_num ?? '-' },
              { label: 'Holat', value: course?.is_active === false ? 'Nofaol' : 'Faol' },
              { label: 'Ommaviy', value: course?.is_public ? 'Ha' : 'Yo\'q' },
            ]}
          />
          <p className="text-sm text-muted-foreground">
            Modullarni chap tomondagi daraxtdan oching. Modulni tanlasangiz, uning darslari shu yerda chiqadi.
          </p>
        </div>
      );
    }

    // subject
    return (
      <div className="space-y-4">
        {header}
        <div className="flex flex-wrap justify-between items-start gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{selected.label}</h1>
          <Link href={`/admin/subjects/${selected.id}`}>
            <Button size="sm" variant="outline">Fan sahifasi (tahrirlash, kurs qo'shish)</Button>
          </Link>
        </div>
        <StatRow
          items={[
            { label: 'Kurslar', value: kids.length },
            { label: 'Tartib', value: (selected.raw as Subject | undefined)?.order_num ?? '-' },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          Kurslarni chap tomondagi daraxtdan oching. Kursni tanlasangiz, uning ma'lumotlari shu yerda chiqadi.
        </p>
      </div>
    );
  };

  return (
    <div className="flex gap-2 items-start">
      {/* Tree */}
      <aside
        id="content-tree-panel"
        style={{ width: treeCollapsed ? 0 : treeWidth }}
        className={`shrink-0 sticky top-24 max-h-[calc(100vh-8rem)] flex flex-col bg-card shadow-sm overflow-hidden transition-[width] duration-150 ${treeCollapsed ? 'border-0' : 'border rounded-2xl'
          }`}
      >
        <div className="p-3 border-b space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Kontent daraxti</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setExpanded(new Set());
                }}
              >
                Yig'ish
              </button>
              <button
                type="button"
                title="Panelni yopish"
                className="text-muted-foreground hover:text-foreground"
                onClick={toggleCollapsed}
              >
                «
              </button>
            </div>
          </div>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Ochiq elementlar ichidan qidirish..."
            className="w-full h-9 rounded-lg border border-input bg-background/60 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
          />
        </div>
        <div className="p-2 overflow-y-auto flex-1">
          {!roots ? (
            <p className="text-sm text-muted-foreground p-2">Yuklanmoqda...</p>
          ) : roots.length === 0 ? (
            <p className="text-sm text-muted-foreground p-2">Fanlar yo'q</p>
          ) : (
            <ul className="space-y-0.5">{roots.filter(matches).map((n) => renderNode(n, 0))}</ul>
          )}
        </div>
      </aside>

      {/* Resize handle / expand button */}
      {treeCollapsed ? (
        <button
          type="button"
          onClick={toggleCollapsed}
          title="Daraxtni ochish"
          className="sticky top-24 shrink-0 h-10 w-8 rounded-lg border bg-card text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
        >
          »
        </button>
      ) : (
        <div
          role="separator"
          aria-orientation="vertical"
          title="Kengligini o'zgartirish (ikki marta bosish: asl holat)"
          onMouseDown={(e) => {
            e.preventDefault();
            resizing.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          onDoubleClick={() => setTreeWidth(320)}
          className="shrink-0 -mx-2 w-4 cursor-col-resize group sticky top-24 h-[calc(100vh-8rem)] flex justify-center"
        >
          <div className="w-0.5 h-full rounded-full bg-transparent group-hover:bg-primary/60 transition-colors" />
        </div>
      )}

      {/* Pane */}
      <section className="flex-1 min-w-0">{renderPane()}</section>

      {moduleModal && (
        <ModuleFormModal
          isOpen
          onClose={() => setModuleModal(null)}
          courseId={moduleModal.courseId}
          module={moduleModal.module}
          nextOrder={moduleModal.nextOrder}
          onSaved={async () => {
            const courseNode = nodes[keyOf('course', moduleModal.courseId)];
            if (courseNode) {
              await reloadNode(courseNode);
              await expand(courseNode);
            }
            setPaneVersion((v) => v + 1);
          }}
        />
      )}

      {lessonModal && (
        <LessonFormModal
          isOpen
          onClose={() => setLessonModal(null)}
          moduleId={lessonModal.moduleId}
          lesson={lessonModal.lesson}
          nextOrder={lessonModal.nextOrder}
          onSaved={async (saved) => {
            const moduleNode = nodes[keyOf('module', lessonModal.moduleId)];
            if (moduleNode) {
              const list = await reloadNode(moduleNode);
              await expand(moduleNode);
              if (!lessonModal.lesson && saved?.id) {
                const created = list.find((l) => l.id === saved.id);
                if (created) select(created);
              } else if (lessonModal.lesson) {
                const updated = list.find((l) => l.id === lessonModal.lesson!.id);
                if (updated) select(updated);
              }
            }
            setPaneVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

/* ───────── helpers ───────── */

function PathCrumbs({
  node,
  nodes,
  onSelect,
}: {
  node: TreeNode;
  nodes: Record<string, TreeNode>;
  onSelect: (n: TreeNode) => void;
}) {
  const items = useMemo(() => {
    const list: TreeNode[] = [];
    const c = node.ctx;
    const push = (type: NodeType, id?: string) => {
      if (!id) return;
      const n = nodes[keyOf(type, id)];
      if (n) list.push(n);
    };
    push('subject', c.subjectId);
    push('course', c.courseId);
    push('module', c.moduleId);
    push('lesson', c.lessonId);
    return list;
  }, [node, nodes]);

  return (
    <>
      {items.map((n) => (
        <span key={keyOf(n.type, n.id)} className="flex items-center gap-2">
          <button type="button" className="hover:text-foreground hover:underline" onClick={() => onSelect(n)}>
            {n.label}
          </button>
          <span>›</span>
        </span>
      ))}
      <span className="text-foreground font-medium">{node.label}</span>
    </>
  );
}

function StatRow({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">{it.label}</p>
          <p className="text-lg font-semibold mt-0.5">{it.value}</p>
        </div>
      ))}
    </div>
  );
}

function ChildList({
  title,
  empty,
  items,
  onOpen,
  onEdit,
  onDelete,
}: {
  title: string;
  empty: string;
  items: TreeNode[];
  onOpen: (n: TreeNode) => void;
  onEdit?: (n: TreeNode) => void;
  onDelete?: (n: TreeNode) => void;
}) {
  const meta = (n: TreeNode): string[] => {
    const r = n.raw || {};
    if (n.type === 'lesson') return [r.type === 'test' ? 'Test' : 'Dars', r.duration ? `${r.duration} daqiqa` : '', r.is_public ? 'Ommaviy' : ''].filter(Boolean);
    return [];
  };

  return (
    <div>
      <div className="flex items-baseline gap-2 mb-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <span className="text-xs text-muted-foreground">{items.length === 0 ? empty : `${items.length} ta`}</span>
      </div>
      {items.length > 0 && (
        <div className="rounded-xl border bg-card divide-y">
          {items.map((n, idx) => (
            <div key={keyOf(n.type, n.id)} className="group flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors">
              <span className="w-6 text-xs text-muted-foreground text-center">{idx + 1}</span>
              <button type="button" onClick={() => onOpen(n)} className="flex-1 min-w-[160px] flex items-center gap-3 text-left">
                <span className="w-9 h-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">{ICONS[n.type]}</span>
                <span className="min-w-0">
                  <span className="block font-medium truncate group-hover:text-primary transition-colors">{n.label}</span>
                  <span className="flex flex-wrap gap-1.5 mt-0.5">
                    {meta(n).map((m) => (
                      <span key={m} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{m}</span>
                    ))}
                  </span>
                </span>
              </button>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="secondary" onClick={() => onOpen(n)}>Ochish</Button>
                {onEdit && <Button size="sm" variant="outline" onClick={() => onEdit(n)}>Tahrirlash</Button>}
                {onDelete && <Button size="sm" variant="destructive" onClick={() => onDelete(n)}>O'chirish</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
