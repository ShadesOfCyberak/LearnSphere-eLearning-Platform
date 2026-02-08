import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi, authApi, coursesApi, enrollmentsApi, uploadsApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';
import {
  BookOpen, Users, Eye, Star, Plus, TrendingUp,
  BarChart3, ArrowRight, Clock
} from 'lucide-react';
import { toast } from 'sonner';
import type { InstructorStats, Course } from '@/types';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<InstructorStats | null>(null);
  const [recentCourses, setRecentCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const currentUser = authApi.getCurrentUser();
  const isAdminUser = currentUser?.role === 'admin';
  const isNewUser = currentUser?.createdAt
    ? (new Date().getTime() - new Date(currentUser.createdAt).getTime()) < 5 * 60 * 1000
    : false;

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);

    if (!currentUser) {
      navigate('/login');
      return;
    }

    const userId = currentUser._id || currentUser.id;
    if (!userId) {
      navigate('/login');
      return;
    }

    try {
      const courseResponse = isAdminUser
        ? await adminApi.getCourses()
        : await coursesApi.getMine();
      if (!courseResponse.success || !Array.isArray(courseResponse.data)) {
        throw new Error(courseResponse.error || 'Failed to load courses');
      }

      const courses = courseResponse.data as Course[];
      setRecentCourses(courses.slice(0, 5));

      const courseIds = courses
        .map((course) => (course as any)._id || course.id)
        .filter(Boolean);

      let totalStudents = 0;
      if (courseIds.length > 0) {
        const enrollmentsResponse = await enrollmentsApi.getByMultipleCourses(courseIds);
        if (enrollmentsResponse.success && Array.isArray(enrollmentsResponse.data)) {
          totalStudents = new Set(
            enrollmentsResponse.data.map((enrollment: any) => enrollment.userId).filter(Boolean)
          ).size;
        } else {
          totalStudents = courses.reduce((sum, course) => sum + ((course as any).enrollmentCount || 0), 0);
        }
      }

      const totalViews = courses.reduce((sum, course) => sum + (Number(course.views) || 0), 0);
      const ratingSummary = courses.reduce((acc, course) => {
        const totalReviews = Number((course as any).totalReviews) || 0;
        const averageRating = Number((course as any).averageRating) || 0;
        return {
          totalReviews: acc.totalReviews + totalReviews,
          weightedRating: acc.weightedRating + (averageRating * totalReviews)
        };
      }, { totalReviews: 0, weightedRating: 0 });

      const averageRating = ratingSummary.totalReviews > 0
        ? ratingSummary.weightedRating / ratingSummary.totalReviews
        : 0;

      const computedStats = {
        totalCourses: courses.length,
        totalStudents,
        totalViews,
        averageRating
      };

      if (isAdminUser) {
        const dashboardResponse = await adminApi.getDashboard();
        if (dashboardResponse.success && dashboardResponse.data) {
          setStats({
            totalCourses: dashboardResponse.data.totalCourses ?? computedStats.totalCourses,
            totalStudents: dashboardResponse.data.totalStudents ?? computedStats.totalStudents,
            totalViews: dashboardResponse.data.totalViews ?? computedStats.totalViews,
            averageRating: dashboardResponse.data.averageRating ?? computedStats.averageRating
          });
        } else {
          setStats(computedStats);
        }
      } else {
        setStats(computedStats);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
      setRecentCourses([]);
      setStats({
        totalCourses: 0,
        totalStudents: 0,
        totalViews: 0,
        averageRating: 0
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getCourseId = (course: Course) => (course as any)._id || course.id;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            {isNewUser ? 'Welcome to LearnSphere! ' : 'Welcome back! '}
            Here's what's happening with your {isAdminUser ? 'platform' : 'courses'}.
          </p>
        </div>
        <Button
          onClick={() => navigate('/admin/courses/new')}
          className="bg-primary hover:bg-primary/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Course
        </Button>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Courses</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalCourses}</p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Students</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalStudents}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Views</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalViews.toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Eye className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Avg Rating</p>
                  <p className="text-3xl font-bold text-foreground">{stats.averageRating.toFixed(1)}</p>
                </div>
                <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                  <Star className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Courses */}
        <div className="lg:col-span-2">
          <Card className="border-0 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Courses</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/courses')}>
                View all
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardHeader>
            <CardContent>
              {recentCourses.length > 0 ? (
                <div className="space-y-4">
                  {recentCourses.map(course => (
                    <div
                      key={getCourseId(course)}
                      className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 hover:bg-muted cursor-pointer transition-colors"
                      onClick={() => navigate(`/admin/courses/${getCourseId(course)}/edit`)}
                    >
                      <div className="w-16 h-12 rounded-lg overflow-hidden flex-shrink-0">
                        <img
                          src={course.image ? (course.image.startsWith('/uploads') ? uploadsApi.getFullUrl(course.image) : course.image) : 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=200'}
                          alt={course.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground truncate">{course.title}</h4>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {course.views}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {Math.floor(course.totalDuration / 60)}h
                          </span>
                        </div>
                      </div>
                      <Badge className={course.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-muted text-foreground/80'}>
                        {course.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-foreground/80 mx-auto mb-3" />
                  <p className="text-muted-foreground">No courses yet</p>
                  <Button
                    variant="outline"
                    className="mt-3"
                    onClick={() => navigate('/admin/courses/new')}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create your first course
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="space-y-6">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/admin/courses/new')}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Course
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/admin/courses')}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Manage Courses
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/admin/reporting')}
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                View Reports
              </Button>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-primary to-secondary text-white">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-card/20 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold">Pro Tip</p>
                  <p className="text-sm text-white/80">Grow your audience</p>
                </div>
              </div>
              <p className="text-sm text-white/90 mb-4">
                Courses with video content get 3x more engagement. Add videos to your lessons!
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/admin/courses')}
              >
                Update Courses
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
