'use client';

import { useParams } from 'next/navigation';
import { TestEditor } from '@/components/content/TestEditor';

export default function TestDetailPage() {
    const params = useParams();
    const { subjectId, courseId, moduleId, lessonId, testId } = params as Record<string, string>;
    const lessonPath = `/admin/subjects/${subjectId}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`;
    return <TestEditor testId={testId} lessonPath={lessonPath} />;
}
