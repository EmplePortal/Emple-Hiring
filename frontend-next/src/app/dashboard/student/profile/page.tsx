'use client';

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/components/ui/Button';
import { 
  User as UserIcon, 
  Mail, 
  Phone, 
  GraduationCap, 
  FileText, 
  Briefcase, 
  Award, 
  Zap, 
  ChevronRight, 
  Plus, 
  CheckCircle,
  Building2,
  MapPin,
  Calendar,
  Upload,
  Trash2,
  Eye,
  Github,
  Linkedin,
  Globe,
  PlusCircle,
  BookOpen,
  Trophy,
  Users,
  ShieldCheck,
  FileCode,
  Link as LinkIcon,
  X,
  Save,
  Loader2,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  Info
} from 'lucide-react';

// --- Types ---

interface EducationEntry {
  id: string;
  type: '10th' | '12th' | 'UG' | 'PG';
  institution: string;
  board_university: string;
  year_of_passing: string;
  score: string;
  specialization: string;
}

interface InternshipEntry {
  id: string;
  company: string;
  role: string;
  duration: string;
  responsibilities: string;
  technologies: string;
  outcomes: string;
}

interface WorkExperienceEntry {
  id: string;
  company: string;
  role: string;
  duration: string;
  responsibilities: string;
  achievements: string;
}

interface ProjectEntry {
  id: string;
  title: string;
  description: string;
  technologies: string;
  github_link: string;
  demo_link: string;
  outcomes: string;
}

interface ResponsibilityEntry {
  id: string;
  role: string;
  organization: string;
  description: string;
}

interface DocumentEntry {
  id: string;
  title: string;
  url: string;
  type?: 'research_paper' | 'write_up' | 'certification' | 'portfolio' | 'other';
}

interface AccomplishmentEntry {
  id: string;
  title: string;
  issuer: string;
  date: string;
  expiry_date?: string;
  description: string;
  document_url: string;
  document_name: string;
  type: 'certificate' | 'award' | 'patent' | 'publication' | 'scholarship';
}

interface StudentProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  nationality: string;
  pan_card: string;
  aadhar_card: string;
  address: string;
  dob: string;
  gender: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  profile_photo: string;
  
  college_id: number;
  college_name: string;
  enrollment_number: string;
  current_year: string;
  degree: string;
  branch: string;
  cgpa: number;
  
  profile_data: {
    education?: EducationEntry[];
    internships?: InternshipEntry[];
    work_experience?: WorkExperienceEntry[];
    projects?: ProjectEntry[];
    positions_of_responsibility?: ResponsibilityEntry[];
    technical_skills?: {
      skills?: string[];
      languages?: string[];
      tools?: string[];
      subjects?: string[];
    };
    accomplishments?: {
      certificates?: AccomplishmentEntry[];
      awards?: AccomplishmentEntry[];
      patents?: AccomplishmentEntry[];
      publications?: AccomplishmentEntry[];
      scholarships?: AccomplishmentEntry[];
    };
    extra_curriculars?: string[];
    volunteer_work?: string[];
    documents?: DocumentEntry[];
  };
  
  guardian_name: string;
  guardian_phone: string;
  guardian_relation: string;
  
  skills: string;
  resume_url: string;
  is_verified_by_college: boolean;
  placement_status: string;
}

// --- Components ---

const SectionHeader = ({ icon: Icon, title, description, onAdd }: { icon: any, title: string, description?: string, onAdd?: () => void }) => (
  <div className="flex items-center justify-between mb-6">
    <div className="flex items-center space-x-4">
      <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-100 dark:border-indigo-800/50">
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <h3 className="text-xl font-black tracking-tight text-gray-900 dark:text-white">{title}</h3>
        {description && <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{description}</p>}
      </div>
    </div>
    {onAdd && (
      <Button 
        onClick={onAdd}
        variant="outline" 
        size="sm" 
        className="rounded-xl border-indigo-200 hover:border-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:hover:bg-indigo-900/30 transition-all font-bold text-indigo-600 dark:text-indigo-400"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add New
      </Button>
    )}
  </div>
);

const GlassCard = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={cn(
      "bg-white/70 dark:bg-gray-900/60 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-[2rem] shadow-premium overflow-hidden",
      className
    )}
  >
    {children}
  </motion.div>
);

const EntryCard = ({ children, onRemove, title, subtitle }: { children: React.ReactNode, onRemove?: () => void, title: string, subtitle?: string }) => (
  <div className="relative p-6 rounded-2xl bg-gray-50/50 dark:bg-gray-800/30 border border-gray-100 dark:border-gray-700/50 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-all group">
    <div className="flex justify-between items-start mb-4">
      <div>
        <h4 className="font-bold text-gray-900 dark:text-white">{title}</h4>
        {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
      </div>
      {onRemove && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onRemove}
          className="text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg h-8 w-8 p-0"
        >
          <X className="w-4 h-4" />
        </Button>
      )}
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {children}
    </div>
  </div>
);

// --- Main Page ---

export default function StudentProfilePage() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState<any>({
    phone: '',
    nationality: '',
    pan_card: '',
    aadhar_card: '',
    address: '',
    profile_data: {
      education: [],
      internships: [],
      work_experience: [],
      projects: [],
      positions_of_responsibility: [],
      technical_skills: { skills: [], languages: [], tools: [], subjects: [] },
      accomplishments: { 
        certificates: [], 
        awards: [], 
        patents: [], 
        publications: [], 
        scholarships: [] 
      },
      extra_curriculars: [],
      volunteer_work: [],
      documents: []
    }
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [resumes, setResumes] = useState<{ id: string; name: string; url: string; uploaded_at: string }[]>([]);
  const [showAccomplishmentModal, setShowAccomplishmentModal] = useState(false);
  const [modalType, setModalType] = useState<'certificates' | 'awards' | 'patents' | 'publications' | 'scholarships'>('certificates');
  const [modalData, setModalData] = useState<Partial<AccomplishmentEntry>>({});
  const [modalFile, setModalFile] = useState<File | null>(null);
  const [modalUploading, setModalUploading] = useState(false);
  
  // Skill Input States
  const [newSkillInputs, setNewSkillInputs] = useState({
    languages: '',
    tools: '',
    skills: '',
    subjects: ''
  });

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: UserIcon },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'projects', label: 'Projects', icon: FileCode },
    { id: 'skills', label: 'Skills', icon: Zap },
    { id: 'accomplishments', label: 'Awards', icon: Trophy },
    { id: 'documents', label: 'Documents', icon: FileText },
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  const calculateProfileStrength = () => {
    let score = 0;
    
    // Personal Info (25%)
    if (formData.phone) score += 3;
    if (formData.address) score += 3;
    if (formData.dob) score += 3;
    if (formData.gender) score += 3;
    if (formData.nationality) score += 3;
    if (formData.pan_card) score += 5;
    if (formData.aadhar_card) score += 5;
    
    // Socials (10%)
    if (formData.linkedin_url || formData.github_url || formData.portfolio_url) score += 10;
    
    // Education (15%)
    if (formData.profile_data?.education?.length > 0) score += 15;
    
    // Experience (15%)
    if ((formData.profile_data?.internships?.length > 0) || (formData.profile_data?.work_experience?.length > 0)) score += 15;
    
    // Projects (15%)
    if (formData.profile_data?.projects?.length > 0) score += 15;
    
    // Skills (5%)
    const skills = formData.profile_data?.technical_skills;
    if (skills?.languages?.length > 0 || skills?.tools?.length > 0) score += 5;
    
    // Resume (15%)
    if (formData.resume_url) score += 15;
    
    return Math.min(score, 100);
  };

  const profileStrength = calculateProfileStrength();

  const fetchProfile = async () => {
    try {
      const response = await api.get('/student/profile/');
      const data = response.data;
      
      // Define default structure for deep merging
      const defaultProfileData = {
        education: [],
        internships: [],
        work_experience: [],
        projects: [],
        positions_of_responsibility: [],
        technical_skills: { skills: [], languages: [], tools: [], subjects: [] },
        accomplishments: { certificates: [], awards: [], patents: [], publications: [], scholarships: [] },
        extra_curriculars: [],
        volunteer_work: [],
        documents: []
      };

      // Merge fetched data with default structure
      const mergedProfileData = {
        ...defaultProfileData,
        ...(data.profile_data || {}),
        technical_skills: {
          ...defaultProfileData.technical_skills,
          ...(data.profile_data?.technical_skills || {})
        },
        accomplishments: {
          ...defaultProfileData.accomplishments,
          ...(data.profile_data?.accomplishments || {})
        }
      };

      const finalData = {
        ...data,
        profile_data: mergedProfileData
      };

      setProfile(finalData);
      setFormData(finalData);

      // Fetch resumes separately
      try {
        const resumesRes = await api.get('/student/resumes/');
        setResumes(resumesRes.data || []);
      } catch { /* non-critical */ }
    } catch (err: any) {
      console.error('Failed to fetch student profile:', err);
      const msg = err.response?.data?.detail || err.message;
      if (msg === 'Network Error') {
        setError('Could not connect to the server. Please ensure the backend is running.');
      } else {
        setError(msg || 'An unexpected error occurred while loading your profile.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await api.put('/student/profile/', formData);
      setProfile(response.data);
      setIsEditing(false); // Switch back to view mode after saving
    } catch (err) {
      console.error('Failed to save profile:', err);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateProfileData = (section: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      profile_data: {
        ...prev.profile_data,
        [section]: value
      }
    }));
  };

  const addEntry = (section: string, template: any) => {
    const currentEntries = formData.profile_data[section] || [];
    updateProfileData(section, [...currentEntries, { ...template, id: Math.random().toString(36).substr(2, 9) }]);
  };

  const removeEntry = (section: string, id: string) => {
    const currentEntries = formData.profile_data[section] || [];
    updateProfileData(section, currentEntries.filter((e: any) => e.id !== id));
  };

  const updateEntryField = (section: string, id: string, field: string, value: any) => {
    const currentEntries = formData.profile_data[section] || [];
    updateProfileData(section, currentEntries.map((e: any) => e.id === id ? { ...e, [field]: value } : e));
  };

  const handleSaveAccomplishment = async () => {
    if (!modalData.title) {
      alert('Title is required');
      return;
    }

    setModalUploading(true);
    let documentUrl = modalData.document_url || '';
    let documentName = modalData.document_name || '';

    if (modalFile) {
      const form = new FormData();
      form.append('file', modalFile);
      try {
        const res = await api.post('/student/document/upload/', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        documentUrl = res.data.url;
        documentName = res.data.filename;
      } catch (err) {
        console.error('Failed to upload accomplishment document:', err);
        alert('Failed to upload document');
        setModalUploading(false);
        return;
      }
    }

    const newEntry: AccomplishmentEntry = {
      id: modalData.id || Math.random().toString(36).substr(2, 9),
      title: modalData.title || '',
      issuer: modalData.issuer || '',
      date: modalData.date || '',
      expiry_date: modalData.expiry_date || '',
      description: modalData.description || '',
      document_url: documentUrl,
      document_name: documentName,
      type: modalType.slice(0, -1) as any
    };

    const currentList = formData.profile_data.accomplishments[modalType] || [];
    let newList;
    if (modalData.id) {
      newList = currentList.map((item: any) => item.id === modalData.id ? newEntry : item);
    } else {
      newList = [...currentList, newEntry];
    }

    updateProfileData('accomplishments', {
      ...formData.profile_data.accomplishments,
      [modalType]: newList
    });

    setModalUploading(false);
    setShowAccomplishmentModal(false);
    setModalData({});
    setModalFile(null);
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { alert('Please upload a PDF file'); return; }
    if (resumes.length >= 3) { alert('Maximum 3 resumes allowed. Delete one first.'); return; }

    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    try {
      const response = await api.post('/student/resumes/upload/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumes(prev => [...prev, response.data]);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload resume');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteResume = async (resumeId: string) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await api.delete(`/student/resumes/${resumeId}/`);
      setResumes(prev => prev.filter(r => r.id !== resumeId));
    } catch {
      alert('Failed to delete resume');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    setPhotoUploading(true);
    const form = new FormData();
    form.append('file', file);

    try {
      const response = await api.post('/student/photo/upload/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFormData((prev: any) => ({ ...prev, profile_photo: response.data.url }));
      setProfile((prev: any) => ({ ...prev, profile_photo: response.data.url }));
    } catch (err) {
      console.error('Failed to upload profile photo:', err);
      alert('Failed to upload profile photo');
    } finally {
      setPhotoUploading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8 max-w-5xl mx-auto">
          <div className="h-64 bg-gray-200 dark:bg-gray-800 rounded-[2.5rem]" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl" />)}
          </div>
          <div className="h-[500px] bg-gray-200 dark:bg-gray-800 rounded-[2.5rem]" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8 pb-20">
        {error && (
          <div className="p-6 rounded-[2rem] bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800/50 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-red-500 shadow-xl">
              <Info className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Connection Issue</h3>
              <p className="text-sm text-gray-500 font-medium max-w-md">{error}</p>
            </div>
            <Button onClick={() => window.location.reload()} className="rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold px-8">
              Try Again
            </Button>
          </div>
        )}
        
        {/* Profile Hero Section */}
        <GlassCard className="relative p-0 border-none shadow-premium-lg">
          <div className="h-48 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
              <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-300 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
            </div>
            <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-black/20 to-transparent" />
          </div>
          
          <div className="px-8 pb-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between -mt-16 gap-6">
              <div className="flex flex-col md:flex-row md:items-end space-x-0 md:space-x-8">
                <div className="relative group">
                  <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                  <div className="w-40 h-40 rounded-[2.5rem] bg-white dark:bg-gray-900 p-2 shadow-2xl ring-8 ring-white/50 dark:ring-gray-900/50 overflow-hidden">
                    <div className="w-full h-full rounded-[2rem] bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-black text-6xl uppercase border border-indigo-100 dark:border-indigo-800/50">
                      {(profile?.profile_photo || formData?.profile_photo) ? (
                        <img 
                          src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}${profile?.profile_photo || formData?.profile_photo}`} 
                          alt="Profile" 
                          className="w-full h-full object-cover rounded-[2rem]"
                        />
                      ) : (
                        profile?.full_name?.charAt(0) || user?.full_name?.charAt(0) || '?'
                      )}
                      {photoUploading && (
                        <div className="absolute inset-0 bg-white/50 dark:bg-gray-900/50 flex items-center justify-center rounded-[2rem]">
                          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                        </div>
                      )}
                    </div>
                  </div>
                  <button 
                    onClick={() => photoInputRef.current?.click()}
                    disabled={photoUploading}
                    className="absolute bottom-2 right-2 p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 hover:scale-110 transition-all"
                  >
                    <Upload className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="pb-2 space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight">{profile?.full_name || user?.full_name}</h1>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-100 px-3 py-1 rounded-full font-bold">
                      <ShieldCheck className="w-4 h-4 mr-1.5" />
                      {profile?.is_verified_by_college ? 'Verified Student' : 'Student'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-gray-500 dark:text-gray-400 font-bold">
                    <span className="flex items-center"><GraduationCap className="w-5 h-5 mr-2 text-indigo-500" /> {profile?.college_name || 'Set your college'}</span>
                    <span className="flex items-center"><MapPin className="w-5 h-5 mr-2 text-indigo-500" /> {profile?.address || 'Location not set'}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 pb-2">
                {isEditing ? (
                  <>
                    <Button 
                      onClick={() => {
                        setFormData(profile); // Reset form data to last saved profile
                        setIsEditing(false);
                      }} 
                      variant="outline"
                      className="h-14 px-8 rounded-2xl border-gray-200 dark:border-gray-800 font-bold text-lg active:scale-95"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSave} 
                      loading={saving}
                      className="h-14 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-200 dark:shadow-none transition-all font-black text-lg tracking-tight active:scale-95 group"
                    >
                      <Save className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
                      Save Changes
                    </Button>
                  </>
                ) : (
                  <Button 
                    onClick={() => setIsEditing(true)} 
                    className="h-14 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-200 dark:shadow-none transition-all font-black text-lg tracking-tight active:scale-95 group"
                  >
                    <FileText className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar Tabs */}
          <div className="lg:col-span-3">
            <GlassCard className="p-4 sticky top-8">
              <nav className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "w-full flex items-center space-x-3 px-5 py-4 rounded-2xl font-bold transition-all text-sm group",
                        activeTab === tab.id 
                          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200 dark:shadow-none translate-x-1" 
                          : "text-gray-500 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-400"
                      )}
                    >
                      <Icon className={cn("w-5 h-5 transition-transform group-hover:scale-110", activeTab === tab.id ? "text-white" : "text-gray-400 group-hover:text-indigo-500")} />
                      <span>{tab.label}</span>
                      {activeTab === tab.id && <ChevronRight className="w-4 h-4 ml-auto" />}
                    </button>
                  );
                })}
              </nav>
              
              <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between mb-4 px-2">
                  <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Profile Strength</span>
                  <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">{profileStrength}%</span>
                </div>
                <div className="h-3 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${profileStrength}%` }}
                    className="h-full bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.5)]"
                  />
                </div>
                <p className="mt-4 text-[11px] text-gray-400 font-medium px-2 leading-relaxed">
                  {profileStrength < 100 ? (
                    <>Complete your <span className="text-indigo-500 font-bold">remaining sections</span> to reach 100% and get noticed.</>
                  ) : (
                    <>Your profile is <span className="text-emerald-500 font-bold">100% complete</span>. You are ready for opportunities!</>
                  )}
                </p>
              </div>
            </GlassCard>
          </div>

          {/* Tab Content */}
          <div className="lg:col-span-9">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <GlassCard className="p-10">
                  
                  {/* BASIC INFORMATION TAB */}
                  {activeTab === 'basic' && (
                    <div className="space-y-10">
                      <div>
                        <SectionHeader icon={UserIcon} title="Personal Details" description="Detailed information about yourself." />
                        {isEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input label="Full Name" value={formData.full_name || ''} onChange={e => setFormData({...formData, full_name: e.target.value})} placeholder="Your full name" />
                            <Input label="Email Address" value={formData.email || ''} disabled placeholder="email@example.com" />
                            <Input label="Nationality" value={formData.nationality || ''} onChange={e => setFormData({...formData, nationality: e.target.value})} placeholder="e.g. Indian" />
                            <Input label="PAN Card" value={formData.pan_card || ''} onChange={e => setFormData({...formData, pan_card: e.target.value})} placeholder="ABCDE1234F" />
                            <Input label="Aadhar Card" value={formData.aadhar_card || ''} onChange={e => setFormData({...formData, aadhar_card: e.target.value})} placeholder="XXXX XXXX XXXX" />
                            <Input label="Phone Number" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="+91 XXXXX XXXXX" />
                            <Input label="Date of Birth" type="date" value={formData.dob || ''} onChange={e => setFormData({...formData, dob: e.target.value})} />
                            <div className="space-y-1.5">
                              <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Gender</label>
                              <select 
                                className="w-full h-12 px-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                value={formData.gender || ''}
                                onChange={e => setFormData({...formData, gender: e.target.value})}
                              >
                                <option value="">Select Gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="prefer_not_to_say">Prefer not to say</option>
                              </select>
                            </div>
                            <Input label="Address" className="md:col-span-2" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Complete home address" />
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-gray-50/50 dark:bg-gray-800/30 p-8 rounded-3xl border border-gray-100 dark:border-gray-700/50">
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Full Name</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.full_name || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Email Address</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.email || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Nationality</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.nationality || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">PAN Card</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.pan_card || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Aadhar Card</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.aadhar_card || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Phone Number</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.phone || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Date of Birth</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.dob || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Gender</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white capitalize">{profile?.gender || 'Not set'}</p>
                            </div>
                            <div className="space-y-1 md:col-span-2">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Address</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.address || 'Not set'}</p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-6 border-t border-gray-100 dark:border-gray-800">
                        <SectionHeader icon={Globe} title="Social Profiles" description="Where can recruiters find your work?" />
                        {isEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5">
                              <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1 flex items-center"><Linkedin className="w-3 h-3 mr-1" /> LinkedIn</label>
                              <Input value={formData.linkedin_url || ''} onChange={e => setFormData({...formData, linkedin_url: e.target.value})} placeholder="linkedin.com/in/username" />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1 flex items-center"><Github className="w-3 h-3 mr-1" /> GitHub</label>
                              <Input value={formData.github_url || ''} onChange={e => setFormData({...formData, github_url: e.target.value})} placeholder="github.com/username" />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1 flex items-center"><Globe className="w-3 h-3 mr-1" /> Portfolio</label>
                              <Input value={formData.portfolio_url || ''} onChange={e => setFormData({...formData, portfolio_url: e.target.value})} placeholder="yourportfolio.com" />
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {profile?.linkedin_url && (
                              <a href={profile.linkedin_url.startsWith('http') ? profile.linkedin_url : `https://${profile.linkedin_url}`} target="_blank" rel="noopener noreferrer" className="flex items-center p-4 rounded-2xl bg-[#0077b5]/5 border border-[#0077b5]/20 text-[#0077b5] hover:bg-[#0077b5]/10 transition-all group">
                                <Linkedin className="w-6 h-6 mr-3" />
                                <div className="overflow-hidden">
                                  <p className="text-[10px] font-black uppercase tracking-widest opacity-60">LinkedIn</p>
                                  <p className="font-bold truncate">{profile.linkedin_url.replace('https://', '').replace('www.', '')}</p>
                                </div>
                                <ExternalLink className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                              </a>
                            )}
                            {profile?.github_url && (
                              <a href={profile.github_url.startsWith('http') ? profile.github_url : `https://${profile.github_url}`} target="_blank" rel="noopener noreferrer" className="flex items-center p-4 rounded-2xl bg-gray-900/5 dark:bg-white/5 border border-gray-900/20 dark:border-white/20 text-gray-900 dark:text-white hover:bg-gray-900/10 dark:hover:bg-white/10 transition-all group">
                                <Github className="w-6 h-6 mr-3" />
                                <div className="overflow-hidden">
                                  <p className="text-[10px] font-black uppercase tracking-widest opacity-60">GitHub</p>
                                  <p className="font-bold truncate">{profile.github_url.replace('https://', '').replace('www.', '')}</p>
                                </div>
                                <ExternalLink className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                              </a>
                            )}
                            {profile?.portfolio_url && (
                              <a href={profile.portfolio_url.startsWith('http') ? profile.portfolio_url : `https://${profile.portfolio_url}`} target="_blank" rel="noopener noreferrer" className="flex items-center p-4 rounded-2xl bg-indigo-600/5 border border-indigo-600/20 text-indigo-600 hover:bg-indigo-600/10 transition-all group">
                                <Globe className="w-6 h-6 mr-3" />
                                <div className="overflow-hidden">
                                  <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Portfolio</p>
                                  <p className="font-bold truncate">{profile.portfolio_url.replace('https://', '').replace('www.', '')}</p>
                                </div>
                                <ExternalLink className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                              </a>
                            )}
                            {!profile?.linkedin_url && !profile?.github_url && !profile?.portfolio_url && (
                              <p className="text-sm text-gray-400 font-medium col-span-3 py-4 text-center">No social profiles added yet.</p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-6 border-t border-gray-100 dark:border-gray-800">
                        <SectionHeader icon={ShieldCheck} title="Guardian Information" description="Emergency contact details." />
                        {isEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <Input label="Guardian Name" value={formData.guardian_name || ''} onChange={e => setFormData({...formData, guardian_name: e.target.value})} placeholder="Name" />
                            <Input label="Relationship" value={formData.guardian_relation || ''} onChange={e => setFormData({...formData, guardian_relation: e.target.value})} placeholder="e.g. Father, Mother" />
                            <Input label="Contact Number" value={formData.guardian_phone || ''} onChange={e => setFormData({...formData, guardian_phone: e.target.value})} placeholder="+91 XXXXX XXXXX" />
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 bg-gray-50/50 dark:bg-gray-800/30 p-8 rounded-3xl border border-gray-100 dark:border-gray-700/50">
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Guardian Name</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.guardian_name || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Relationship</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.guardian_relation || 'Not set'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Contact Number</p>
                              <p className="text-lg font-bold text-gray-900 dark:text-white">{profile?.guardian_phone || 'Not set'}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* EDUCATION TAB */}
                  {activeTab === 'education' && (
                    <div className="space-y-8">
                      <SectionHeader 
                        icon={GraduationCap} 
                        title="Education History" 
                        description="Your complete academic journey." 
                        onAdd={isEditing ? () => addEntry('education', { type: 'UG', institution: '', board_university: '', year_of_passing: '', score: '', specialization: '' }) : undefined}
                      />
                      
                      <div className="space-y-6">
                        {(isEditing ? formData.profile_data?.education : profile?.profile_data?.education)?.map((edu: EducationEntry) => (
                          <EntryCard 
                            key={edu.id} 
                            title={edu.type || 'New Entry'} 
                            subtitle={edu.institution || 'Institution Name'} 
                            onRemove={isEditing ? () => removeEntry('education', edu.id) : undefined}
                          >
                            {isEditing ? (
                              <>
                                <div className="space-y-1.5">
                                  <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Class / Level</label>
                                  <select 
                                    className="w-full h-12 px-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-bold text-sm"
                                    value={edu.type}
                                    onChange={e => updateEntryField('education', edu.id, 'type', e.target.value)}
                                  >
                                    <option value="10th">Class 10th</option>
                                    <option value="12th">Class 12th</option>
                                    <option value="UG">Undergraduate</option>
                                    <option value="PG">Postgraduate</option>
                                  </select>
                                </div>
                                <Input label="Institution Name" value={edu.institution} onChange={e => updateEntryField('education', edu.id, 'institution', e.target.value)} />
                                <Input label="Board / University" value={edu.board_university} onChange={e => updateEntryField('education', edu.id, 'board_university', e.target.value)} />
                                <Input label="Specialization" value={edu.specialization} onChange={e => updateEntryField('education', edu.id, 'specialization', e.target.value)} />
                                <Input label="Year of Passing" value={edu.year_of_passing} onChange={e => updateEntryField('education', edu.id, 'year_of_passing', e.target.value)} />
                                <Input label="Percentage / CGPA" value={edu.score} onChange={e => updateEntryField('education', edu.id, 'score', e.target.value)} />
                              </>
                            ) : (
                              <>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Board / University</p>
                                  <p className="font-bold text-gray-900 dark:text-white">{edu.board_university || 'Not set'}</p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Specialization</p>
                                  <p className="font-bold text-gray-900 dark:text-white">{edu.specialization || 'Not set'}</p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Year of Passing</p>
                                  <p className="font-bold text-gray-900 dark:text-white">{edu.year_of_passing || 'Not set'}</p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Score</p>
                                  <p className="font-bold text-gray-900 dark:text-white">{edu.score || 'Not set'}</p>
                                </div>
                              </>
                            )}
                          </EntryCard>
                        ))}
                        {!(isEditing ? formData.profile_data?.education : profile?.profile_data?.education)?.length && (
                          <p className="text-center py-10 text-gray-400 font-medium bg-gray-50/50 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">No education history added yet.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* EXPERIENCE TAB */}
                  {activeTab === 'experience' && (
                    <div className="space-y-12">
                      {/* Internships Section */}
                      <div>
                        <SectionHeader 
                          icon={Briefcase} 
                          title="Internships" 
                          description="Your practical industry exposure." 
                          onAdd={isEditing ? () => addEntry('internships', { company: '', role: '', duration: '', responsibilities: '', technologies: '', outcomes: '' }) : undefined}
                        />
                        <div className="space-y-6">
                          {(isEditing ? formData.profile_data?.internships : profile?.profile_data?.internships)?.map((exp: InternshipEntry) => (
                            <EntryCard 
                              key={exp.id} 
                              title={exp.role || 'Role'} 
                              subtitle={exp.company || 'Company'} 
                              onRemove={isEditing ? () => removeEntry('internships', exp.id) : undefined}
                            >
                              {isEditing ? (
                                <>
                                  <Input label="Company" value={exp.company} onChange={e => updateEntryField('internships', exp.id, 'company', e.target.value)} />
                                  <Input label="Role" value={exp.role} onChange={e => updateEntryField('internships', exp.id, 'role', e.target.value)} />
                                  <Input label="Duration" value={exp.duration} onChange={e => updateEntryField('internships', exp.id, 'duration', e.target.value)} />
                                  <Input label="Technologies Used" value={exp.technologies} onChange={e => updateEntryField('internships', exp.id, 'technologies', e.target.value)} />
                                  <div className="md:col-span-2 space-y-4">
                                    <div className="space-y-1.5">
                                      <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Responsibilities</label>
                                      <textarea 
                                        className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-medium text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px]"
                                        value={exp.responsibilities}
                                        onChange={e => updateEntryField('internships', exp.id, 'responsibilities', e.target.value)}
                                      />
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Duration</p>
                                    <p className="font-bold text-gray-900 dark:text-white">{exp.duration || 'Not set'}</p>
                                  </div>
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Technologies</p>
                                    <p className="font-bold text-gray-900 dark:text-white">{exp.technologies || 'Not set'}</p>
                                  </div>
                                  <div className="md:col-span-2 space-y-1">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Responsibilities</p>
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{exp.responsibilities || 'Not set'}</p>
                                  </div>
                                </>
                              )}
                            </EntryCard>
                          ))}
                          {!(isEditing ? formData.profile_data?.internships : profile?.profile_data?.internships)?.length && (
                            <p className="text-center py-10 text-gray-400 font-medium bg-gray-50/50 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">No internship experience added yet.</p>
                          )}
                        </div>
                      </div>

                      {/* Work Experience Section */}
                      <div className="pt-10 border-t border-gray-100 dark:border-gray-800">
                        <SectionHeader 
                          icon={Briefcase} 
                          title="Work Experience" 
                          description="Full-time or part-time employment history." 
                          onAdd={isEditing ? () => addEntry('work_experience', { company: '', role: '', duration: '', responsibilities: '', achievements: '' }) : undefined}
                        />
                        <div className="space-y-6">
                          {(isEditing ? formData.profile_data?.work_experience : profile?.profile_data?.work_experience)?.map((exp: WorkExperienceEntry) => (
                            <EntryCard 
                              key={exp.id} 
                              title={exp.role || 'Role'} 
                              subtitle={exp.company || 'Company'} 
                              onRemove={isEditing ? () => removeEntry('work_experience', exp.id) : undefined}
                            >
                              {isEditing ? (
                                <>
                                  <Input label="Company" value={exp.company} onChange={e => updateEntryField('work_experience', exp.id, 'company', e.target.value)} />
                                  <Input label="Role" value={exp.role} onChange={e => updateEntryField('work_experience', exp.id, 'role', e.target.value)} />
                                  <Input label="Duration" value={exp.duration} onChange={e => updateEntryField('work_experience', exp.id, 'duration', e.target.value)} />
                                  <div className="md:col-span-2 space-y-4">
                                    <div className="space-y-1.5">
                                      <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Responsibilities & Achievements</label>
                                      <textarea 
                                        className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-medium text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px]"
                                        value={exp.responsibilities}
                                        onChange={e => updateEntryField('work_experience', exp.id, 'responsibilities', e.target.value)}
                                      />
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Duration</p>
                                    <p className="font-bold text-gray-900 dark:text-white">{exp.duration || 'Not set'}</p>
                                  </div>
                                  <div className="md:col-span-2 space-y-1">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Responsibilities & Achievements</p>
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{exp.responsibilities || 'Not set'}</p>
                                  </div>
                                </>
                              )}
                            </EntryCard>
                          ))}
                          {!(isEditing ? formData.profile_data?.work_experience : profile?.profile_data?.work_experience)?.length && (
                            <p className="text-center py-10 text-gray-400 font-medium bg-gray-50/50 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">No work experience added yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PROJECTS TAB */}
                  {activeTab === 'projects' && (
                    <div className="space-y-8">
                      <SectionHeader 
                        icon={FileCode} 
                        title="Projects" 
                        description="Showcase your best technical works." 
                        onAdd={isEditing ? () => addEntry('projects', { title: '', description: '', technologies: '', github_link: '', demo_link: '', outcomes: '' }) : undefined}
                      />
                      <div className="space-y-6">
                        {(isEditing ? formData.profile_data?.projects : profile?.profile_data?.projects)?.map((proj: ProjectEntry) => (
                          <EntryCard 
                            key={proj.id} 
                            title={proj.title || 'New Project'} 
                            onRemove={isEditing ? () => removeEntry('projects', proj.id) : undefined}
                          >
                            {isEditing ? (
                              <>
                                <Input label="Project Title" value={proj.title} onChange={e => updateEntryField('projects', proj.id, 'title', e.target.value)} />
                                <Input label="Technologies" value={proj.technologies} onChange={e => updateEntryField('projects', proj.id, 'technologies', e.target.value)} />
                                <Input label="GitHub Link" value={proj.github_link} onChange={e => updateEntryField('projects', proj.id, 'github_link', e.target.value)} />
                                <div className="md:col-span-2 space-y-1.5">
                                  <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Description</label>
                                  <textarea 
                                    className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-medium text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[120px]"
                                    value={proj.description}
                                    onChange={e => updateEntryField('projects', proj.id, 'description', e.target.value)}
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Technologies</p>
                                  <p className="font-bold text-gray-900 dark:text-white">{proj.technologies || 'Not set'}</p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">GitHub Link</p>
                                  {proj.github_link ? (
                                    <a href={proj.github_link.startsWith('http') ? proj.github_link : `https://${proj.github_link}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center">
                                      {proj.github_link.replace('https://github.com/', '')} <ExternalLink className="w-3 h-3 ml-1" />
                                    </a>
                                  ) : <p className="font-bold text-gray-400">Not set</p>}
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Description</p>
                                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{proj.description || 'Not set'}</p>
                                </div>
                              </>
                            )}
                          </EntryCard>
                        ))}
                        {!(isEditing ? formData.profile_data?.projects : profile?.profile_data?.projects)?.length && (
                          <p className="text-center py-10 text-gray-400 font-medium bg-gray-50/50 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">No projects added yet.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SKILLS TAB */}
                  {activeTab === 'skills' && (
                    <div className="space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* LANGUAGES */}
                        <div className="space-y-6">
                          <SectionHeader icon={Zap} title="Programming Languages" description="Languages you can code in." />
                          <div className="bg-gray-50/50 dark:bg-gray-800/30 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700/50">
                            <div className="flex flex-wrap gap-2.5 mb-6">
                              {(isEditing ? formData.profile_data?.technical_skills?.languages : profile?.profile_data?.technical_skills?.languages)?.map((skill: string, i: number) => (
                                <Badge key={i} className="bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50 px-4 py-2 rounded-xl font-bold flex items-center group shadow-sm">
                                  {skill}
                                  {isEditing && (
                                    <button 
                                      onClick={() => {
                                        const newLangs = formData.profile_data.technical_skills.languages.filter((_: any, idx: number) => idx !== i);
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, languages: newLangs });
                                      }}
                                      className="ml-2 hover:text-red-500 transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </Badge>
                              ))}
                              {!(isEditing ? formData.profile_data?.technical_skills?.languages : profile?.profile_data?.technical_skills?.languages)?.length && (
                                <p className="text-sm text-gray-400 font-medium italic py-2">No languages added yet.</p>
                              )}
                            </div>
                            
                            {isEditing && (
                              <div className="relative group/skill">
                                <Input 
                                  placeholder="Type language and press Enter..." 
                                  value={newSkillInputs.languages}
                                  onChange={e => setNewSkillInputs({...newSkillInputs, languages: e.target.value})}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter' && newSkillInputs.languages.trim()) {
                                      e.preventDefault();
                                      const current = formData.profile_data.technical_skills?.languages || [];
                                      if (!current.includes(newSkillInputs.languages.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, languages: [...current, newSkillInputs.languages.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, languages: ''});
                                    }
                                  }}
                                  className="h-12 bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-2xl pr-12 font-bold"
                                />
                                <Button 
                                  size="sm"
                                  variant="ghost"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                  onClick={() => {
                                    if (newSkillInputs.languages.trim()) {
                                      const current = formData.profile_data.technical_skills?.languages || [];
                                      if (!current.includes(newSkillInputs.languages.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, languages: [...current, newSkillInputs.languages.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, languages: ''});
                                    }
                                  }}
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* TOOLS & TECH */}
                        <div className="space-y-6">
                          <SectionHeader icon={Zap} title="Tools & Technologies" description="Software, frameworks, and platforms." />
                          <div className="bg-gray-50/50 dark:bg-gray-800/30 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700/50">
                            <div className="flex flex-wrap gap-2.5 mb-6">
                              {(isEditing ? formData.profile_data?.technical_skills?.tools : profile?.profile_data?.technical_skills?.tools)?.map((skill: string, i: number) => (
                                <Badge key={i} className="bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50 px-4 py-2 rounded-xl font-bold flex items-center group shadow-sm">
                                  {skill}
                                  {isEditing && (
                                    <button 
                                      onClick={() => {
                                        const newTools = formData.profile_data.technical_skills.tools.filter((_: any, idx: number) => idx !== i);
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, tools: newTools });
                                      }}
                                      className="ml-2 hover:text-red-500 transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </Badge>
                              ))}
                              {!(isEditing ? formData.profile_data?.technical_skills?.tools : profile?.profile_data?.technical_skills?.tools)?.length && (
                                <p className="text-sm text-gray-400 font-medium italic py-2">No tools added yet.</p>
                              )}
                            </div>
                            
                            {isEditing && (
                              <div className="relative group/skill">
                                <Input 
                                  placeholder="e.g. VS Code, React, Docker..." 
                                  value={newSkillInputs.tools}
                                  onChange={e => setNewSkillInputs({...newSkillInputs, tools: e.target.value})}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter' && newSkillInputs.tools.trim()) {
                                      e.preventDefault();
                                      const current = formData.profile_data.technical_skills?.tools || [];
                                      if (!current.includes(newSkillInputs.tools.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, tools: [...current, newSkillInputs.tools.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, tools: ''});
                                    }
                                  }}
                                  className="h-12 bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-2xl pr-12 font-bold"
                                />
                                <Button 
                                  size="sm"
                                  variant="ghost"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                  onClick={() => {
                                    if (newSkillInputs.tools.trim()) {
                                      const current = formData.profile_data.technical_skills?.tools || [];
                                      if (!current.includes(newSkillInputs.tools.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, tools: [...current, newSkillInputs.tools.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, tools: ''});
                                    }
                                  }}
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* CORE SUBJECTS */}
                        <div className="space-y-6">
                          <SectionHeader icon={BookOpen} title="Core Subjects" description="Academic areas of expertise." />
                          <div className="bg-gray-50/50 dark:bg-gray-800/30 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700/50">
                            <div className="flex flex-wrap gap-2.5 mb-6">
                              {(isEditing ? formData.profile_data?.technical_skills?.subjects : profile?.profile_data?.technical_skills?.subjects)?.map((skill: string, i: number) => (
                                <Badge key={i} className="bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50 px-4 py-2 rounded-xl font-bold flex items-center group shadow-sm">
                                  {skill}
                                  {isEditing && (
                                    <button 
                                      onClick={() => {
                                        const newSubs = formData.profile_data.technical_skills.subjects.filter((_: any, idx: number) => idx !== i);
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, subjects: newSubs });
                                      }}
                                      className="ml-2 hover:text-red-500 transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </Badge>
                              ))}
                              {!(isEditing ? formData.profile_data?.technical_skills?.subjects : profile?.profile_data?.technical_skills?.subjects)?.length && (
                                <p className="text-sm text-gray-400 font-medium italic py-2">No subjects added yet.</p>
                              )}
                            </div>
                            
                            {isEditing && (
                              <div className="relative group/skill">
                                <Input 
                                  placeholder="e.g. DBMS, OS, Data Structures..." 
                                  value={newSkillInputs.subjects}
                                  onChange={e => setNewSkillInputs({...newSkillInputs, subjects: e.target.value})}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter' && newSkillInputs.subjects.trim()) {
                                      e.preventDefault();
                                      const current = formData.profile_data.technical_skills?.subjects || [];
                                      if (!current.includes(newSkillInputs.subjects.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, subjects: [...current, newSkillInputs.subjects.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, subjects: ''});
                                    }
                                  }}
                                  className="h-12 bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-2xl pr-12 font-bold"
                                />
                                <Button 
                                  size="sm"
                                  variant="ghost"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                  onClick={() => {
                                    if (newSkillInputs.subjects.trim()) {
                                      const current = formData.profile_data.technical_skills?.subjects || [];
                                      if (!current.includes(newSkillInputs.subjects.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, subjects: [...current, newSkillInputs.subjects.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, subjects: ''});
                                    }
                                  }}
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* SOFT SKILLS */}
                        <div className="space-y-6">
                          <SectionHeader icon={Users} title="Soft Skills" description="Personal attributes and communication." />
                          <div className="bg-gray-50/50 dark:bg-gray-800/30 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700/50">
                            <div className="flex flex-wrap gap-2.5 mb-6">
                              {(isEditing ? formData.profile_data?.technical_skills?.skills : profile?.profile_data?.technical_skills?.skills)?.map((skill: string, i: number) => (
                                <Badge key={i} className="bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50 px-4 py-2 rounded-xl font-bold flex items-center group shadow-sm">
                                  {skill}
                                  {isEditing && (
                                    <button 
                                      onClick={() => {
                                        const newSkills = formData.profile_data.technical_skills.skills.filter((_: any, idx: number) => idx !== i);
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, skills: newSkills });
                                      }}
                                      className="ml-2 hover:text-red-500 transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </Badge>
                              ))}
                              {!(isEditing ? formData.profile_data?.technical_skills?.skills : profile?.profile_data?.technical_skills?.skills)?.length && (
                                <p className="text-sm text-gray-400 font-medium italic py-2">No skills added yet.</p>
                              )}
                            </div>
                            
                            {isEditing && (
                              <div className="relative group/skill">
                                <Input 
                                  placeholder="e.g. Teamwork, Leadership..." 
                                  value={newSkillInputs.skills}
                                  onChange={e => setNewSkillInputs({...newSkillInputs, skills: e.target.value})}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter' && newSkillInputs.skills.trim()) {
                                      e.preventDefault();
                                      const current = formData.profile_data.technical_skills?.skills || [];
                                      if (!current.includes(newSkillInputs.skills.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, skills: [...current, newSkillInputs.skills.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, skills: ''});
                                    }
                                  }}
                                  className="h-12 bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-2xl pr-12 font-bold"
                                />
                                <Button 
                                  size="sm"
                                  variant="ghost"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                  onClick={() => {
                                    if (newSkillInputs.skills.trim()) {
                                      const current = formData.profile_data.technical_skills?.skills || [];
                                      if (!current.includes(newSkillInputs.skills.trim())) {
                                        updateProfileData('technical_skills', { ...formData.profile_data.technical_skills, skills: [...current, newSkillInputs.skills.trim()] });
                                      }
                                      setNewSkillInputs({...newSkillInputs, skills: ''});
                                    }
                                  }}
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ACCOMPLISHMENTS TAB */}
                  {activeTab === 'accomplishments' && (
                    <div className="space-y-10">
                      <div>
                        <SectionHeader 
                          icon={Trophy} 
                          title="Certifications" 
                          description="Professional certifications and courses." 
                          onAdd={isEditing ? () => { setModalType('certificates'); setModalData({}); setShowAccomplishmentModal(true); } : undefined}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(isEditing ? formData.profile_data?.accomplishments?.certificates : profile?.profile_data?.accomplishments?.certificates)?.map((cert: AccomplishmentEntry) => (
                            <div key={cert.id} className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 hover:border-indigo-200 transition-all group flex items-start space-x-4">
                              <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-indigo-500 shadow-sm">
                                <Award className="w-6 h-6" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-black text-gray-900 dark:text-white leading-tight">{cert.title}</h4>
                                <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-widest">
                                  {cert.issuer} • {cert.date}
                                  {cert.expiry_date && <span className="text-amber-600 dark:text-amber-400"> (Expires: {cert.expiry_date})</span>}
                                </p>
                                {cert.document_url && (
                                  <a 
                                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}${cert.document_url}`} 
                                    target="_blank" 
                                    className="inline-flex items-center mt-3 text-xs font-black text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    <FileText className="w-3.5 h-3.5 mr-1" /> View Certificate
                                  </a>
                                )}
                              </div>
                              {isEditing && (
                                <div className="flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="sm" onClick={() => { setModalType('certificates'); setModalData(cert); setShowAccomplishmentModal(true); }} className="h-8 w-8 p-0 text-gray-400 hover:text-indigo-600"><Plus className="w-4 h-4" /></Button>
                                  <Button variant="ghost" size="sm" onClick={() => {
                                    const newList = formData.profile_data.accomplishments.certificates.filter((i: any) => i.id !== cert.id);
                                    updateProfileData('accomplishments', { ...formData.profile_data.accomplishments, certificates: newList });
                                  }} className="h-8 w-8 p-0 text-gray-400 hover:text-red-600"><X className="w-4 h-4" /></Button>
                                </div>
                              )}
                            </div>
                          ))}
                          {!(isEditing ? formData.profile_data?.accomplishments?.certificates : profile?.profile_data?.accomplishments?.certificates)?.length && (
                            <p className="text-sm text-gray-400 font-medium italic col-span-2 text-center py-4">No certifications added yet.</p>
                          )}
                        </div>
                      </div>

                      <div className="pt-10 border-t border-gray-100 dark:border-gray-800">
                        <SectionHeader 
                          icon={Trophy} 
                          title="Awards & Recognitions" 
                          description="Scholarships, awards, and honors." 
                          onAdd={isEditing ? () => { setModalType('awards'); setModalData({}); setShowAccomplishmentModal(true); } : undefined}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(isEditing ? formData.profile_data?.accomplishments?.awards : profile?.profile_data?.accomplishments?.awards)?.map((award: AccomplishmentEntry) => (
                            <div key={award.id} className="p-5 rounded-2xl bg-indigo-50/30 dark:bg-indigo-900/10 border border-indigo-100/50 dark:border-indigo-800/30 hover:border-indigo-300 transition-all group flex items-start space-x-4">
                              <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-indigo-500 shadow-sm">
                                <Trophy className="w-6 h-6" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-black text-gray-900 dark:text-white leading-tight">{award.title}</h4>
                                <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-widest">
                                  {award.issuer} • {award.date}
                                  {award.expiry_date && <span className="text-amber-600 dark:text-amber-400"> (Expires: {award.expiry_date})</span>}
                                </p>
                                {award.document_url && (
                                  <a 
                                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}${award.document_url}`} 
                                    target="_blank" 
                                    className="inline-flex items-center mt-3 text-xs font-black text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    <FileText className="w-3.5 h-3.5 mr-1" /> View Document
                                  </a>
                                )}
                              </div>
                              {isEditing && (
                                <div className="flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="sm" onClick={() => { setModalType('awards'); setModalData(award); setShowAccomplishmentModal(true); }} className="h-8 w-8 p-0 text-gray-400 hover:text-indigo-600"><Plus className="w-4 h-4" /></Button>
                                  <Button variant="ghost" size="sm" onClick={() => {
                                    const newList = formData.profile_data.accomplishments.awards.filter((i: any) => i.id !== award.id);
                                    updateProfileData('accomplishments', { ...formData.profile_data.accomplishments, awards: newList });
                                  }} className="h-8 w-8 p-0 text-gray-400 hover:text-red-600"><X className="w-4 h-4" /></Button>
                                </div>
                              )}
                            </div>
                          ))}
                          {!(isEditing ? formData.profile_data?.accomplishments?.awards : profile?.profile_data?.accomplishments?.awards)?.length && (
                            <p className="text-sm text-gray-400 font-medium italic col-span-2 text-center py-4">No awards added yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DOCUMENTS TAB */}
                  {activeTab === 'documents' && (
                    <div className="space-y-10">
                      <div>
                        <SectionHeader icon={FileText} title="My Resumes" description="Upload up to 3 resumes. Choose which one to use when applying for jobs." />
                        <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={handleResumeUpload} />

                        <div className="space-y-3">
                          {resumes.map((resume) => (
                            <div key={resume.id} className="p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-indigo-50/30 dark:bg-indigo-900/10 flex items-center justify-between gap-4">
                              <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-red-500 shadow-sm border border-gray-100 dark:border-gray-700">
                                  <FileText className="w-6 h-6" />
                                </div>
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white text-sm">{resume.name}</p>
                                  <p className="text-xs text-gray-400 mt-0.5">Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" className="rounded-xl border-indigo-200"
                                  onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}${resume.url}`, '_blank')}>
                                  <Eye className="w-4 h-4 mr-1.5" /> View
                                </Button>
                                <Button variant="ghost" size="sm" className="rounded-xl text-red-500 hover:bg-red-50"
                                  onClick={() => handleDeleteResume(resume.id)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}

                          {resumes.length < 3 && (
                            <button
                              onClick={() => fileInputRef.current?.click()}
                              disabled={uploading}
                              className="w-full p-8 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-center hover:border-indigo-400 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-all group"
                            >
                              {uploading ? (
                                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-2" />
                              ) : (
                                <Upload className="w-8 h-8 text-gray-300 group-hover:text-indigo-500 transition-colors mb-2" />
                              )}
                              <p className="text-sm font-bold text-gray-500 group-hover:text-indigo-600">
                                {uploading ? 'Uploading...' : `Upload Resume (${resumes.length}/3)`}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">PDF only</p>
                            </button>
                          )}

                          {resumes.length === 0 && !uploading && (
                            <p className="text-center text-sm text-gray-400 py-2">No resumes uploaded yet.</p>
                          )}
                        </div>
                      </div>

                      <div className="pt-10 border-t border-gray-100 dark:border-gray-800">
                        <SectionHeader 
                          icon={LinkIcon} 
                          title="Supporting Documents & Links" 
                          description="Portfolio, research papers, write-ups, or certifications." 
                          onAdd={isEditing ? () => addEntry('documents', { title: '', url: '', type: 'other' }) : undefined}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(isEditing ? formData.profile_data?.documents : profile?.profile_data?.documents)?.map((doc: DocumentEntry) => (
                            <div key={doc.id} className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 hover:border-indigo-200 transition-all group">
                              <div className="flex flex-col space-y-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-indigo-500 shadow-sm">
                                      {doc.type === 'research_paper' && <BookOpen className="w-5 h-5" />}
                                      {doc.type === 'write_up' && <FileCode className="w-5 h-5" />}
                                      {doc.type === 'certification' && <Award className="w-5 h-5" />}
                                      {doc.type === 'portfolio' && <Globe className="w-5 h-5" />}
                                      {(!doc.type || doc.type === 'other') && <LinkIcon className="w-5 h-5" />}
                                    </div>
                                    {isEditing ? (
                                      <select 
                                        className="bg-transparent border-none text-xs font-black text-gray-400 uppercase tracking-widest focus:ring-0 cursor-pointer"
                                        value={doc.type || 'other'}
                                        onChange={e => updateEntryField('documents', doc.id, 'type', e.target.value)}
                                      >
                                        <option value="other">Link / Other</option>
                                        <option value="research_paper">Research Paper</option>
                                        <option value="write_up">Technical Write-up</option>
                                        <option value="certification">Certification Link</option>
                                        <option value="portfolio">Portfolio/Project Link</option>
                                      </select>
                                    ) : (
                                      <span className="text-xs font-black text-gray-400 uppercase tracking-widest">
                                        {doc.type?.replace('_', ' ') || 'Link / Other'}
                                      </span>
                                    )}
                                  </div>
                                  {isEditing && (
                                    <Button variant="ghost" size="sm" onClick={() => removeEntry('documents', doc.id)} className="h-8 w-8 p-0 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-4 h-4" /></Button>
                                  )}
                                </div>
                                
                                <div className="space-y-3">
                                  {isEditing ? (
                                    <>
                                      <Input 
                                        className="h-10 text-sm font-bold bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-xl" 
                                        value={doc.title} 
                                        onChange={e => updateEntryField('documents', doc.id, 'title', e.target.value)} 
                                        placeholder="Document Title" 
                                      />
                                      <div className="relative">
                                        <Input 
                                          className="h-10 text-xs text-indigo-500 font-bold bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-xl pl-8" 
                                          value={doc.url} 
                                          onChange={e => updateEntryField('documents', doc.id, 'url', e.target.value)} 
                                          placeholder="https://..." 
                                        />
                                        <LinkIcon className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400" />
                                      </div>
                                    </>
                                  ) : (
                                    <div className="space-y-1">
                                      <h4 className="font-bold text-gray-900 dark:text-white">{doc.title}</h4>
                                      <a href={doc.url.startsWith('http') ? doc.url : `https://${doc.url}`} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-500 font-bold hover:underline flex items-center">
                                        {doc.url.replace('https://', '').replace('www.', '')} <ExternalLink className="w-3 h-3 ml-1" />
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                          {!(isEditing ? formData.profile_data?.documents : profile?.profile_data?.documents)?.length && (
                            <p className="text-sm text-gray-400 font-medium italic col-span-2 text-center py-4">No supporting documents added yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                </GlassCard>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Accomplishment Modal */}
      <AnimatePresence>
        {showAccomplishmentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !modalUploading && setShowAccomplishmentModal(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl border border-white/20 overflow-hidden"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900 dark:text-white">
                        {modalData.id ? 'Edit' : 'Add'} {modalType.charAt(0).toUpperCase() + modalType.slice(1, -1)}
                      </h3>
                      <p className="text-sm text-gray-500 font-medium">Enter details and upload proof.</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setShowAccomplishmentModal(false)} className="rounded-xl"><X className="w-5 h-5" /></Button>
                </div>

                <div className="space-y-4">
                  <Input 
                    label="Title / Name" 
                    value={modalData.title || ''} 
                    onChange={e => setModalData({...modalData, title: e.target.value})} 
                    placeholder="e.g. Google Cloud Certified Professional" 
                  />
                  <Input 
                    label="Issuing Organization" 
                    value={modalData.issuer || ''} 
                    onChange={e => setModalData({...modalData, issuer: e.target.value})} 
                    placeholder="e.g. Google, Coursera" 
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input 
                      label="Issue Date" 
                      type="date"
                      value={modalData.date || ''} 
                      onChange={e => setModalData({...modalData, date: e.target.value})} 
                    />
                    <Input 
                      label="Expiry Date" 
                      type="date"
                      value={modalData.expiry_date || ''} 
                      onChange={e => setModalData({...modalData, expiry_date: e.target.value})} 
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Description (Optional)</label>
                    <textarea 
                      className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 font-medium text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px]"
                      value={modalData.description || ''}
                      onChange={e => setModalData({...modalData, description: e.target.value})}
                      placeholder="Briefly describe your achievement..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">Document Proof (PDF/Image)</label>
                    <div 
                      onClick={() => !modalUploading && document.getElementById('modal-file-input')?.click()}
                      className={cn(
                        "p-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center cursor-pointer transition-all",
                        modalFile || modalData.document_url 
                          ? "border-indigo-200 bg-indigo-50/30 dark:border-indigo-900/30 dark:bg-indigo-900/10" 
                          : "border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      )}
                    >
                      <input 
                        id="modal-file-input" 
                        type="file" 
                        className="hidden" 
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" 
                        onChange={e => setModalFile(e.target.files?.[0] || null)} 
                      />
                      {(modalFile || modalData.document_url) ? (
                        <div className="flex items-center space-x-3 text-indigo-600 dark:text-indigo-400">
                          <FileText className="w-6 h-6" />
                          <span className="text-sm font-bold truncate max-w-[200px]">
                            {modalFile ? modalFile.name : modalData.document_name}
                          </span>
                          <X className="w-4 h-4 ml-2 hover:text-red-500" onClick={(e) => { e.stopPropagation(); setModalFile(null); setModalData({...modalData, document_url: '', document_name: ''}); }} />
                        </div>
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-gray-300 mb-2" />
                          <p className="text-xs font-bold text-gray-400">Click to upload certificate or proof</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 h-12 rounded-xl font-bold" 
                    onClick={() => setShowAccomplishmentModal(false)}
                    disabled={modalUploading}
                  >
                    Cancel
                  </Button>
                  <Button 
                    className="flex-1 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-lg shadow-indigo-200 dark:shadow-none"
                    onClick={handleSaveAccomplishment}
                    loading={modalUploading}
                  >
                    Save Details
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
