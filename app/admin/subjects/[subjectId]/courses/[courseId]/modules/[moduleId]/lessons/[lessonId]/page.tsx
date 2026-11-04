'use client';

import { useParams } from 'next/navigation';
import { LessonEditor } from '@/components/content/LessonEditor';

export default function LessonDetailPage() {
  const params = useParams();
  const { subjectId, courseId, moduleId, lessonId } = params as Record<string, string>;
  return <LessonEditor subjectId={subjectId} courseId={courseId} moduleId={moduleId} lessonId={lessonId} />;
}
