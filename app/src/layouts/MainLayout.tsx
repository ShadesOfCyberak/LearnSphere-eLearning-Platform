import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  User,
  Menu,
  X,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Search,
  Bell,
  Sparkles,
  Rocket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function MainLayout() {
  const { user, isAuthenticated, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/courses', label: 'Courses' },
    { to: '/my-courses', label: 'My Learning', protected: true },
    { to: '/profile', label: 'Profile', protected: true },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      <nav
        className={`fixed left-0 right-0 top-0 z-[60] transition-all duration-300 ${
          isScrolled ? 'glass-strong border-b border-border/70' : 'bg-transparent'
        }`}
      >
        <div className="page-container">
          <div className="flex h-20 items-center justify-between gap-3">
            <Link to="/" className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-foreground shadow-lg shadow-primary/25">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight">LearnSphere</span>
                <p className="-mt-0.5 hidden text-[11px] text-muted-foreground sm:block">Master skills faster</p>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1 rounded-full border border-border/70 bg-card/70 p-1 backdrop-blur-md">
              {navLinks.map((link) =>
                !link.protected || isAuthenticated ? (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                      isActive(link.to)
                        ? 'bg-gradient-to-r from-primary to-secondary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {link.label}
                  </Link>
                ) : null,
              )}
            </div>

            <div className="hidden md:flex flex-1 max-w-sm items-center">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search courses"
                  placeholder="Search 500+ courses..."
                  className="h-10 rounded-full border-border/75 bg-card/80 pl-9"
                />
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <ThemeToggle />
              <Button variant="ghost" size="icon" className="rounded-full border border-border/70 bg-card/70">
                <Bell className="h-4 w-4" />
              </Button>
              {isAuthenticated ? (
                <>
                  {hasRole(['admin', 'instructor']) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/admin')}
                      className="rounded-full"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-10 w-10 rounded-full border border-border/70 p-0 overflow-hidden">
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary to-secondary text-sm font-semibold text-primary-foreground">
                          {user?.name?.charAt(0).toUpperCase()}
                        </div>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60 glass-strong">
                      <div className="px-2 py-1.5">
                        <p className="text-sm font-semibold">{user?.name}</p>
                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/profile')}>
                        <User className="mr-2 h-4 w-4" />
                        Profile
                      </DropdownMenuItem>
                      {hasRole(['admin', 'instructor']) && (
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          Dashboard
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Log out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" className="rounded-full" onClick={() => navigate('/login')}>
                    Sign in
                  </Button>
                  <Button size="sm" className="rounded-full" onClick={() => navigate('/register')}>
                    Get started
                  </Button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-card/80"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div
          className={`md:hidden transition-all duration-300 overflow-hidden ${
            mobileMenuOpen ? 'max-h-[80vh] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="glass-strong border-t border-border/70">
            <div className="page-container py-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search courses..." className="pl-9" />
              </div>
              {navLinks.map(
                (link) =>
                  (!link.protected || isAuthenticated) && (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="block rounded-lg border border-border/70 bg-card/75 px-3 py-2 text-sm font-medium"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  ),
              )}
              {isAuthenticated ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => navigate('/profile')}>
                    <User className="h-4 w-4" />
                    Profile
                  </Button>
                  <Button variant="outline" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => navigate('/login')}>
                    Sign in
                  </Button>
                  <Button onClick={() => navigate('/register')}>Sign up</Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main id="main-content" className="pt-24">
        <Outlet />
      </main>

      <footer className="relative mt-16 overflow-hidden border-t border-border/60 bg-slate-950 text-slate-100">
        <div className="absolute inset-0 mesh-bg-subtle opacity-40" />
        <div className="relative page-container py-14">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-foreground">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="text-xl font-bold">LearnSphere</span>
              </div>
              <p className="text-sm text-slate-300">Build job-ready skills with expert-led learning and measurable outcomes.</p>
              <div className="mt-5 flex items-center gap-2 text-xs text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-secondary" />
                Trusted by 50,000+ learners worldwide
              </div>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-200">Courses</h4>
              <ul className="space-y-2 text-sm text-slate-300">
                <li><Link to="/courses" className="hover:text-white">Web Development</Link></li>
                <li><Link to="/courses" className="hover:text-white">Data Science</Link></li>
                <li><Link to="/courses" className="hover:text-white">Design & UX</Link></li>
                <li><Link to="/courses" className="hover:text-white">Business</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-200">Company</h4>
              <ul className="space-y-2 text-sm text-slate-300">
                <li><Link to="/" className="hover:text-white">About</Link></li>
                <li><Link to="/" className="hover:text-white">Careers</Link></li>
                <li><Link to="/" className="hover:text-white">Blog</Link></li>
                <li><Link to="/" className="hover:text-white">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-200">Get Started</h4>
              <p className="mb-4 text-sm text-slate-300">Start learning free. No credit card required.</p>
              <Button className="w-full rounded-full" onClick={() => navigate('/courses')}>
                <Rocket className="h-4 w-4" />
                Explore Courses
              </Button>
            </div>
          </div>
          <div className="mt-10 border-t border-slate-800 pt-6 text-sm text-slate-400 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 LearnSphere. All rights reserved.</p>
            <p>Terms · Privacy · Trust & Safety</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
