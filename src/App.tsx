import { useState } from 'react';
import { StudentPortalView } from './components/StudentPortalView';
import { TeacherPortalRoom } from './components/TeacherPortalRoom';
import { UnifiedLoginScreen, type LoginRole } from './components/UnifiedLoginScreen';

const SESSION_ROLE_KEY = 'gcmhs_active_role_v1';

function readInitialRole(): LoginRole | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_ROLE_KEY);
    if (raw === 'student' || raw === 'teacher') return raw;
  } catch {
    // ignore session storage errors
  }
  return null;
}

export function App() {
  const [role, setRole] = useState<LoginRole | null>(readInitialRole);

  const handleLoginSuccess = (nextRole: LoginRole) => {
    setRole(nextRole);
    try {
      window.sessionStorage.setItem(SESSION_ROLE_KEY, nextRole);
    } catch {
      // ignore session storage errors
    }
  };

  const handleLogout = () => {
    setRole(null);
    try {
      window.sessionStorage.removeItem(SESSION_ROLE_KEY);
    } catch {
      // ignore session storage errors
    }
  };

  if (role === 'student') {
    return <StudentPortalView onLogout={handleLogout} />;
  }

  if (role === 'teacher') {
    return <TeacherPortalRoom onLogout={handleLogout} />;
  }

  return <UnifiedLoginScreen onLoginSuccess={handleLoginSuccess} />;
}

export default App;
