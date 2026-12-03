import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/apiRequest';
import { CAREER_STAGES, ROLES } from '../lib/catalog';
import type { AuthAccount, CareerStage, PersonaPreset, RoleId } from '../lib/types';

interface LoginViewProps {
  currentAccount: AuthAccount | null;
  authBusy: boolean;
  externalError: string | null;
  onClearExternalError: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailLogin: (params: { email: string; password: string }) => Promise<void>;
  onEmailRegister: (params: {
    displayName: string;
    email: string;
    password: string;
    stage: CareerStage;
    targetRole?: RoleId;
  }) => Promise<void>;
  onPersonaLogin: (params: {
    presetId?: string;
    displayName?: string;
    stage?: CareerStage;
    targetRole?: RoleId;
  }) => Promise<void>;
  onContinueAsGuest: () => Promise<void>;
  onReturnToWorkspace: () => void;
  onSignOut: () => Promise<void>;
}

const DEFAULT_PERSONAS: PersonaPreset[] = [
  {
    id: 'aarav_class10',
    displayName: 'Aarav Mehta',
    stage: 'class_10',
    targetRole: 'data_analyst',
    tagline: 'Testing numbers & logic early · 4 hrs/wk',
  },
  {
    id: 'maya_college',
    displayName: 'Maya Lin',
    stage: 'college',
    targetRole: 'ux_designer',
    tagline: 'Comparing UX vs. Data in college · 8 hrs/wk',
  },
  {
    id: 'rohan_intern',
    displayName: 'Rohan Nair',
    stage: 'internship',
    targetRole: 'software_engineer',
    tagline: 'Prepping verifiable API & UI work · 10 hrs/wk',
  },
  {
    id: 'priya_switch',
    displayName: 'Priya Kapoor',
    stage: 'dream_job',
    targetRole: 'product_manager',
    tagline: 'Pivoting roles on a 6 hrs/wk budget',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({
  currentAccount,
  authBusy,
  externalError,
  onClearExternalError,
  onGoogleSignIn,
  onEmailLogin,
  onEmailRegister,
  onPersonaLogin,
  onContinueAsGuest,
  onReturnToWorkspace,
  onSignOut,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState<CareerStage>('college');
  const [registerRole, setRegisterRole] = useState<RoleId | 'undecided'>('undecided');

  const [quickName, setQuickName] = useState('');
  const [quickStage, setQuickStage] = useState<CareerStage>('college');
  const [quickRole, setQuickRole] = useState<RoleId | 'undecided'>('undecided');

  const [personas, setPersonas] = useState<PersonaPreset[]>(DEFAULT_PERSONAS);
  const [localError, setLocalError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ personas: PersonaPreset[] }>('/api/auth/personas')
      .then((res) => {
        if (mounted && Array.isArray(res.personas) && res.personas.length > 0) {
          setPersonas(res.personas);
        }
      })
      .catch(() => {
        // Keep static fallback list if offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const displayedError = localError ?? externalError;
  const isSubmitting = authBusy || activeAction !== null;

  const clearErrors = () => {
    setLocalError(null);
    onClearExternalError();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < (authMode === 'register' ? 6 : 1)) {
      setLocalError(
        authMode === 'register'
          ? 'Create a password with at least 6 characters.'
          : 'Please enter your password.'
      );
      return;
    }
    if (authMode === 'register' && !displayName.trim()) {
      setLocalError('Please enter your name so your workspace profile is personalized.');
      return;
    }

    setActiveAction(authMode);
    try {
      if (authMode === 'register') {
        await onEmailRegister({
          displayName: displayName.trim(),
          email: trimmedEmail,
          password,
          stage,
          targetRole: registerRole === 'undecided' ? undefined : registerRole,
        });
      } else {
        await onEmailLogin({
          email: trimmedEmail,
          password,
        });
      }
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.'
      );
    } finally {
      setActiveAction(null);
    }
  };

  const handleQuickCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    const trimmed = quickName.trim();
    if (!trimmed) {
      setLocalError('Enter a name for your quick learner profile.');
      return;
    }
    setActiveAction('quick_custom');
    try {
      await onPersonaLogin({
        displayName: trimmed,
        stage: quickStage,
        targetRole: quickRole === 'undecided' ? undefined : quickRole,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to open quick profile.');
    } finally {
      setActiveAction(null);
    }
  };

  const handlePresetClick = async (presetId: string) => {
    clearErrors();
    setActiveAction(`preset_${presetId}`);
    try {
      await onPersonaLogin({ presetId });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to switch learner profile.');
    } finally {
      setActiveAction(null);
    }
  };

  const handleGoogleClick = async () => {
    clearErrors();
    setActiveAction('google');
    try {
      await onGoogleSignIn();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google Sign-In did not complete.');
    } finally {
      setActiveAction(null);
    }
  };

  const handleGuestClick = async () => {
    clearErrors();
    setActiveAction('guest');
    try {
      await onContinueAsGuest();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to start guest session.');
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Intro */}
      <section className="pt-2 sm:pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-4">
          <p className="text-xs font-medium text-zinc-400">
            FORK Account Access · Multi-User Workspaces · Isolated Career Plans
          </p>
          <h1 className="font-display text-3xl sm:text-5xl tracking-tight text-white leading-[1.06] uppercase text-balance">
            SIGN IN. CHOOSE YOUR{' '}
            <span className="inline-block bg-[#A0F532] text-[#0B0B0B] px-3 py-0.5 rounded-xl">
              WORKSPACE
            </span>
            .
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
            Log in with Google, create or sign into an email account, or jump into a learner
            profile in one click. Every person keeps their own experiments, evidence, and career map.
          </p>
        </div>

        {currentAccount && (
          <div className="lg:col-span-4 bg-[#141414] border border-white/15 rounded-2xl p-4 space-y-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#A0F532]">
                Currently active
              </p>
              <p className="text-sm font-bold text-white truncate">{currentAccount.displayName}</p>
              <p className="text-xs text-zinc-400 truncate">
                {currentAccount.email
                  ? `${currentAccount.email} · ${currentAccount.provider === 'google' ? 'Google Sync' : 'Email Account'}`
                  : currentAccount.subtitle || 'Active workspace'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReturnToWorkspace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full whitespace-nowrap cursor-pointer"
              >
                <span>Back to workspace</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-200 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/15 rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {displayedError && (
        <div
          role="alert"
          className="bg-red-950/60 border border-red-400/50 rounded-2xl p-4 flex items-start justify-between gap-3 text-xs text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
            <span>{displayedError}</span>
          </div>
          <button
            type="button"
            onClick={clearErrors}
            className="text-red-300 hover:text-white underline shrink-0 cursor-pointer px-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Mint-Cream Contrast Auth Section */}
      <section className="bg-[#E9FFCF] text-[#0B0B0B] rounded-3xl border-2 border-[#A0F532] p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Email/Password + Google Picker + Guest */}
          <div className="lg:col-span-6 bg-white border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                  01. Personal account
                </p>
                <h2 className="text-lg font-bold text-[#0B0B0B]">
                  {authMode === 'login' ? 'Sign in to your account' : 'Create a new account'}
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Account mode"
                className="inline-flex items-center gap-1 p-1 bg-zinc-100 border border-zinc-300 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => {
                    setAuthMode('login');
                    clearErrors();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#0B0B0B] text-white'
                      : 'text-zinc-700 hover:text-[#0B0B0B]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  onClick={() => {
                    setAuthMode('register');
                    clearErrors();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-[#0B0B0B] text-white'
                      : 'text-zinc-700 hover:text-[#0B0B0B]'
                  }`}
                >
                  Create account
                </button>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-semibold text-[#0B0B0B] mb-1"
                    >
                      Your name
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-name"
                        type="text"
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Alex Rivera"
                        maxLength={80}
                        className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] placeholder:text-zinc-400 focus:outline-none focus:border-[#0B0B0B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-stage"
                      className="block text-xs font-semibold text-[#0B0B0B] mb-1"
                    >
                      Current stage
                    </label>
                    <select
                      id="login-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value as CareerStage)}
                      className="w-full px-3 py-2.5 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                    >
                      {CAREER_STAGES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label} · {item.subtitle}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="login-role"
                      className="block text-xs font-semibold text-[#0B0B0B] mb-1"
                    >
                      Starting career path
                    </label>
                    <select
                      id="login-role"
                      value={registerRole}
                      onChange={(e) => setRegisterRole(e.target.value as RoleId | 'undecided')}
                      className="w-full px-3 py-2.5 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] focus:outline-none focus:border-[#0B0B0B]"
                    >
                      <option value="undecided">Explore all 4 roles first (Choose later)</option>
                      {(Object.keys(ROLES) as RoleId[]).map((roleId) => (
                        <option key={roleId} value={roleId}>
                          {ROLES[roleId].title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#0B0B0B] mb-1"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    maxLength={160}
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] placeholder:text-zinc-400 focus:outline-none focus:border-[#0B0B0B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#0B0B0B] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authMode === 'register' ? 'At least 6 characters' : 'Enter your password'
                    }
                    maxLength={128}
                    className="w-full pl-9 pr-11 py-2.5 text-xs font-medium bg-white border-2 border-zinc-300 rounded-xl text-[#0B0B0B] placeholder:text-zinc-400 focus:outline-none focus:border-[#0B0B0B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-500 hover:text-[#0B0B0B] rounded-lg cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wide text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[3px_3px_0px_0px_#0B0B0B] rounded-full transition-transform active:translate-y-0.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {authMode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {activeAction === 'register'
                        ? 'Creating workspace...'
                        : 'Create account & enter'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {activeAction === 'login' ? 'Signing in...' : 'Sign in to workspace'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-zinc-200" />
              <span className="shrink-0 px-3 text-[11px] font-medium text-zinc-500">
                or sign in another way
              </span>
              <div className="flex-grow border-t border-zinc-200" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleGoogleClick()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B0B0B] hover:bg-zinc-800 rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Cloud className="w-4 h-4 text-[#A0F532]" aria-hidden="true" />
                <span>
                  {activeAction === 'google'
                    ? 'Opening Google account chooser...'
                    : 'Continue with Google · Pick any account'}
                </span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleGuestClick()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B0B0B] bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <span>
                  {activeAction === 'guest'
                    ? 'Opening guest session...'
                    : 'Continue as Guest · Explore without signing up'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Column: Instant Multi-Person Learner Profiles */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700">
                02. Instant multi-person login · One click
              </p>
              <h2 className="font-display text-2xl uppercase tracking-tight text-[#0B0B0B] leading-tight">
                Switch between people{' '}
                <span className="inline-block bg-[#A0F532] px-2 py-0.5 rounded-lg">
                  without typing
                </span>
              </h2>
              <p className="text-xs text-zinc-700 leading-relaxed">
                Pick any learner profile below or create your own named space. Each profile saves
                its own experiments, skill proof, and adaptive roadmap independently.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {personas.map((persona) => {
                const stageMeta =
                  CAREER_STAGES.find((s) => s.id === persona.stage) ?? CAREER_STAGES[2];
                const roleMeta = ROLES[persona.targetRole];
                const isLoadingThis = activeAction === `preset_${persona.id}`;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handlePresetClick(persona.id)}
                    className="text-left bg-white hover:bg-[#F7FFE9] border-2 border-[#0B0B0B] rounded-2xl shadow-[3px_3px_0px_0px_#0B0B0B] p-4 space-y-2 transition-transform active:translate-y-0.5 cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-semibold text-zinc-600">
                      <span>{stageMeta.shortLabel}</span>
                      <span>{roleMeta.shortTitle}</span>
                    </div>
                    <p className="text-sm font-bold text-[#0B0B0B] truncate">
                      {persona.displayName}
                    </p>
                    <p className="text-xs text-zinc-600 leading-snug">{persona.tagline}</p>
                    <div className="pt-1 flex items-center justify-between text-xs font-bold text-[#0B0B0B]">
                      <span>{isLoadingThis ? 'Opening...' : 'Log in as this person'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Quick Profile Creator */}
            <form
              onSubmit={handleQuickCustomSubmit}
              className="bg-[#141414] text-white border-2 border-[#0B0B0B] rounded-2xl shadow-[4px_4px_0px_0px_#0B0B0B] p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#A0F532]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-white">
                  Or start a quick workspace for someone else
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <label htmlFor="quick-name" className="sr-only">
                    Person name
                  </label>
                  <input
                    id="quick-name"
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="Enter person's name"
                    maxLength={80}
                    className="w-full px-3 py-2.5 text-xs bg-[#1F1F1F] border border-white/20 rounded-xl text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#A0F532]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="quick-stage" className="sr-only">
                    Career stage
                  </label>
                  <select
                    id="quick-stage"
                    value={quickStage}
                    onChange={(e) => setQuickStage(e.target.value as CareerStage)}
                    className="w-full px-3 py-2.5 text-xs bg-[#1F1F1F] border border-white/20 rounded-xl text-white focus:outline-none focus:border-[#A0F532]"
                  >
                    {CAREER_STAGES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="quick-role" className="sr-only">
                    Preferred path
                  </label>
                  <select
                    id="quick-role"
                    value={quickRole}
                    onChange={(e) => setQuickRole(e.target.value as RoleId | 'undecided')}
                    className="w-full px-3 py-2.5 text-xs bg-[#1F1F1F] border border-white/20 rounded-xl text-white focus:outline-none focus:border-[#A0F532]"
                  >
                    <option value="undecided">Explore all 4</option>
                    {(Object.keys(ROLES) as RoleId[]).map((roleId) => (
                      <option key={roleId} value={roleId}>
                        {ROLES[roleId].shortTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-full inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-xl whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <span>{activeAction === 'quick_custom' ? '...' : 'Enter'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
