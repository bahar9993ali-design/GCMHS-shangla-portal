import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  X,
} from 'lucide-react';
import type {
  AuthResponse,
  BootstrapPayload,
  ClassLevel,
  OnlineSessionInfo,
  StaffMember,
} from '../shared/types';
import { apiFetch, clearStoredToken } from './utils/api';
import {
  createDemoSession,
  getBootstrapSnapshot,
  getSavedSessionInfo,
  subscribeLocalDbChanges,
} from './utils/localDb';
import { formatPakistanTime } from './utils/whatsapp';
import { PortalAuthScreen } from './components/PortalAuthScreen';
import { DashboardView } from './components/DashboardView';
import { ClassesView } from './components/ClassesView';
import { SectionDetailView } from './components/SectionDetailView';
import { ResultsBoardView } from './components/ResultsBoardView';
import { TeacherRoomView } from './components/TeacherRoomView';
import { PrincipalSettingsView } from './components/PrincipalSettingsView';
import { SchoolLogo } from './components/SchoolLogo';

type ActiveTab = 'dashboard' | 'classes' | 'results' | 'teacher-room' | 'settings';

export default function App() {
  const [initialAuth] = useState(() => {
    const saved = getSavedSessionInfo();
    if (saved) return { staff: saved.staff, session: saved.session };
    const demo = createDemoSession();
    return { staff: demo.staff, session: demo.session };
  });

  const [bootstrap, setBootstrap] = useState<BootstrapPayload>(() => getBootstrapSnapshot());
  const [currentStaff, setCurrentStaff] = useState<StaffMember | null>(initialAuth.staff);
  const [currentSession, setCurrentSession] = useState<OnlineSessionInfo | null>(initialAuth.session);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedClassLevel, setSelectedClassLevel] = useState<'all' | ClassLevel>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [livePktTime, setLivePktTime] = useState(() => formatPakistanTime(undefined, true));

  useEffect(() => {
    const timer = setInterval(() => {
      setLivePktTime(formatPakistanTime(undefined, true));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchBootstrap = useCallback(() => {
    setBootstrap(getBootstrapSnapshot());
  }, []);

  useEffect(() => {
    return subscribeLocalDbChanges(fetchBootstrap);
  }, [fetchBootstrap]);

  const handleAuthenticated = (res: AuthResponse) => {
    setCurrentStaff(res.staff);
    setCurrentSession(res.session);
    setActiveTab('dashboard');
    setSelectedSectionId(null);
    fetchBootstrap();
  };

  const handleEnterDemo = () => {
    const demo = createDemoSession();
    setCurrentStaff(demo.staff);
    setCurrentSession(demo.session);
    setActiveTab('dashboard');
    setSelectedSectionId(null);
    fetchBootstrap();
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearStoredToken();
    setCurrentStaff(null);
    setCurrentSession(null);
    setSelectedSectionId(null);
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
    fetchBootstrap();
  };

  const handleOpenSection = (sectionId: string) => {
    setSelectedSectionId(sectionId);
    setActiveTab('classes');
    setMobileMenuOpen(false);
  };

  const handleOpenClassLevel = (level: 'all' | ClassLevel) => {
    setSelectedClassLevel(level);
    setSelectedSectionId(null);
    setActiveTab('classes');
    setMobileMenuOpen(false);
  };

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedSectionId(null);
    if (tab === 'classes') {
      setSelectedClassLevel('all');
    }
    setMobileMenuOpen(false);
  };

  if (!currentStaff || !currentSession) {
    return (
      <PortalAuthScreen
        schoolName={bootstrap.schoolName}
        location={bootstrap.location}
        requirePasswordForTeachers={bootstrap.requirePasswordForTeachers}
        onlineUsers={bootstrap.onlineUsers}
        onAuthenticated={handleAuthenticated}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  const isAdminUser = currentStaff.id === 'principal-1' && currentStaff.role === 'principal';

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classes', label: 'Classes', icon: BookOpen },
    { id: 'results', label: 'Results', icon: Award },
    { id: 'teacher-room', label: 'Teacher Room', icon: MessageSquare },
    { id: 'settings', label: 'Change Password', icon: KeyRound },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#111C16]">
      <header className="sticky top-0 z-30 border-b border-[#DCE4DF] bg-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left"
          >
            <SchoolLogo
              sizeClass="h-10 w-10 sm:h-11 sm:w-11"
              alt="GCMHS Shangla Official Logo"
            />
            <span className="font-display text-base font-bold tracking-tight text-[#0D5C3A]">
              GCMHS Shangla
            </span>
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative whitespace-nowrap py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? item.id === 'teacher-room'
                        ? 'text-[#5C2233]'
                        : 'text-[#0D5C3A]'
                      : 'text-[#52635A] hover:text-[#111C16]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className={`absolute inset-x-0 bottom-[-17px] h-0.5 ${
                        item.id === 'teacher-room' ? 'bg-[#5C2233]' : 'bg-[#0D5C3A]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0D5C3A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B4D30] sm:inline-flex"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Change Password
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE4DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#111C16] transition-colors hover:bg-[#F4F7F5] sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5 text-[#52635A]" />
              Logout
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE4DF] bg-white text-[#111C16] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#DCE4DF] bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold ${
                      isActive
                        ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                        : 'text-[#111C16] hover:bg-[#F4F7F5]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex h-11 items-center gap-2.5 rounded-lg border border-[#DCE4DF] px-3 text-sm font-semibold text-[#991B1B]"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="border-b border-[#D2E2D8] bg-[#0D5C3A] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="font-medium tabular-nums">
            {currentSession.name} is Online — Login Time:{' '}
            {formatPakistanTime(currentSession.loginAtIso) || currentSession.loginTimeDisplay} PKT
          </div>
          <div className="font-mono text-white/90 tabular-nums">
            Pakistan Time: {livePktTime} PKT · {bootstrap.onlineUsers.length} active
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            currentStaff={currentStaff}
            summary={bootstrap.summary}
            onlineUsers={bootstrap.onlineUsers}
            loginHistory={bootstrap.loginHistory}
            sections={bootstrap.sections}
            broadcastLogs={bootstrap.broadcastLogs}
            onOpenSection={handleOpenSection}
            onOpenClassLevel={handleOpenClassLevel}
            onNavigateTab={handleNavigate}
          />
        )}

        {activeTab === 'classes' && !selectedSectionId && (
          <ClassesView
            currentStaff={currentStaff}
            sections={bootstrap.sections}
            selectedLevel={selectedClassLevel}
            onSelectLevel={setSelectedClassLevel}
            onOpenSection={handleOpenSection}
            onDataChanged={fetchBootstrap}
          />
        )}

        {activeTab === 'classes' && selectedSectionId && (
          <SectionDetailView
            schoolName={bootstrap.schoolName}
            sectionId={selectedSectionId}
            todayDate={bootstrap.todayDate}
            currentStaff={currentStaff}
            allStaff={bootstrap.staff}
            onBack={() => setSelectedSectionId(null)}
            onDataChanged={fetchBootstrap}
          />
        )}

        {activeTab === 'results' && (
          <ResultsBoardView
            currentStaff={currentStaff}
            sections={bootstrap.sections}
            todayDate={bootstrap.todayDate}
            onOpenSection={handleOpenSection}
          />
        )}

        {activeTab === 'teacher-room' && (
          <TeacherRoomView
            currentStaff={currentStaff}
            staff={bootstrap.staff}
            onlineUsers={bootstrap.onlineUsers}
            extraContacts={bootstrap.extraContacts}
            messages={bootstrap.teacherRoomMessages}
            todayDate={bootstrap.todayDate}
            onDataChanged={fetchBootstrap}
          />
        )}

        {activeTab === 'settings' && (
          <PrincipalSettingsView
            currentStaff={currentStaff}
            staff={bootstrap.staff}
            sections={bootstrap.sections}
            passwordUpdatedAt={bootstrap.passwordUpdatedAt}
            requirePasswordForTeachers={bootstrap.requirePasswordForTeachers}
            loginHistory={bootstrap.loginHistory}
            onDataChanged={fetchBootstrap}
            onLogout={handleLogout}
            onCurrentStaffUpdated={(updated) => {
              setCurrentStaff(updated);
              setCurrentSession((prev) =>
                prev ? { ...prev, name: updated.name } : prev,
              );
            }}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#DCE4DF] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-[#52635A] sm:px-6 lg:px-8">
          <div>
            {bootstrap.schoolName} — {bootstrap.location}
          </div>
          <div>Official Faculty & Administration Portal</div>
        </div>
      </footer>
    </div>
  );
}
