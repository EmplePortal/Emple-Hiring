'use client';

import React, { useState, useEffect, useCallback, use, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import CodeEditor from '@/components/assessment/CodeEditor';
import { 
  Clock, 
  Send, 
  Save, 
  AlertCircle, 
  Loader2, 
  ChevronRight, 
  ChevronLeft,
  Timer,
  Terminal,
  Sparkles,
  Code2
} from 'lucide-react';

interface Question {
  id: string;
  question_text: string;
  section_type: string;
  explanation?: string;
  options?: Record<string, string>;
  code_templates?: Record<string, string>;
  test_cases?: Array<{ input_data: string; expected_output: string; is_hidden?: boolean }>;
}

interface TestQuestion {
  question_id: string;
  question: Question;
  order: number;
}

interface GeneratedTest {
  test_id: string;
  sections: Record<string, TestQuestion[]>;
  total_questions: number;
}

// Professional Test Wrapper (No sidebar/header for distraction-free testing)
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-500/30">
    <div className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Code2 className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight text-xl uppercase">UPSCALE <span className="text-indigo-600 font-black">PLATFORM</span></span>
        </div>
        <div className="flex items-center space-x-4">
          <div className="h-8 w-[1px] bg-slate-200 mx-2" />
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Candidate ID</p>
            <p className="text-xs font-black text-slate-700 font-mono tracking-tight">ST-998-A2</p>
          </div>
        </div>
      </div>
    </div>
    <main className="max-w-7xl mx-auto p-4 md:p-8">
      {children}
    </main>
  </div>
);

function AssessmentContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const assessmentId = resolvedParams.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const applicationId = searchParams.get('application_id');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<GeneratedTest | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>('');
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [visitedQuestions, setVisitedQuestions] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState<number>(3600); // 60 mins default
  const [submitting, setSubmitting] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showFSPrompt, setShowFullScreenPrompt] = useState(true);
  const [malpracticeCount, setMalpracticeCount] = useState(0);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const isSubmittingRef = React.useRef(false);

  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullScreen(true);
        setShowFullScreenPrompt(false);
      } else {
        await document.exitFullscreen();
        setIsFullScreen(false);
      }
    } catch (err: any) {
      console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      alert("Full screen is required to take the test. Please enable it in your browser settings.");
    }
  };

  useEffect(() => {
    const handleFSChange = () => {
      const isFS = !!document.fullscreenElement;
      setIsFullScreen(isFS);
      
      if (!isFS && !showFSPrompt && attemptId && !isSubmittingRef.current) {
        // User exited full screen (via Escape or other means)
        handleMalpractice('fullscreen_exit', 'You exited full screen mode. Please return to full screen immediately.');
      }
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    return () => document.removeEventListener('fullscreenchange', handleFSChange);
  }, [attemptId, showFSPrompt]); // Removed submitting from deps, using ref inside

  const handleMalpractice = useCallback((type: string, message: string) => {
    if (!attemptId || isSubmittingRef.current) return;

    // Log event to backend (silently)
    api.post(`/assessment/attempts/${attemptId}/integrity-log/`, {
      events: [{ type, timestamp: new Date().toISOString(), details: { message } }]
    }).catch(() => {});

    // RULE 1: Tab switch or Window Blur = Immediate Submission
    if (type === 'tab_switch' || type === 'window_blur') {
      setWarningMessage("Tab switching detected. The test is being submitted automatically for malpractice.");
      setTimeout(() => {
        handleSubmit("malpractice_tab_switch");
      }, 2000);
      return;
    }

    // RULE 2: Full Screen Exit = 2 Warnings, then 3rd time Auto-Submit
    setMalpracticeCount(prev => {
      const nextCount = prev + 1;
      
      if (nextCount >= 3) {
        setWarningMessage("Final Violation: Multiple full-screen exits detected. The test is being submitted automatically.");
        setTimeout(() => {
          handleSubmit("malpractice_limit_exceeded");
        }, 2000);
      } else {
        setWarningMessage(`${message} (Violation ${nextCount}/3). Further violations will result in automatic submission.`);
      }
      
      return nextCount;
    });
  }, [attemptId]);

  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    const startAssessment = async () => {
      if (showFSPrompt || initializing || test) return; // Wait for full screen and prevent multiple calls
      
      setInitializing(true);
      setLoading(true);
      try {
        // 1. Create Attempt (Get or create)
        const attemptRes = await api.post(`/assessment/${assessmentId}/attempts/`, null, {
          params: { application_id: applicationId }
        });
        const aId = attemptRes.data.attempt_id;
        setAttemptId(aId);
        
        // 2. Initialize everything in one call (Start session, fetch test, fetch status)
        const initRes = await api.get(`/assessment/attempts/${aId}/initialize/`, {
          timeout: 60000 // Increase to 60 seconds for first-time generation
        });
        
        const { test: testData, status: statusData } = initRes.data;
        
        if (!testData || Object.keys(testData.sections).length === 0) {
          throw new Error("No questions found for this assessment. Please contact support.");
        }

        setTest(testData);
        setTimeLeft(statusData.remaining_seconds || statusData.duration_minutes * 60);
        
        const sections = Object.keys(testData.sections);
        if (sections.length > 0) {
          setActiveSection(sections[0]);
        }
      } catch (err: any) {
        console.error('Failed to start assessment:', err);
        const detail = err.response?.data?.detail || err.message || 'Failed to initialize assessment. Please try again.';
        setError(detail);
      } finally {
        setInitializing(false);
        setLoading(false);
      }
    };
    startAssessment();
  }, [assessmentId, showFSPrompt, applicationId]);

  // Integrity logging (Tab switch & Focus)
  useEffect(() => {
    if (!attemptId || !isFullScreen || isSubmittingRef.current) return;
    
    const handleVisibility = () => {
      if (document.hidden && !isSubmittingRef.current) {
        handleMalpractice('tab_switch', 'Tab switching detected.');
      }
    };

    const handleBlur = () => {
      if (!isSubmittingRef.current) {
        handleMalpractice('window_blur', 'Window focus lost.');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      handleMalpractice('right_click', 'Right click is disabled during the test.');
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      handleMalpractice('copy_paste', 'Copy/Paste is disabled during the test.');
    };
    
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, [attemptId]);

  // Timer logic
  useEffect(() => {
    if (timeLeft <= 0 || loading) return;
    const timer = setInterval(() => setTimeLeft(t => {
      if (t <= 1) {
        clearInterval(timer);
        handleSubmit(); // Auto-submit on time out
        return 0;
      }
      return t - 1;
    }), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, loading]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleOptionSelect = (questionId: string, option: string) => {
    setResponses(prev => ({ ...prev, [questionId]: option }));
    // Automatically mark as visited when answered
    if (!visitedQuestions.has(questionId)) {
      setVisitedQuestions(prev => {
        const next = new Set(prev);
        next.add(questionId);
        return next;
      });
    }
  };

  const handleMarkForReview = (questionId: string) => {
    setMarkedForReview(prev => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  useEffect(() => {
    if (test && activeSection) {
      const currentQuestions = test.sections[activeSection];
      if (currentQuestions && currentQuestions[currentQuestionIdx]) {
        const qId = currentQuestions[currentQuestionIdx].question_id;
        if (!visitedQuestions.has(qId)) {
          setVisitedQuestions(prev => {
            const next = new Set(prev);
            next.add(qId);
            return next;
          });
        }
      }
    }
  }, [currentQuestionIdx, activeSection, test]);

  const handleSubmit = async (reason: string = 'manual_submission') => {
    if (!attemptId || isSubmittingRef.current) return;
    
    isSubmittingRef.current = true;
    setSubmitting(true);
    setWarningMessage(null); // Clear any pending warnings immediately
    
    console.log('Submitting assessment...', { attemptId, responsesCount: Object.keys(responses).length });
    
    try {
      // 1. Submit MCQ Responses
      if (Object.keys(responses).length > 0) {
        console.log('Sending MCQ responses...');
        await api.post(`/assessment/attempts/${attemptId}/submit-mcq/`, { 
          attempt_id: attemptId, 
          responses 
        });
      }
      
      console.log('Ending session...');
      // 2. End Session
      await api.post(`/assessment/attempts/${attemptId}/end/`);
      
      // 3. Deactivate full screen after API calls succeed
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch (err) {
          console.error('Failed to exit full screen:', err);
        }
      }
      setIsFullScreen(false);
      setShowSuccessOverlay(true);

      // 4. Navigate to results after a short delay to show success message
      setTimeout(() => {
        router.push(`/dashboard/student/assessment/results/${attemptId}?reason=${reason}`);
      }, 5000);
    } catch (err: any) {
      console.error('Submit failed:', err);
      
      // Fallback: exit fullscreen even on error so user isn't stuck
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch (fse) {}
      }
      setIsFullScreen(false);
      
      alert(`Failed to submit assessment: ${err.message || 'Please check your connection.'}${err.response ? ` (${err.response.status}: ${JSON.stringify(err.response.data)})` : ''}`);
      isSubmittingRef.current = false; // Allow retry on error
    } finally {
      setSubmitting(false);
    }
  };

  // Cleanup on unmount to ensure fullscreen is off
  useEffect(() => {
    return () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  if (showFSPrompt && !loading && !error) {
    return (
      <TestWrapper>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 max-w-2xl mx-auto py-12">
          <div className="p-6 rounded-3xl bg-indigo-50 text-indigo-600">
            <Terminal className="w-16 h-16" />
          </div>
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-black text-gray-900 tracking-tight">Ready to Begin?</h1>
            <div className="space-y-4 text-gray-500 text-lg font-medium leading-relaxed">
              <p>For security and integrity, this assessment must be taken in <span className="text-indigo-600 font-bold">Full Screen Mode</span>.</p>
              <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-amber-700 text-sm flex items-start space-x-3 text-left">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <ul className="list-disc list-inside space-y-1">
                  <li>Exiting full screen will be flagged as malpractice.</li>
                  <li>Tab switching or window blur will be recorded.</li>
                  <li>You will receive 2 warnings before automatic submission.</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="flex flex-col w-full space-y-3">
            <Button size="lg" onClick={toggleFullScreen} className="w-full text-xl py-8 rounded-3xl">
              Enter Full Screen & Start Test
            </Button>
            <Button variant="ghost" onClick={() => router.back()} className="text-gray-400">
              Go Back
            </Button>
          </div>
        </div>
      </TestWrapper>
    );
  }

  if (loading) {
    return (
      <TestWrapper>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          <p className="text-gray-500 font-medium text-lg">Preparing your assessment...</p>
        </div>
      </TestWrapper>
    );
  }

  if (error) {
    return (
      <TestWrapper>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
          <div className="p-4 rounded-full bg-red-50 text-red-600">
            <AlertCircle className="w-12 h-12" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Initialization Error</h2>
            <p className="text-gray-500 max-w-md">{error}</p>
          </div>
          <Button onClick={() => router.back()} variant="outline" className="rounded-2xl px-8">
            Go Back
          </Button>
        </div>
      </TestWrapper>
    );
  }

  if (!test || !activeSection || !test.sections[activeSection] || test.sections[activeSection].length === 0) {
    return (
      <TestWrapper>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
          <div className="p-4 rounded-full bg-amber-50 text-amber-600">
            <AlertCircle className="w-12 h-12" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">No Questions Found</h2>
            <p className="text-gray-500 max-w-md">This assessment doesn't seem to have any questions configured for the "{activeSection}" section.</p>
          </div>
          <Button onClick={() => router.back()} variant="outline" className="rounded-2xl px-8">
            Go Back
          </Button>
        </div>
      </TestWrapper>
    );
  }

  const currentQuestions = test.sections[activeSection];
  const currentQuestion = currentQuestions[currentQuestionIdx];

  return (
    <TestWrapper>
      <div className="max-w-7xl mx-auto space-y-6 relative">
        {/* Full Screen Enforcement Overlay */}
        {!isFullScreen && !showFSPrompt && !submitting && !showSuccessOverlay && !isSubmittingRef.current && (
          <div className="fixed inset-0 z-[150] bg-slate-900/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center">
            <div className="max-w-md space-y-8">
              <div className="p-6 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-500 inline-block">
                <AlertCircle className="w-16 h-16" />
              </div>
              <div className="space-y-4">
                <h2 className="text-3xl font-black text-white tracking-tight">Full Screen Required</h2>
                <p className="text-slate-400 text-lg font-medium leading-relaxed">
                  You have exited full screen mode. To continue your assessment and avoid automatic submission, please return to full screen immediately.
                </p>
              </div>
              <div className="space-y-4 pt-4">
                <Button size="lg" onClick={toggleFullScreen} className="w-full text-xl py-8 rounded-3xl bg-red-600 hover:bg-red-700 border-none shadow-2xl shadow-red-600/20">
                  Return to Full Screen
                </Button>
                <p className="text-red-500 font-bold text-sm uppercase tracking-widest">
                  Violation {malpracticeCount}/3
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Malpractice Warning Overlay */}
        {warningMessage && !submitting && !showSuccessOverlay && !isSubmittingRef.current && (
          <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[200] w-full max-w-md animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="bg-red-600 text-white p-6 rounded-2xl shadow-2xl border-4 border-white flex items-center space-x-4">
              <AlertCircle className="w-10 h-10 flex-shrink-0 animate-pulse" />
              <div>
                <p className="font-black text-lg uppercase tracking-tight">Malpractice Warning</p>
                <p className="font-medium opacity-90 leading-tight">{warningMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* Success Message Overlay */}
        {showSuccessOverlay && (
          <div className="fixed inset-0 z-[250] bg-white flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-500">
            <div className="max-w-md space-y-8">
              <div className="p-6 rounded-full bg-emerald-100 text-emerald-600 inline-block animate-bounce">
                <Send className="w-16 h-16" />
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-black text-slate-900 tracking-tight">Test Submitted!</h2>
                <p className="text-slate-500 text-lg font-medium leading-relaxed">
                  Your assessment has been recorded successfully. We are now preparing your results summary...
                </p>
              </div>
              <div className="flex items-center justify-center space-x-3 text-indigo-600 font-bold">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Redirecting to Results...</span>
              </div>
            </div>
          </div>
        )}

        {/* Assessment Header */}
        <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Online Assessment</h1>
            <p className="text-gray-500">Section: <span className="font-semibold text-indigo-600">{activeSection}</span></p>
          </div>
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-mono text-xl font-bold ${timeLeft < 300 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-indigo-50 text-indigo-600'}`}>
              <Timer className="w-6 h-6" />
              <span>{formatTime(timeLeft)}</span>
            </div>
            <Button 
              variant="primary" 
              onClick={() => handleSubmit()} 
              loading={submitting}
>
  Submit Test <Send className="ml-2 w-4 h-4" />
</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Area */}
          <div className="lg:col-span-3 space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader className="border-b border-gray-50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Question {currentQuestionIdx + 1}</CardTitle>
                  <span className="text-sm text-gray-400">ID: {currentQuestion.question_id.slice(0, 8)}</span>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-8">
                <div className="text-lg text-gray-800 leading-relaxed font-medium">
                  {currentQuestion.question.question_text}
                </div>

                {currentQuestion.question.explanation && (
                  <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-indigo-800 text-sm italic flex items-start">
                    <Sparkles className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                    <span><span className="font-bold not-italic mr-1">Hint / Explanation:</span> {currentQuestion.question.explanation}</span>
                  </div>
                )}

                {currentQuestion.question.section_type === 'coding' ? (
                  <div className="mt-8">
                    <CodeEditor 
                      initialCode={responses[currentQuestion.question_id] || currentQuestion.question.code_templates?.python || ''}
                      onCodeChange={(code) => handleOptionSelect(currentQuestion.question_id, code)}
                      height={500}
                      testCases={currentQuestion.question.test_cases
                        ?.filter(tc => !tc.is_hidden)
                        ?.map(tc => ({
                          input: tc.input_data,
                          expected: tc.expected_output
                        }))}
                    />
                  </div>
                ) : currentQuestion.question.options && (
                  <div className="grid grid-cols-1 gap-3">
                    {Object.entries(currentQuestion.question.options).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => handleOptionSelect(currentQuestion.question_id, key)}
                        className={`flex items-center p-4 rounded-xl border-2 transition-all text-left group ${
                          responses[currentQuestion.question_id] === key
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-4 font-bold transition-colors ${
                          responses[currentQuestion.question_id] === key
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 text-gray-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                        }`}>
                          {key}
                        </div>
                        <span className="text-base font-medium">{value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex items-center justify-between">
              <div className="flex space-x-3">
                <Button 
                  variant="secondary" 
                  onClick={() => setCurrentQuestionIdx(prev => Math.max(0, prev - 1))}
                  disabled={currentQuestionIdx === 0}
                >
                  <ChevronLeft className="mr-2 w-4 h-4" /> Previous
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => handleMarkForReview(currentQuestion.question_id)}
                  className={`font-bold ${markedForReview.has(currentQuestion.question_id) ? 'bg-amber-50 text-amber-600 border-amber-200' : 'text-gray-600'}`}
                >
                  {markedForReview.has(currentQuestion.question_id) ? 'Unmark Review' : 'Mark for Review'}
                </Button>
              </div>
              <Button 
                variant="secondary" 
                onClick={() => setCurrentQuestionIdx(prev => Math.min(currentQuestions.length - 1, prev + 1))}
                disabled={currentQuestionIdx === currentQuestions.length - 1}
              >
                Next <ChevronRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Question Navigation Sidebar */}
          <div className="space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Sections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {Object.keys(test.sections).map(sec => (
                  <button
                    key={sec}
                    onClick={() => { setActiveSection(sec); setCurrentQuestionIdx(0); }}
                    className={`w-full p-3 rounded-xl text-left text-sm font-semibold transition-all ${
                      activeSection === sec
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Question Grid</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-2">
                  {currentQuestions.map((q, idx) => {
                    const isAnswered = !!responses[q.question_id];
                    const isMarked = markedForReview.has(q.question_id);
                    const isVisited = visitedQuestions.has(q.question_id);
                    const isCurrent = currentQuestionIdx === idx;

                    let statusStyles = 'bg-gray-100 text-gray-400 hover:bg-gray-200';
                    
                    if (isMarked && isAnswered) {
                      statusStyles = 'bg-purple-500 text-white'; // Special color for Answered + Marked
                    } else if (isMarked) {
                      statusStyles = 'bg-amber-500 text-white';
                    } else if (isAnswered) {
                      statusStyles = 'bg-emerald-500 text-white';
                    } else if (isVisited) {
                      statusStyles = 'bg-rose-100 text-rose-500';
                    }

                    return (
                      <button
                        key={q.question_id}
                        onClick={() => setCurrentQuestionIdx(idx)}
                        className={`h-10 w-10 rounded-lg text-sm font-bold transition-all relative ${
                          isCurrent ? 'ring-2 ring-indigo-600 ring-offset-2 scale-110 z-10' : ''
                        } ${statusStyles}`}
                      >
                        {idx + 1}
                        {isMarked && isAnswered && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full border-2 border-white" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-6 space-y-3 pt-6 border-t border-gray-50">
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <div className="w-3 h-3 bg-emerald-500 rounded-sm mr-2" />
                    <span>Answered</span>
                  </div>
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <div className="w-3 h-3 bg-purple-500 rounded-sm mr-2" />
                    <span>Answered & Marked</span>
                  </div>
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <div className="w-3 h-3 bg-amber-500 rounded-sm mr-2" />
                    <span>Marked for Review</span>
                  </div>
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <div className="w-3 h-3 bg-rose-100 rounded-sm mr-2" />
                    <span>Visited but Unanswered</span>
                  </div>
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <div className="w-3 h-3 bg-gray-100 rounded-sm mr-2" />
                    <span>Not Visited</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </TestWrapper>
  );
}

export default function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={
      <TestWrapper>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          <p className="text-gray-500 font-medium">Loading assessment details...</p>
        </div>
      </TestWrapper>
    }>
      <AssessmentContent params={params} />
    </Suspense>
  );
}
