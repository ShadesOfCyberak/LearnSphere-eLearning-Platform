import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle,
  CirclePlay,
  Clock3,
  Code2,
  Database,
  GraduationCap,
  Megaphone,
  Palette,
  Rocket,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';

function AnimatedCounter({ value, suffix }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        const duration = 1500;
        const start = performance.now();
        const step = (time: number) => {
          const progress = Math.min((time - start) / duration, 1);
          setCount(Math.floor(value * progress));
          if (progress < 1) requestAnimationFrame(step);
        };

        requestAnimationFrame(step);
        observer.disconnect();
      },
      { threshold: 0.4 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

export default function HomePage() {
  const navigate = useNavigate();

  const stats = [
    { value: 500, suffix: '+', label: 'Expert Courses', icon: BookOpen },
    { value: 50000, suffix: '+', label: 'Active Learners', icon: Users },
    { value: 98, suffix: '%', label: 'Success Rate', icon: Trophy },
    { value: 24, suffix: '/7', label: 'Live Support', icon: Sparkles },
  ];

  const categories = [
    { title: 'Web Dev', count: '150+ courses', icon: Code2, gradient: 'from-violet-500 to-blue-500' },
    { title: 'Data Science', count: '90+ courses', icon: Database, gradient: 'from-blue-500 to-cyan-400' },
    { title: 'Design', count: '110+ courses', icon: Palette, gradient: 'from-pink-500 to-orange-400' },
    { title: 'Business', count: '85+ courses', icon: Award, gradient: 'from-emerald-500 to-teal-400' },
    { title: 'Marketing', count: '70+ courses', icon: Megaphone, gradient: 'from-orange-500 to-red-400' },
    { title: 'Career Growth', count: '60+ courses', icon: GraduationCap, gradient: 'from-indigo-500 to-purple-500' },
  ];

  const testimonials = [
    {
      text: 'The quality feels premium. I landed a new role after finishing two tracks.',
      name: 'Alicia Gomez',
      role: 'Product Designer',
    },
    {
      text: 'The learning flow is smooth and motivating. Progress visibility is excellent.',
      name: 'Marcus Reed',
      role: 'Software Engineer',
    },
    {
      text: 'Our team upskilling completion rate jumped after switching to LearnSphere.',
      name: 'Nina Kapoor',
      role: 'Engineering Manager',
    },
  ];

  return (
    <div className="min-h-screen overflow-x-clip">
      <section className="relative isolate min-h-[100svh] overflow-hidden">
        <div className="absolute inset-0 mesh-bg" />
        <div className="particle-layer absolute inset-0" />
        <div className="hero-orb primary left-[-8%] top-10 h-60 w-60" />
        <div className="hero-orb secondary right-[-6%] top-24 h-72 w-72" />
        <div className="hero-orb accent bottom-8 left-[38%] h-56 w-56" />

        <div className="page-container relative py-28 lg:py-36">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div className="space-y-7">
              <Badge className="rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wide">
                <Sparkles className="h-3.5 w-3.5" />
                Join 50,000+ learners worldwide
              </Badge>

              <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">
                Transform Your Future with
                <span className="block gradient-text">World-Class Learning</span>
              </h1>

              <p className="max-w-xl text-lg text-muted-foreground md:text-xl">
                Master in-demand skills with expert-led courses designed for real-world outcomes. Learn at your own
                pace with structured, delightful experiences.
              </p>

              <div className="flex flex-wrap gap-3">
                <Button size="lg" className="rounded-full px-8" onClick={() => navigate('/register')}>
                  Start Learning Free
                  <Rocket className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full px-8 glass"
                  onClick={() => navigate('/courses')}
                >
                  <CirclePlay className="h-4 w-4" />
                  Watch Demo
                </Button>
              </div>

              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-accent" />
                No credit card required • 7-day free trial
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { title: '500+', subtitle: 'Courses' },
                  { title: '98%', subtitle: 'Completion' },
                  { title: '4.9/5', subtitle: 'Average rating' },
                ].map((item) => (
                  <div key={item.subtitle} className="glass rounded-xl px-4 py-3">
                    <p className="text-xl font-bold">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="glass-strong gradient-border rounded-3xl p-4 lg:p-6">
                <div className="overflow-hidden rounded-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1617042375876-a13e36732a04?w=1200"
                    alt="Learning platform interface preview"
                    className="aspect-[4/3] w-full object-cover"
                    loading="eager"
                  />
                </div>
              </div>

              <div className="floating absolute -left-10 top-8 hidden rounded-2xl glass p-4 lg:block">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <CheckCircle className="h-4 w-4 text-accent" />
                  Course Completed
                </div>
                <p className="mt-1 text-xs text-muted-foreground">React Fundamentals</p>
              </div>

              <div className="floating-delayed absolute -right-10 bottom-8 hidden rounded-2xl glass p-4 lg:block">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  New Badge Earned
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Consistency Champion</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell">
        <div className="page-container">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <h2 className="section-title">Trending Courses</h2>
              <p className="section-subtitle">Join thousands of students mastering high-impact skills.</p>
            </div>
            <Button variant="link" className="hidden md:flex" onClick={() => navigate('/courses')}>
              View all
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: 'Modern React from Zero to Production',
                category: 'Web Dev',
                duration: '12.5h',
                students: '12,430',
                rating: '4.9',
                image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=900',
                price: '$49.99',
              },
              {
                title: 'Design Systems for Scalable Teams',
                category: 'Design',
                duration: '8.2h',
                students: '8,210',
                rating: '4.8',
                image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=900',
                price: '$39.99',
              },
              {
                title: 'Data Analytics with Python',
                category: 'Data Science',
                duration: '14.0h',
                students: '10,090',
                rating: '4.9',
                image: 'https://images.unsplash.com/photo-1551281044-8b27d9f4f9a3?w=900',
                price: '$59.99',
              },
            ].map((course) => (
              <article key={course.title} className="premium-card gradient-border spotlight overflow-hidden">
                <div className="relative aspect-video overflow-hidden">
                  <img src={course.image} alt={course.title} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                  <Badge className="absolute left-3 top-3 bg-card/85 text-foreground">{course.category}</Badge>
                </div>
                <div className="space-y-4 p-5">
                  <h3 className="line-clamp-2 text-lg font-semibold">{course.title}</h3>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-4 w-4" />
                      {course.duration}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {course.students}
                    </span>
                    <span className="flex items-center gap-1 text-amber-500">
                      <Star className="h-4 w-4 fill-current" />
                      {course.rating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/70 pt-4">
                    <p className="text-2xl font-bold gradient-text">{course.price}</p>
                    <Button size="sm" className="rounded-full" onClick={() => navigate('/courses')}>
                      Enroll
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell">
        <div className="page-container">
          <div className="mb-10 text-center">
            <h2 className="section-title">Explore Top Categories</h2>
            <p className="section-subtitle">Find the perfect path for your next career milestone.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {categories.map((category) => (
              <button
                key={category.title}
                type="button"
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${category.gradient} p-5 text-left text-white shadow-lg transition hover:-translate-y-1`}
              >
                <div className="absolute inset-0 bg-black/10 opacity-0 transition group-hover:opacity-100" />
                <div className="relative">
                  <div className="mb-4 inline-flex rounded-xl bg-card/20 p-3 backdrop-blur-sm">
                    <category.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold">{category.title}</h3>
                  <p className="mt-1 text-xs text-white/90">{category.count}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-border/60 py-16">
        <div className="absolute inset-0 mesh-bg-subtle opacity-80" />
        <div className="page-container relative grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => (
            <article key={item.label} className="glass rounded-2xl p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                <item.icon className="h-5 w-5" />
              </div>
              <p className="text-4xl font-extrabold gradient-text">
                <AnimatedCounter value={item.value} suffix={item.suffix} />
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{item.label}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page-shell">
        <div className="page-container">
          <div className="mb-10 text-center">
            <h2 className="section-title">Loved by Learners Worldwide</h2>
            <p className="section-subtitle">See why students and teams choose LearnSphere.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.map((item) => (
              <article key={item.name} className="premium-card p-6">
                <div className="mb-4 flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={`${item.name}-${index}`} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mb-5 text-sm leading-relaxed text-muted-foreground">“{item.text}”</p>
                <div className="border-t border-border/70 pt-4">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.role}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell">
        <div className="page-container">
          <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-r from-primary to-secondary p-8 text-center text-primary-foreground shadow-2xl shadow-primary/30 md:p-12">
            <h2 className="text-3xl font-bold">Start Learning in 3 Simple Steps</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                ['1', 'Browse Courses'],
                ['2', 'Enroll & Learn'],
                ['3', 'Get Certified'],
              ].map(([step, title]) => (
                <div key={title} className="rounded-2xl bg-card/15 p-5 backdrop-blur-sm">
                  <p className="text-4xl font-extrabold">{step}</p>
                  <p className="mt-2 text-sm font-medium">{title}</p>
                </div>
              ))}
            </div>
            <Button size="lg" variant="outline" className="mt-8 rounded-full border-white/50 bg-card/15 text-white hover:bg-card/25" onClick={() => navigate('/register')}>
              Get Started Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
