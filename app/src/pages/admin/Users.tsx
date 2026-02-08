import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi, authApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { RefreshCw, Shield, Trash2, UserCog, Users } from 'lucide-react';

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'learner' | 'guest';
  createdAt: string;
  courseCount?: number;
  enrollmentCount?: number;
}

interface InstructorSummary {
  _id: string;
  courseCount: number;
  uniqueStudents: number;
}

const ROLE_OPTIONS: AdminUser['role'][] = ['admin', 'instructor', 'learner', 'guest'];

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [instructors, setInstructors] = useState<InstructorSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminUser['role']>('all');
  const [isLoading, setIsLoading] = useState(true);
  const currentUser = authApi.getCurrentUser();
  const currentUserId = currentUser?._id || currentUser?.id;

  useEffect(() => {
    loadUsersData();
  }, []);

  const loadUsersData = async () => {
    const user = authApi.getCurrentUser();
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'admin') {
      toast.error('Only admins can access user management');
      navigate('/admin');
      return;
    }

    try {
      setIsLoading(true);
      const [usersResponse, instructorsResponse] = await Promise.all([
        adminApi.getUsers(),
        adminApi.getInstructors()
      ]);

      if (usersResponse.success && Array.isArray(usersResponse.data)) {
        setUsers(usersResponse.data);
      } else {
        setUsers([]);
      }

      if (instructorsResponse.success && Array.isArray(instructorsResponse.data)) {
        setInstructors(instructorsResponse.data);
      } else {
        setInstructors([]);
      }
    } catch (error) {
      console.error('Failed to load users data:', error);
      toast.error('Failed to load users data');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      if (!matchesRole) return false;

      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      return user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query);
    });
  }, [users, roleFilter, searchQuery]);

  const userCounts = useMemo(() => {
    return users.reduce((acc, user) => {
      acc.total += 1;
      if (user.role === 'admin') acc.admins += 1;
      if (user.role === 'instructor') acc.instructors += 1;
      if (user.role === 'learner') acc.learners += 1;
      return acc;
    }, { total: 0, admins: 0, instructors: 0, learners: 0 });
  }, [users]);

  const handleRoleUpdate = async (userId: string, role: AdminUser['role']) => {
    const result = await adminApi.updateUserRole(userId, role);
    if (result.success) {
      toast.success('User role updated');
      await loadUsersData();
    } else {
      toast.error(result.error || 'Failed to update user role');
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    const confirmed = window.confirm(`Delete user "${userName}"? This will remove related data.`);
    if (!confirmed) return;

    const result = await adminApi.deleteUser(userId);
    if (result.success) {
      toast.success('User deleted');
      await loadUsersData();
    } else {
      toast.error(result.error || 'Failed to delete user');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground">Manage all users, instructors and roles</p>
        </div>
        <Button variant="outline" onClick={loadUsersData}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-2xl font-bold">{userCounts.total}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Instructors</p>
            <p className="text-2xl font-bold">{userCounts.instructors}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Learners</p>
            <p className="text-2xl font-bold">{userCounts.learners}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Instructor Reach</p>
            <p className="text-2xl font-bold">
              {instructors.reduce((sum, instructor) => sum + (instructor.uniqueStudents || 0), 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <CardTitle className="text-lg">All Users</CardTitle>
          <div className="flex gap-3">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or email..."
              className="w-64"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | AdminUser['role'])}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">All Roles</option>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredUsers.length === 0 && (
            <p className="text-sm text-muted-foreground">No users found.</p>
          )}

          {filteredUsers.map((user) => {
            const userId = user._id;
            const isSelf = currentUserId === userId;

            return (
              <div key={userId} className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 rounded-lg border bg-card/50">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{user.name}</p>
                    <Badge variant="secondary" className="capitalize">{user.role}</Badge>
                    {user.role === 'admin' && <Shield className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <UserCog className="w-3.5 h-3.5" />
                      Courses: {user.courseCount || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      Enrollments: {user.enrollmentCount || 0}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleUpdate(userId, e.target.value as AdminUser['role'])}
                    disabled={isSelf}
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteUser(userId, user.name)}
                    disabled={isSelf}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
