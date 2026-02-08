import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { enrollmentsApi, authApi, activitiesApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  BookOpen, Trophy, Flame, Star, ArrowRight,
  PlayCircle, CheckCircle, GraduationCap, Zap
} from 'lucide-react';
import type { CourseWithProgress, UserPoints, Activity } from '@/types';

export default function MyCoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseWithProgress[]>([]);
  const [points, setPoints] = useState<UserPoints | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    const currentUser = authApi.getCurrentUser();
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      // Load enrolled courses from real API
      const enrollmentsResponse = await enrollmentsApi.getByUser();
      if (enrollmentsResponse.success && enrollmentsResponse.data) {
        // Transform enrollments to courses with progress
        const coursesWithProgress = enrollmentsResponse.data.map((e: any) => ({
          ...e.course,
          id: e.course?._id || e.course?.id || e.courseId,
          enrollment: e,
          progress: e.progress || 0,
          lessonCount: e.course?.lessonsCount || 0
        }));
        setCourses(coursesWithProgress);
      }

      // Load activities and points
      const activitiesResponse = await activitiesApi.getMyActivities();
      if (activitiesResponse.success && activitiesResponse.data) {
        setPoints(activitiesResponse.data.points);
        setActivities(activitiesResponse.data.activities);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getBadgeLevel = (points: number) => {
    if (points >= 1000) return { name: 'Expert', color: '#8b5cf6', icon: '🏆' };
    if (points >= 500) return { name: 'Advanced', color: '#3b82f6', icon: '📚' };
    if (points >= 100) return { name: 'Intermediate', color: '#22c55e', icon: '🌱' };
    return { name: 'Beginner', color: '#6b7280', icon: '🎯' };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const badgeLevel = points ? getBadgeLevel(points.totalPoints) : null;

  const currentUser = authApi.getCurrentUser();
  const isNewUser = currentUser?.createdAt
    ? (new Date().getTime() - new Date(currentUser.createdAt).getTime()) < 5 * 60 * 1000
    : false;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {isNewUser ? 'Welcome to LearnSphere, ' : 'Welcome back, '}
            {currentUser?.name?.split(' ')[0] || 'Learner'}!
          </h1>
          <p className="text-muted-foreground">Continue your learning journey</p>
        </div>

        {/* Stats Grid */}
        {points && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{points.totalPoints}</p>
                    <p className="text-sm text-muted-foreground">Total Points</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                    <Flame className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{points.streakDays}</p>
                    <p className="text-sm text-muted-foreground">Day Streak</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{points.coursesCompleted}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{points.quizzesPassed}</p>
                    <p className="text-sm text-muted-foreground">Quizzes Passed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content - My Courses */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">My Courses</h2>
              <Button variant="ghost" onClick={() => navigate('/courses')}>
                Browse more
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            {courses.length > 0 ? (
              <div className="space-y-4">
                {courses.map(course => {
                  const courseId = (course as any)._id || course.id;
                  const status = course.enrollment?.status;

                  // Status-based border colors
                  const borderColorClass =
                    status === 'completed' ? 'border-l-4 border-l-green-500' :
                      status === 'in_progress' ? 'border-l-4 border-l-blue-500' :
                        'border-l-4 border-l-gray-300';

                  return (
                    <Card
                      key={courseId}
                      className={`border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer ${borderColorClass}`}
                      onClick={() => navigate(`/learn/${courseId}`)}
                    >
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <div className="w-32 h-20 rounded-lg overflow-hidden flex-shrink-0">
                            <img
                              src={course.image || 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=300'}
                              alt={course.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-semibold text-foreground truncate">{course.title}</h3>
                                <p className="text-sm text-muted-foreground">{course.instructor?.name}</p>
                              </div>
                              <Badge className={`
                              ${course.enrollment?.status === 'completed' ? 'bg-green-100 text-green-700' : ''}
                              ${course.enrollment?.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : ''}
                              ${course.enrollment?.status === 'not_started' ? 'bg-muted text-foreground/80' : ''}
                            `}>
                                {course.enrollment?.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                                {course.enrollment?.status === 'in_progress' && <PlayCircle className="w-3 h-3 mr-1" />}
                                {course.enrollment?.status === 'not_started' && <BookOpen className="w-3 h-3 mr-1" />}
                                {course.enrollment?.status === 'completed' ? 'Completed' :
                                  course.enrollment?.status === 'in_progress' ? 'In Progress' : 'Not Started'}
                              </Badge>
                            </div>
                            <div className="mt-3">
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-muted-foreground">{course.progress}% complete</span>
                                <span className="text-muted-foreground">{course.lessonCount} lessons</span>
                              </div>
                              <Progress value={course.progress} className="h-2" />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="border-0 shadow-sm">
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">No courses yet</h3>
                  <p className="text-muted-foreground mb-4">Start your learning journey by enrolling in a course</p>
                  <Button
                    onClick={() => navigate('/courses')}
                    className="bg-primary hover:bg-primary/90"
                  >
                    Browse Courses
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Badge Level */}
            {badgeLevel && (
              <Card className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <h3 className="font-semibold text-foreground mb-4">Your Level</h3>
                  <div className="flex items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                      style={{ backgroundColor: `${badgeLevel.color}20` }}
                    >
                      {badgeLevel.icon}
                    </div>
                    <div>
                      <p className="text-lg font-semibold" style={{ color: badgeLevel.color }}>
                        {badgeLevel.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {points?.totalPoints} points earned
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Progress to next level</span>
                      <span className="text-foreground/80">
                        {points ? Math.min(100, Math.round((points.totalPoints % 500) / 5)) : 0}%
                      </span>
                    </div>
                    <Progress
                      value={points ? Math.min(100, Math.round((points.totalPoints % 500) / 5)) : 0}
                      className="h-2"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Activity */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-5">
                <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
                {activities.length > 0 ? (
                  <div className="space-y-3">
                    {activities.slice(0, 5).map(activity => (
                      <div key={activity.id} className="flex items-start gap-3">
                        <div className={`
                          w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                          ${activity.type === 'completion' ? 'bg-green-100 text-green-600' : ''}
                          ${activity.type === 'enrollment' ? 'bg-blue-100 text-blue-600' : ''}
                          ${activity.type === 'quiz' ? 'bg-purple-100 text-purple-600' : ''}
                        `}>
                          {activity.type === 'completion' && <CheckCircle className="w-4 h-4" />}
                          {activity.type === 'enrollment' && <BookOpen className="w-4 h-4" />}
                          {activity.type === 'quiz' && <Star className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{activity.title}</p>
                          <p className="text-sm text-muted-foreground truncate">{activity.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-5">
                <h3 className="font-semibold text-foreground mb-4">Quick Actions</h3>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate('/courses')}
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    Find New Courses
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate('/profile')}
                  >
                    <GraduationCap className="w-4 h-4 mr-2" />
                    View Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
