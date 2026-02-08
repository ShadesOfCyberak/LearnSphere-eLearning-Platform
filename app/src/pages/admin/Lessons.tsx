import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coursesApi, lessonsApi, quizzesApi, uploadsApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import {
  ArrowLeft, Plus, Edit2, Trash2, GripVertical, PlayCircle,
  FileText, Image, CheckCircle, Clock, Save
} from 'lucide-react';
import { toast } from 'sonner';
import type { Course, Lesson, LessonType } from '@/types';

export default function AdminLessons() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [lessonToDelete, setLessonToDelete] = useState<Lesson | null>(null);

  const [formData, setFormData] = useState<Partial<Lesson> & { quizId?: string }>({
    title: '',
    type: 'video',
    description: '',
    content: '',
    duration: 0,
    allowDownload: false,
    quizId: ''
  });
  const [courseQuizzes, setCourseQuizzes] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    const courseResponse = await coursesApi.getById(id!);
    if (courseResponse.success && courseResponse.data) {
      setCourse(courseResponse.data);
      const lessonsResponse = await lessonsApi.getByCourse(id!);
      if (lessonsResponse.success && lessonsResponse.data) {
        setLessons(lessonsResponse.data);
      }
      // Load quizzes for this course
      const quizzesResponse = await quizzesApi.getByCourse(id!);
      if (quizzesResponse.success && quizzesResponse.data) {
        setCourseQuizzes(quizzesResponse.data);
      }
    } else {
      toast.error('Course not found');
      navigate('/admin/courses');
    }
  };

  const handleSaveLesson = async () => {
    if (!formData.title?.trim()) {
      toast.error('Title is required');
      return;
    }

    let contentUrl = formData.content;

    // Handle file upload
    if (selectedFile) {
      setIsUploading(true);
      try {
        const type = formData.type === 'image' ? 'images' : 'documents';
        const uploadRes = await uploadsApi.uploadSingle(selectedFile, type);
        if (uploadRes.success && uploadRes.data) {
          contentUrl = uploadRes.data.url;
        } else {
          toast.error('File upload failed');
          setIsUploading(false);
          return;
        }
      } catch (error) {
        console.error('Upload error:', error);
        toast.error('File upload failed');
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    const data = {
      ...formData,
      content: contentUrl,
      courseId: id!
    };

    let result;
    if (editingLesson) {
      const lessonId = (editingLesson as any)._id || editingLesson.id;
      result = await lessonsApi.update(lessonId, data);
    } else {
      result = await lessonsApi.create(data);
    }

    if (result.success) {
      toast.success(editingLesson ? 'Lesson updated!' : 'Lesson created!');
      setLessonDialogOpen(false);
      setEditingLesson(null);
      setFormData({
        title: '',
        type: 'video',
        description: '',
        content: '',
        duration: 0,
        allowDownload: false,
        googleDriveUrl: ''
      });
      setSelectedFile(null);
      loadData();
    } else {
      toast.error(result.error || 'Failed to save lesson');
    }
  };

  const handleDelete = async () => {
    if (!lessonToDelete) return;

    const lessonId = (lessonToDelete as any)._id || lessonToDelete.id;
    const result = await lessonsApi.delete(lessonId);
    if (result.success) {
      toast.success('Lesson deleted');
      loadData();
    } else {
      toast.error(result.error || 'Failed to delete lesson');
    }
    setDeleteDialogOpen(false);
    setLessonToDelete(null);
  };

  const openEditDialog = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title,
      type: lesson.type,
      description: lesson.description,
      content: lesson.content,
      duration: lesson.duration,
      allowDownload: lesson.allowDownload,
      googleDriveUrl: lesson.googleDriveUrl || '',
      quizId: (lesson as any).quizId || ''
    });
    setSelectedFile(null);
    setLessonDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingLesson(null);
    setFormData({
      title: '',
      type: 'video',
      description: '',
      content: '',
      duration: 0,
      allowDownload: false,
      googleDriveUrl: '',
      quizId: ''
    });
    setSelectedFile(null);
    setLessonDialogOpen(true);
  };

  const getLessonIcon = (type: LessonType) => {
    switch (type) {
      case 'video': return <PlayCircle className="w-5 h-5" />;
      case 'document': return <FileText className="w-5 h-5" />;
      case 'image': return <Image className="w-5 h-5" />;
      case 'quiz': return <CheckCircle className="w-5 h-5" />;
      default: return <PlayCircle className="w-5 h-5" />;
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

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/admin/courses')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Course Content</h1>
            <p className="text-muted-foreground">{course.title}</p>
          </div>
        </div>
        <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" />
          Add Lesson
        </Button>
      </div>

      {/* Lessons List */}
      <div className="bg-card rounded-xl shadow-sm">
        {lessons.length > 0 ? (
          <div className="divide-y">
            {lessons.map((lesson, index) => {
              const lessonId = (lesson as any)._id || lesson.id;
              return (
                <div
                  key={lessonId}
                  className="flex items-center gap-4 p-4 hover:bg-muted/40 transition-colors"
                >
                  <div className="text-muted-foreground cursor-move">
                    <GripVertical className="w-5 h-5" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                    {index + 1}
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    {getLessonIcon(lesson.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground">{lesson.title}</h4>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <Badge variant="secondary" className="text-xs capitalize">
                        {lesson.type}
                      </Badge>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(lesson.duration)}
                      </span>
                      {lesson.allowDownload && (
                        <Badge variant="outline" className="text-xs">
                          Downloadable
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(lesson)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setLessonToDelete(lesson);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No lessons yet</h3>
            <p className="text-muted-foreground mb-4">Start building your course by adding lessons</p>
            <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Add First Lesson
            </Button>
          </div>
        )}
      </div>

      {/* Lesson Dialog */}
      <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingLesson ? 'Edit Lesson' : 'Add Lesson'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Lesson Type</Label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: 'video', label: 'Video', icon: PlayCircle },
                  { value: 'document', label: 'Doc', icon: FileText },
                  { value: 'image', label: 'Image', icon: Image },
                  { value: 'quiz', label: 'Quiz', icon: CheckCircle }
                ].map(type => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type.value as LessonType })}
                    className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-colors ${formData.type === type.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-border'
                      }`}
                  >
                    <type.icon className={`w-5 h-5 ${formData.type === type.value ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className={`text-xs ${formData.type === type.value ? 'text-primary' : 'text-muted-foreground'}`}>
                      {type.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-title">Lesson Title</Label>
              <Input
                id="lesson-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter lesson title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-description">Description</Label>
              <Textarea
                id="lesson-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this lesson"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-content">Content</Label>
              {formData.type === 'video' && (
                <div className="space-y-4">
                  <Input
                    id="lesson-content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Video URL (YouTube, Vimeo, etc.)"
                  />
                  <div className="pt-2">
                    <Label htmlFor="gdrive-url" className="text-xs text-muted-foreground mb-1 block">Or Google Drive Video URL</Label>
                    <Input
                      id="gdrive-url"
                      value={formData.googleDriveUrl || ''}
                      onChange={(e) => setFormData({ ...formData, googleDriveUrl: e.target.value })}
                      placeholder="https://drive.google.com/..."
                    />
                  </div>
                </div>
              )}
              {formData.type === 'document' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="doc-upload" className="text-xs text-muted-foreground mb-1 block">Upload Document (PDF, Word, Text)</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="doc-upload"
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setSelectedFile(file);
                        }}
                        className="cursor-pointer"
                      />
                      {formData.content && !selectedFile && (
                        <Badge variant="outline" className="shrink-0">
                          Current: {formData.content.split('/').pop()}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="doc-url" className="text-xs text-muted-foreground mb-1 block">Or Document URL</Label>
                    <Input
                      id="doc-url"
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      placeholder="https://example.com/document.pdf"
                      disabled={!!selectedFile}
                    />
                  </div>

                  <div>
                    <Label htmlFor="gdrive-doc-url" className="text-xs text-muted-foreground mb-1 block">Google Drive Document URL</Label>
                    <Input
                      id="gdrive-doc-url"
                      value={formData.googleDriveUrl || ''}
                      onChange={(e) => setFormData({ ...formData, googleDriveUrl: e.target.value })}
                      placeholder="https://drive.google.com/..."
                    />
                  </div>
                </div>
              )}
              {formData.type === 'image' && (
                <div className="space-y-2">
                  <Input
                    id="lesson-content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Image URL"
                    disabled={!!selectedFile}
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setSelectedFile(file);
                      }}
                    />
                  </div>
                </div>
              )}
              {formData.type === 'quiz' && (
                <div className="space-y-3">
                  {courseQuizzes.length > 0 ? (
                    <>
                      <Label>Select Quiz</Label>
                      <select
                        value={formData.quizId || ''}
                        onChange={(e) => setFormData({ ...formData, quizId: e.target.value })}
                        className="w-full p-2 border rounded-lg text-sm"
                      >
                        <option value="">Select a quiz...</option>
                        {courseQuizzes.map(q => (
                          <option key={q._id || q.id} value={q._id || q.id}>
                            {q.title} ({q.questions?.length || 0} questions)
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-muted-foreground">
                        Or <button type="button" onClick={() => navigate(`/admin/courses/${id}/quiz`)} className="text-primary underline">create a new quiz</button>
                      </p>
                    </>
                  ) : (
                    <div className="text-center py-4 bg-muted/40 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-2">No quizzes available for this course.</p>
                      <Button type="button" variant="outline" size="sm" onClick={() => navigate(`/admin/courses/${id}/quiz`)}>
                        Create Quiz First
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="allow-download"
                checked={formData.allowDownload}
                onCheckedChange={(checked) => setFormData({ ...formData, allowDownload: checked })}
              />
              <Label htmlFor="allow-download">Allow download</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLessonDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveLesson} className="bg-primary hover:bg-primary/90">
              <Save className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Save Lesson'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Lesson</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you sure you want to delete "{lessonToDelete?.title}"? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
