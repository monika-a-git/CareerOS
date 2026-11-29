import React, { useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight, Compass, Map, Users, FlaskConical, Briefcase, BarChart3,
  Star, CheckCircle2, ChevronRight, Menu, X, Sparkles, GraduationCap,
  TrendingUp, Shield, Zap, Globe
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how-it-works" },
  { label: "For Students", href: "#students" },
  { label: "For Mentors", href: "#mentors" },
]

const FEATURES = [
  {
    icon: Compass,
    color: "bg-violet-100 text-violet-700",
    title: "Career Intelligence",
    description: "AI-powered career discovery that maps your skills, interests, and market demand to surface the best-fit career paths for you.",
  },
  {
    icon: Map,
    color: "bg-blue-100 text-blue-700",
    title: "AI Career Roadmap",
    description: "Personalized, week-by-week learning plans with curated resources, milestones, and adaptive adjustments based on your progress.",
  },
  {
    icon: Users,
    color: "bg-green-100 text-green-700",
    title: "MentorMatch",
    description: "Connect with industry professionals for 1:1 mentoring. Filter by role, company, domain, and availability.",
  },
  {
    icon: FlaskConical,
    color: "bg-amber-100 text-amber-700",
    title: "Career Proof Lab",
    description: "Build a portfolio of real projects, challenges, and certifications that prove your skills to employers.",
  },
  {
    icon: Briefcase,
    color: "bg-rose-100 text-rose-700",
    title: "Opportunity Hub",
    description: "Curated job, internship, and hackathon listings matched to your profile, skills, and career goals.",
  },
  {
    icon: BarChart3,
    color: "bg-cyan-100 text-cyan-700",
    title: "Career Progress Dashboard",
    description: "Visual analytics of your skill growth, learning streaks, mentor sessions, and career readiness score.",
  },
]

const STEPS = [
  {
    num: "01",
    title: "Build Your Profile",
    description: "Tell us about your academics, skills, interests, and career aspirations in a guided 5-step onboarding.",
  },
  {
    num: "02",
    title: "Discover Your Path",
    description: "Our AI analyzes market trends and your profile to surface the most aligned career trajectories.",
  },
  {
    num: "03",
    title: "Get Your Roadmap",
    description: "Receive a personalized week-by-week plan with resources, projects, and milestones tailored to your goals.",
  },
  {
    num: "04",
    title: "Prove Your Skills",
    description: "Complete projects, earn certifications, and build a proof-of-work portfolio employers trust.",
  },
]

const STUDENT_BENEFITS = [
  "AI-driven career path discovery",
  "Personalized learning roadmaps",
  "1:1 mentorship with industry leaders",
  "Real project portfolio builder",
  "Curated job & internship listings",
  "Skill gap analysis & tracking",
]

const MENTOR_BENEFITS = [
  "Reach motivated students",
  "Flexible session scheduling",
  "Free or paid mentoring options",
  "Manage availability easily",
  "Track your impact & sessions",
  "Build your mentor brand",
]

const TESTIMONIALS = [
  {
    name: "Priya Sharma",
    role: "CS Student → SWE Intern @ Google",
    avatar: "PS",
    content: "CareerOS helped me identify my strengths and get a clear roadmap to my dream internship. The mentor I matched with was incredibly helpful.",
    stars: 5,
  },
  {
    name: "Arjun Mehta",
    role: "Data Science → ML Engineer @ Flipkart",
    avatar: "AM",
    content: "The AI roadmap was spot-on. It knew exactly what I needed to learn and in what order. I landed my first ML role within 6 months.",
    stars: 5,
  },
  {
    name: "Sneha Reddy",
    role: "ECE Student → Product Manager @ Swiggy",
    avatar: "SR",
    content: "I was lost about my career direction. CareerOS's Career Intelligence feature opened my eyes to Product Management — the perfect fit for me.",
    stars: 5,
  },
]

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
        <nav className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Compass className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-navy-900 text-lg tracking-tight">CareerOS</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <a key={link.label} href={link.href}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/auth/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/auth/signup">Get started free</Link>
            </Button>
          </div>

          {/* Mobile menu */}
          <button className="md:hidden p-2" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background px-4 py-4 space-y-3 animate-fade-in">
            {NAV_LINKS.map((link) => (
              <a key={link.label} href={link.href} onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-medium text-muted-foreground hover:text-foreground py-1">
                {link.label}
              </a>
            ))}
            <div className="pt-2 flex flex-col gap-2">
              <Button variant="outline" asChild><Link to="/auth/login">Sign in</Link></Button>
              <Button asChild><Link to="/auth/signup">Get started free</Link></Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 md:px-6 pt-20 pb-16 md:pt-28 md:pb-24 text-center">
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
          <Badge variant="violet" className="gap-1.5 px-3 py-1 text-xs">
            <Sparkles className="w-3 h-3" />
            AI-Powered Career Development
          </Badge>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-navy-900 leading-[1.1] tracking-tight text-balance">
            Discover your path.{" "}
            <span className="text-primary">Develop your skills.</span>{" "}
            Prove your potential.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed text-balance">
            CareerOS is the intelligent career platform for students. Get personalized roadmaps, connect with mentors, build your portfolio, and land your dream role.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button size="xl" asChild className="shadow-lg shadow-primary/20">
              <Link to="/auth/signup">
                Start your career journey <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
            </Button>
            <Button size="xl" variant="outline" asChild>
              <Link to="/auth/signup?role=mentor">Join as a Mentor</Link>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Free for students · No credit card required</p>
        </div>

        {/* Product visual */}
        <div className="mt-16 relative max-w-5xl mx-auto">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background z-10 bottom-0 h-24 pointer-events-none" />
          <div className="rounded-2xl border border-border shadow-2xl shadow-navy-900/10 bg-card overflow-hidden">
            {/* Mock dashboard preview */}
            <div className="bg-navy-950 px-4 py-3 flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 mx-4 bg-navy-800 rounded px-3 py-1 text-xs text-navy-400 text-left">
                careeros.app/student
              </div>
            </div>
            <div className="grid grid-cols-12 min-h-[400px]">
              {/* Sidebar */}
              <div className="col-span-2 bg-navy-950 p-4 space-y-1 hidden md:block">
                {["Overview", "Career AI", "Roadmap", "Mentors", "Proof Lab", "Jobs"].map((item, i) => (
                  <div key={item} className={`text-xs px-2 py-1.5 rounded ${i === 0 ? "bg-primary/20 text-violet-300" : "text-navy-400"}`}>
                    {item}
                  </div>
                ))}
              </div>
              {/* Main content */}
              <div className="col-span-12 md:col-span-10 p-6 bg-[#faf9f7] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-navy-900">Good morning, Priya 👋</div>
                    <div className="text-xs text-muted-foreground">Your career readiness score is 72%</div>
                  </div>
                  <div className="text-xs bg-violet-100 text-violet-700 px-2 py-1 rounded-full font-medium">AI/ML Engineer Track</div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Skills Mastered", val: "14", color: "text-violet-600" },
                    { label: "Roadmap Progress", val: "68%", color: "text-blue-600" },
                    { label: "Mentor Sessions", val: "3", color: "text-green-600" },
                  ].map((s) => (
                    <div key={s.label} className="bg-white rounded-xl border border-border p-3">
                      <div className={`text-xl font-bold ${s.color}`}>{s.val}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-white rounded-xl border border-border p-4">
                  <div className="text-xs font-semibold text-navy-900 mb-3">This week's roadmap</div>
                  <div className="space-y-2">
                    {[
                      { task: "Complete NumPy fundamentals module", done: true },
                      { task: "Build a data cleaning pipeline project", done: true },
                      { task: "Review Pandas documentation (2h)", done: false },
                      { task: "Mentor session with Ravi Kapoor", done: false },
                    ].map((t) => (
                      <div key={t.task} className="flex items-center gap-2 text-xs">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${t.done ? "bg-green-100" : "bg-muted"}`}>
                          {t.done && <CheckCircle2 className="w-3 h-3 text-green-600" />}
                        </div>
                        <span className={t.done ? "text-muted-foreground line-through" : "text-navy-800"}>{t.task}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border bg-card py-12">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { val: "50K+", label: "Students" },
              { val: "2,000+", label: "Mentors" },
              { val: "150+", label: "Career Paths" },
              { val: "85%", label: "Placement Rate" },
            ].map((s) => (
              <div key={s.label}>
                <div className="text-3xl md:text-4xl font-display font-bold text-navy-900">{s.val}</div>
                <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="container mx-auto px-4 md:px-6 py-20 md:py-28">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <Badge variant="outline" className="mb-4">How it Works</Badge>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-navy-900 mb-4">
            From discovery to your dream role
          </h2>
          <p className="text-muted-foreground">A structured, AI-guided journey that takes you from confused to confident.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {STEPS.map((step, i) => (
            <div key={step.num} className="relative">
              {i < STEPS.length - 1 && (
                <div className="hidden lg:block absolute top-6 left-full w-full h-px bg-border -translate-x-6 z-0" />
              )}
              <div className="bg-card border border-border rounded-xl p-6 space-y-3 hover:shadow-md transition-shadow">
                <span className="text-3xl font-display font-bold text-primary/30">{step.num}</span>
                <h3 className="font-semibold text-navy-900">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-card border-y border-border py-20 md:py-28">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <Badge variant="outline" className="mb-4">Platform Features</Badge>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-navy-900 mb-4">
              Everything you need to build a great career
            </h2>
            <p className="text-muted-foreground">Six powerful modules working together to accelerate your career journey.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <Card key={f.title} className="hover:shadow-md transition-all hover:-translate-y-0.5 duration-200">
                  <CardContent className="p-6 space-y-4">
                    <div className={`w-10 h-10 rounded-lg ${f.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-navy-900 mb-1.5">{f.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Benefits - Students and Mentors */}
      <section className="container mx-auto px-4 md:px-6 py-20 md:py-28">
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Students */}
          <div id="students" className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl p-8 border border-violet-100">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center mb-5">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-2xl font-display font-bold text-navy-900 mb-2">For Students</h3>
            <p className="text-sm text-muted-foreground mb-6">Navigate your career journey with AI-guided clarity and structured support.</p>
            <ul className="space-y-3 mb-8">
              {STUDENT_BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-sm text-navy-800">
                  <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
            <Button asChild>
              <Link to="/auth/signup">Start for free <ChevronRight className="ml-1 w-4 h-4" /></Link>
            </Button>
          </div>

          {/* Mentors */}
          <div id="mentors" className="bg-gradient-to-br from-navy-50 to-blue-50 rounded-2xl p-8 border border-navy-100">
            <div className="w-10 h-10 rounded-lg bg-navy-900 flex items-center justify-center mb-5">
              <Users className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-2xl font-display font-bold text-navy-900 mb-2">For Mentors</h3>
            <p className="text-sm text-muted-foreground mb-6">Share your expertise, guide the next generation, and grow your influence.</p>
            <ul className="space-y-3 mb-8">
              {MENTOR_BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-sm text-navy-800">
                  <CheckCircle2 className="w-4 h-4 text-navy-700 flex-shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
            <Button variant="navy" asChild>
              <Link to="/auth/signup?role=mentor">Join as a Mentor <ChevronRight className="ml-1 w-4 h-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-card border-y border-border py-20">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-navy-900">Loved by students across India</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 space-y-4">
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">"{t.content}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold">
                      {t.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-navy-900">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.role}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 md:px-6 py-20 md:py-28 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-navy-900">
            Ready to own your career?
          </h2>
          <p className="text-muted-foreground">Join thousands of students who are navigating their career with clarity and confidence.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="xl" asChild className="shadow-lg shadow-primary/20">
              <Link to="/auth/signup">Get started free <ArrowRight className="ml-2 w-5 h-5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="container mx-auto px-4 md:px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                  <Compass className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-display font-bold text-navy-900">CareerOS</span>
              </Link>
              <p className="text-xs text-muted-foreground leading-relaxed">
                AI-powered career development for the next generation of professionals.
              </p>
            </div>
            {[
              { title: "Platform", links: ["Career Intelligence", "AI Roadmap", "MentorMatch", "Proof Lab", "Opportunities"] },
              { title: "Company", links: ["About", "Blog", "Careers", "Press"] },
              { title: "Legal", links: ["Privacy", "Terms", "Security", "Cookies"] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-semibold text-navy-900 mb-3">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}><a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">{l}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">© 2024 CareerOS. All rights reserved.</p>
            <div className="flex gap-4">
              {[Globe, Shield, Zap, TrendingUp].map((Icon, i) => (
                <Icon key={i} className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors cursor-pointer" />
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

