'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { ArrowRight, GraduationCap, Building2, School, Rocket, ShieldCheck, Zap } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function LandingPage() {
  const features = [
    {
      title: 'Smart Matching',
      description: 'Our AI-powered engine matches the right talent with the right opportunities.',
      icon: Zap,
    },
    {
      title: 'Real-time Analytics',
      description: 'Get deep insights into placement trends and recruitment metrics.',
      icon: Rocket,
    },
    {
      title: 'Verified Profiles',
      description: 'All users and organizations are verified for a secure experience.',
      icon: ShieldCheck,
    },
  ];

  const roles = [
    {
      title: 'For Students',
      description: 'Discover jobs, manage applications, and jumpstart your career with ease.',
      icon: GraduationCap,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      title: 'For Companies',
      description: 'Streamline your hiring process and find top-tier talent from top colleges.',
      icon: Building2,
      color: 'bg-indigo-100 text-indigo-600',
    },
    {
      title: 'For Colleges',
      description: 'Empower your students and manage campus drives more efficiently.',
      icon: School,
      color: 'bg-emerald-100 text-emerald-600',
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 transition-colors duration-300">
      {/* Navigation */}
      <nav className="border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="bg-indigo-600 p-1.5 rounded-lg">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">UPSCALE</span>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <Link href="#features" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Features</Link>
              <Link href="#roles" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Roles</Link>
              <div className="flex items-center space-x-4">
                <Link href="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-400 rounded-full blur-[128px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-400 rounded-full blur-[128px]" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge className="mb-6 py-1 px-4">Beta v1.0 is Live</Badge>
          <h1 className="text-5xl lg:text-7xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-8">
            The Future of <span className="text-indigo-600 dark:text-indigo-400">Recruitment</span> is Here.
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto mb-10 leading-relaxed">
            A premium placement platform connecting students, colleges, and companies for a seamless hiring experience.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link href="/register">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg rounded-xl">
                Get Started Now <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg rounded-xl">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-gray-50 dark:bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Powerful Features</h2>
            <p className="text-gray-600 dark:text-gray-400">Everything you need to manage placements in one place.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <Card key={i} className="border-none shadow-sm hover:shadow-md transition-shadow dark:bg-gray-900 dark:border-gray-800">
                <CardHeader>
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4">
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <CardTitle className="dark:text-white">{feature.title}</CardTitle>
                  <CardDescription className="text-base dark:text-gray-400">{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section id="roles" className="py-20 bg-white dark:bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Tailored Experiences</h2>
            <p className="text-gray-600 dark:text-gray-400">Choose the role that fits your journey.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {roles.map((role, i) => (
              <Card key={i} className="group hover:border-indigo-600 transition-all duration-300 dark:bg-gray-900 dark:border-gray-800">
                <CardHeader>
                  <div className={`mx-auto p-4 rounded-full w-fit mb-4 ${role.color}`}>
                    <role.icon className="w-8 h-8" />
                  </div>
                  <CardTitle className="text-xl dark:text-white">{role.title}</CardTitle>
                  <CardDescription className="text-base mt-2 leading-relaxed dark:text-gray-400">
                    {role.description}
                  </CardDescription>
                </CardHeader>
                <div className="px-6 pb-6 text-center">
                  <Link href="/register">
                    <Button variant="ghost" className="p-0 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold group-hover:translate-x-1 transition-transform">
                      Learn More <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <ShieldCheck className="w-6 h-6 text-indigo-600" />
              <span className="text-lg font-bold text-gray-900">UPSCALE</span>
            </div>
            <p className="text-gray-500 text-sm">© 2024 UPSCALE Recruitment Platform. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link href="#" className="text-gray-400 hover:text-indigo-600"><Zap className="w-5 h-5" /></Link>
              <Link href="#" className="text-gray-400 hover:text-indigo-600"><Rocket className="w-5 h-5" /></Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
