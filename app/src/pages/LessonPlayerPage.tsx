import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { coursesApi, lessonsApi, enrollmentsApi, quizzesApi, authApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  PlayCircle, FileText, Image, CheckCircle, ChevronLeft, ChevronRight,
  Download, Check, ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';
import type { Course, Lesson, Enrollment } from '@/types';
import { uploadsApi } from '@/services/api';

export default function LessonPlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [courseQuizzes, setCourseQuizzes] = useState<any[]>([]);

  useEffect(() => {
    if (courseId) {
      loadCourseData();
    }
  }, [courseId]);

  useEffect(() => {
    const lessonId = searchParams.get('lesson');
    if (lessonId && lessons.length > 0) {
      const lesson = lessons.find(l => (l as any)._id === lessonId || l.id === lessonId);
      if (lesson) {
        setCurrentLesson(lesson);
      }
    } else if (lessons.length > 0 && !currentLesson) {
      setCurrentLesson(lessons[0]);
    }
  }, [lessons, searchParams]);

  const loadCourseData = async () => {
    if (!courseId) return;

    const courseResponse = await coursesApi.getById(courseId);
    if (courseResponse.success && courseResponse.data) {
      setCourse(courseResponse.data);

      const lessonsResponse = await lessonsApi.getByCourse(courseId);
      if (lessonsResponse.success && lessonsResponse.data) {
        setLessons(lessonsResponse.data);
      }

      // Load quizzes from real API
      const quizResponse = await quizzesApi.getByCourse(courseId);
      if (quizResponse.success && quizResponse.data) {
        setCourseQuizzes(quizResponse.data);
      }

      // Get enrollment

      let enrollmentData: Enrollment | null = null;
      const user = authApi.getCurrentUser();

      if (user) {
        const enrollmentsResponse = await enrollmentsApi.getByUser();
        if (enrollmentsResponse.success && enrollmentsResponse.data) {
          enrollmentData = enrollmentsResponse.data.find((e: any) => e.courseId === courseId);
        }
      }

      // Get completed lessons from localStorage (progress tracking)
      const progress = JSON.parse(localStorage.getItem('ls_progress') || '[]');
      const localCompletedIds = progress
        .filter((p: any) => (p.userId === user?.id || p.userId === user?._id) && p.courseId === courseId && p.completed)
        .map((p: any) => p.lessonId);

      const completed = new Set<string>(localCompletedIds);

      // Merge backend progress
      if (enrollmentData && enrollmentData.completedLessons) {
        enrollmentData.completedLessons.forEach((id: string) => completed.add(id));
      }

      setCompletedLessons(completed);

      // FORCE SYNC: If local storage has more items than backend, or just mismatch, sync the FULL list to backend
      if (user && enrollmentData && completed.size > (enrollmentData.completedLessons?.length || 0)) {
        console.log('Syncing local progress to backend...', Array.from(completed));
        try {
          // We can use the existing completion endpoint which accepts the full list
          // We pick the first lesson ID just to satisfy the API requirement, or just pass one
          const dummyLessonId = Array.from(completed)[0];
          if (dummyLessonId) {
            await enrollmentsApi.markLessonComplete(
              courseId,
              dummyLessonId,
              Array.from(completed)
            );
          }
        } catch (err) {
          console.error('Background sync failed:', err);
        }
      }
    }
  };

  const handleLessonClick = (lesson: Lesson) => {
    setCurrentLesson(lesson);
    setSearchParams({ lesson: (lesson as any)._id || lesson.id });
  };

  const handleMarkComplete = async () => {
    if (!currentLesson || !courseId) return;

    const user = authApi.getCurrentUser();
    if (!user) return;

    const lessonId = (currentLesson as any)._id || currentLesson.id;
    const userId = user._id || user.id;

    // Store progress in localStorage
    const progress = JSON.parse(localStorage.getItem('ls_progress') || '[]');
    const existingIndex = progress.findIndex((p: any) => p.lessonId === lessonId && p.userId === userId);

    if (existingIndex >= 0) {
      progress[existingIndex].completed = true;
    } else {
      progress.push({
        userId,
        lessonId,
        courseId,
        completed: true,
        completedAt: new Date().toISOString()
      });
    }
    localStorage.setItem('ls_progress', JSON.stringify(progress));

    // Derive correct list from localStorage to ensure we don't lose data if state is stale
    const localCompletedIds = progress
      .filter((p: any) => (p.userId === userId || p.userId === user._id) && p.courseId === courseId && p.completed)
      .map((p: any) => p.lessonId);

    // Merge with any known backend-only completions (quizzes) if available in current state
    const mergedCompletedIds = new Set([...localCompletedIds, ...Array.from(completedLessons)]);
    mergedCompletedIds.add(lessonId);

    // Update completed lessons set state
    setCompletedLessons(mergedCompletedIds);

    // Sync with backend to update enrollment progress
    try {
      const result = await enrollmentsApi.markLessonComplete(
        courseId,
        lessonId,
        Array.from(mergedCompletedIds)
      );
      if (result.success && result.data) {
        toast.success('Lesson completed!');
      } else {
        toast.success('Lesson completed!');
        console.warn('Failed to sync progress with server:', result.error);
      }
    } catch (error) {
      toast.success('Lesson completed!');
      console.error('Failed to sync progress:', error);
    }

    // Auto-advance to next lesson
    const currentIndex = lessons.findIndex(l => ((l as any)._id || l.id) === lessonId);
    if (currentIndex < lessons.length - 1) {
      setTimeout(() => {
        handleLessonClick(lessons[currentIndex + 1]);
      }, 1000);
    }
  };

  const handlePrevious = () => {
    const currentIndex = lessons.findIndex(l => l.id === currentLesson?.id);
    if (currentIndex > 0) {
      handleLessonClick(lessons[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    const currentIndex = lessons.findIndex(l => l.id === currentLesson?.id);
    if (currentIndex < lessons.length - 1) {
      handleLessonClick(lessons[currentIndex + 1]);
    }
  };

  const getLessonIcon = (type: string) => {
    switch (type) {
      case 'video': return <PlayCircle className="w-4 h-4" />;
      case 'document': return <FileText className="w-4 h-4" />;
      case 'image': return <Image className="w-4 h-4" />;
      case 'quiz': return <CheckCircle className="w-4 h-4" />;
      default: return <PlayCircle className="w-4 h-4" />;
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins > 0 ? `${mins}m` : ''}`;
    }
    return `${mins}m`;
  };

  if (!course || !currentLesson) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentLessonId = (currentLesson as any)._id || currentLesson.id;
  const currentIndex = lessons.findIndex(l => ((l as any)._id || l.id) === currentLessonId);
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === lessons.length - 1;
  const isCompleted = completedLessons.has(currentLessonId);

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <div
        className={`bg-card/80 border-r border-border transition-all duration-300 ${sidebarOpen ? 'w-80' : 'w-0 overflow-hidden'
          }`}
      >
        <div className="p-4 border-b border-border">
          <button
            onClick={() => navigate(`/courses/${courseId}`)}
            className="flex items-center gap-2 text-muted-foreground hover:text-white mb-3"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to course
          </button>
          <h2 className="font-semibold text-white truncate">{course.title}</h2>
          <div className="mt-2">
            <div className="flex items-center justify-between text-sm text-muted-foreground mb-1">
              <span>{Math.round((completedLessons.size / Math.max(lessons.length, 1)) * 100)}% complete</span>
              <span>{completedLessons.size}/{lessons.length} lessons</span>
            </div>
            <Progress value={Math.round((completedLessons.size / Math.max(lessons.length, 1)) * 100)} className="h-1.5" />
          </div>
        </div>

        <div className="overflow-y-auto h-[calc(100vh-140px)]">
          {lessons.map((lesson, index) => {
            const lessonId = (lesson as any)._id || lesson.id;
            const currentLessonId = (currentLesson as any)._id || currentLesson.id;
            const isActive = lessonId === currentLessonId;
            const isLessonCompleted = completedLessons.has(lessonId);

            return (
              <button
                key={lessonId}
                onClick={() => handleLessonClick(lesson)}
                className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${isActive
                  ? 'bg-primary/20 border-l-2 border-primary'
                  : 'hover:bg-muted/30 border-l-2 border-transparent'
                  }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${isLessonCompleted
                  ? 'bg-green-500 text-white'
                  : 'bg-muted/70 text-muted-foreground'
                  }`}>
                  {isLessonCompleted ? <Check className="w-3 h-3" /> : index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${isActive ? 'text-white' : 'text-foreground/80'}`}>
                    {lesson.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    {getLessonIcon(lesson.type)}
                    <span>{formatDuration(lesson.duration)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-card/80 border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-muted-foreground hover:text-white"
            >
              <ChevronLeft className={`w-5 h-5 transition-transform ${!sidebarOpen ? 'rotate-180' : ''}`} />
            </button>
            <h1 className="text-white font-medium truncate">{currentLesson.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button variant="ghost" size="sm" onClick={handlePrevious} className="text-muted-foreground">
                <ChevronLeft className="w-4 h-4" />
              </Button>
            )}
            <span className="text-sm text-muted-foreground">
              {currentIndex + 1} / {lessons.length}
            </span>
            {!isLast && (
              <Button variant="ghost" size="sm" onClick={handleNext} className="text-muted-foreground">
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Lesson Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-6">
            {/* Content based on lesson type */}
            {currentLesson.type === 'video' && (
              <>
                <div className="aspect-video bg-card/70 rounded-xl overflow-hidden mb-6 relative group">
                  {currentLesson.content && (
                    currentLesson.content.includes('youtube.com') ||
                      currentLesson.content.includes('youtu.be') ? (
                      <iframe
                        src={currentLesson.content.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                        title={currentLesson.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : currentLesson.content.includes('vimeo.com') ? (
                      <iframe
                        src={currentLesson.content.replace('vimeo.com/', 'player.vimeo.com/video/')}
                        title={currentLesson.title}
                        className="w-full h-full"
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={currentLesson.content}
                        controls
                        className="w-full h-full"
                        poster={course.image}
                      >
                        Your browser does not support the video tag.
                      </video>
                    )
                  )}
                  {!currentLesson.content && !currentLesson.googleDriveUrl && (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <PlayCircle className="w-16 h-16 text-primary mx-auto mb-4" />
                        <p className="text-muted-foreground">No video provided</p>
                      </div>
                    </div>
                  )}
                </div>

                {currentLesson.googleDriveUrl && (
                  <div className="mb-6 bg-card/70 p-4 rounded-lg flex items-center justify-between border border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                        <PlayCircle className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="text-white font-medium">Watch on Google Drive</h4>
                        <p className="text-sm text-muted-foreground">Alternative video source</p>
                      </div>
                    </div>
                    <a
                      href={currentLesson.googleDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-primary hover:text-white transition-colors"
                    >
                      Open <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </>
            )}

            {currentLesson.type === 'document' && (
              <div className="space-y-6">
                {/* File Viewer / Download */}
                {(currentLesson.content?.startsWith('http') || currentLesson.content?.startsWith('/uploads')) ? (
                  <div className="bg-card rounded-xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b flex items-center justify-between bg-muted/40">
                      <h3 className="font-semibold text-foreground/80 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Document Preview
                      </h3>
                      {currentLesson.allowDownload && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(uploadsApi.getFullUrl(currentLesson.content), '_blank')}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </Button>
                      )}
                    </div>

                    {currentLesson.content.endsWith('.pdf') ? (
                      <iframe
                        src={uploadsApi.getFullUrl(currentLesson.content)}
                        className="w-full h-[600px] border-0"
                        title="PDF Viewer"
                      />
                    ) : (
                      <div className="p-8 text-center">
                        <FileText className="w-16 h-16 text-foreground/80 mx-auto mb-4" />
                        <p className="text-muted-foreground mb-4">This document cannot be previewed directly.</p>
                        <Button onClick={() => window.open(uploadsApi.getFullUrl(currentLesson.content), '_blank')}>
                          Download to View
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  // Text Content Fallback
                  <div className="bg-card rounded-xl p-8 mb-6">
                    <div className="prose max-w-none">
                      <h2 className="text-2xl font-bold text-foreground mb-4">{currentLesson.title}</h2>
                      <div className="text-foreground/80 whitespace-pre-wrap">{currentLesson.content}</div>
                    </div>
                  </div>
                )}

                {/* Google Drive Link */}
                {currentLesson.googleDriveUrl && (
                  <div className="bg-card/80 p-4 rounded-xl border border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="text-white font-medium">Google Drive Document</h4>
                        <p className="text-sm text-muted-foreground">Access this document on Google Drive</p>
                      </div>
                    </div>
                    <a
                      href={currentLesson.googleDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-primary hover:text-white transition-colors"
                    >
                      Open <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {currentLesson.type === 'image' && (
              <div className="rounded-xl overflow-hidden mb-6">
                <img
                  src={currentLesson.content || 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800'}
                  alt={currentLesson.title}
                  className="w-full h-auto"
                />
              </div>
            )}

            {currentLesson.type === 'quiz' && (() => {
              // Find quiz linked to this lesson
              let linkedQuiz = null;

              // 1. Try finding by explicit quizId reference from lesson
              if ((currentLesson as any).quizId) {
                linkedQuiz = courseQuizzes.find(q => (q as any)._id === (currentLesson as any).quizId || q.id === (currentLesson as any).quizId);
              }

              // 2. Fallback: Try finding by lessonId match (backward compatibility)
              if (!linkedQuiz) {
                const lessonId = (currentLesson as any)._id || currentLesson.id;
                linkedQuiz = courseQuizzes.find(q => q.lessonId === lessonId);
              }

              // 3. Fallback: Use first quiz available for course
              if (!linkedQuiz && courseQuizzes.length > 0) {
                linkedQuiz = courseQuizzes[0];
              }

              return (
                <div className="bg-card rounded-xl p-8 mb-6 text-center">
                  <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-foreground mb-2">Quiz Time!</h2>
                  <p className="text-muted-foreground mb-6">Test your knowledge with this quiz</p>
                  {linkedQuiz ? (
                    <Button
                      onClick={() => navigate(`/quiz/${(linkedQuiz as any)._id || linkedQuiz.id}`)}
                      className="bg-primary hover:bg-primary/90"
                    >
                      Start Quiz
                    </Button>
                  ) : (
                    <p className="text-muted-foreground">Quiz not configured yet</p>
                  )}
                </div>
              );
            })()}

            {/* Lesson Info */}
            <div className="bg-card/80 rounded-xl p-6 border border-border">
              <h3 className="font-semibold text-white mb-2">About this lesson</h3>
              <p className="text-muted-foreground mb-4">{currentLesson.description}</p>

              {currentLesson.attachments.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-foreground/80 mb-2">Attachments</h4>
                  <div className="space-y-2">
                    {currentLesson.attachments.map(attachment => (
                      <a
                        key={attachment.id}
                        href={attachment.url}
                        className="flex items-center gap-2 text-primary hover:underline"
                      >
                        <Download className="w-4 h-4" />
                        {attachment.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-card/80 border-t border-border px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={isFirst}
              className="border-border text-foreground/80 hover:bg-muted/40"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            {!isCompleted && currentLesson.type !== 'quiz' && (
              <Button
                onClick={handleMarkComplete}
                className="bg-primary hover:bg-primary/90"
              >
                <Check className="w-4 h-4 mr-2" />
                Mark as Complete
              </Button>
            )}

            {isCompleted && (
              <Badge className="bg-green-500/20 text-green-400 border-0">
                <Check className="w-3 h-3 mr-1" />
                Completed
              </Badge>
            )}

            <Button
              variant="outline"
              onClick={handleNext}
              disabled={isLast}
              className="border-border text-foreground/80 hover:bg-muted/40"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </div >
  );
}
