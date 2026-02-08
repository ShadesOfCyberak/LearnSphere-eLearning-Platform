import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  BookOpen,
  LayoutDashboard,
  BarChart3,
  Users,
  LogOut,
  ChevronLeft,
  Plus,
  GraduationCap,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const isActive = (path: string) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/courses', icon: BookOpen, label: 'Courses' },
    { to: '/admin/reporting', icon: BarChart3, label: 'Reporting' },
    ...(user?.role === 'admin' ? [{ to: '/admin/users', icon: Users, label: 'Users' }] : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={`fixed inset-y-0 left-0 z-[60] w-72 transform border-r border-border/70 bg-card/70 backdrop-blur-xl transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-border/70 px-5">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold">LearnSphere</p>
              <p className="text-[11px] text-muted-foreground">Admin Studio</p>
            </div>
          </Link>
          <button
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-4">
          <Button className="w-full rounded-xl" onClick={() => navigate('/admin/courses/new')}>
            <Plus className="h-4 w-4" />
            Create Course
          </Button>
        </div>

        <nav className="space-y-1 px-3 py-2">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive(item.to)
                  ? 'bg-gradient-to-r from-primary to-secondary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
              }`}
              onClick={() => setMobileOpen(false)}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="absolute inset-x-0 bottom-0 border-t border-border/70 p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-sm font-semibold text-primary-foreground">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Exit
            </Button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-50 border-b border-border/70 glass">
          <div className="page-container flex h-16 items-center justify-between lg:px-6">
            <div className="flex items-center gap-3">
              <button
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/70 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <p className="text-sm font-semibold">{user?.role === 'admin' ? 'Admin Workspace' : 'Instructor Workspace'}</p>
                <p className="text-xs text-muted-foreground">Manage courses, content and performance</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-border/70 bg-card/80 px-3 py-1 text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-secondary" />
                Pro UI enabled
              </div>
            </div>
          </div>
        </header>

        <main className="page-container py-6 lg:px-6">
          <Outlet />
        </main>
      </div>

      {mobileOpen && (
        <button
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close overlay"
        />
      )}
    </div>
  );
}
