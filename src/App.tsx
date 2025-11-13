import { useState, useEffect } from 'react';
import IntroPage from './components/IntroPage';
import TestPage from './components/TestPage';
import ResultPage from './components/ResultPage';
import InvalidLinkPage from './components/InvalidLinkPage';
import AdminLoginPage from './components/AdminLoginPage';
import AdminDashboard from './components/AdminDashboard';
import { PageType } from './types';
import { supabase } from './lib/supabase';

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [sessionValid, setSessionValid] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentPage, setCurrentPage] = useState<PageType>('intro');
  const [answers, setAnswers] = useState<number[]>([]);

  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/admin') {
      setIsAdminRoute(true);
      const adminAuth = localStorage.getItem('admin_authenticated');
      setIsAdminAuthenticated(adminAuth === 'true');
    } else {
      validateSession();
    }
  }, []);

  const handleAdminLogin = () => {
    setIsAdminAuthenticated(true);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_authenticated');
    setIsAdminAuthenticated(false);
  };

  const validateSession = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const accessCode = urlParams.get('code');

    const storedCode = localStorage.getItem('access_code');
    const storedFirstAccess = localStorage.getItem('first_access_at');

    if (storedCode && storedFirstAccess) {
      const firstAccessTime = new Date(storedFirstAccess).getTime();
      const now = Date.now();
      const hoursPassed = (now - firstAccessTime) / (1000 * 60 * 60);

      if (hoursPassed <= 24) {
        setSessionValid(true);
        return;
      } else {
        localStorage.removeItem('access_code');
        localStorage.removeItem('first_access_at');
      }
    }

    if (!accessCode) {
      setErrorMessage('无效的访问链接，请使用专属链接访问测评。');
      setSessionValid(false);
      return;
    }

    try {
      const { data: codeData, error: queryError } = await supabase
        .from('access_codes')
        .select('*')
        .eq('code', accessCode.trim())
        .maybeSingle();

      if (queryError) {
        setErrorMessage('验证失败，请检查网络连接后重试。');
        setSessionValid(false);
        return;
      }

      if (!codeData) {
        setErrorMessage('访问码无效，请联系获取有效链接。');
        setSessionValid(false);
        return;
      }

      if (codeData.activated_at) {
        const firstAccessTime = new Date(codeData.activated_at).getTime();
        const now = Date.now();
        const hoursPassed = (now - firstAccessTime) / (1000 * 60 * 60);

        if (hoursPassed > 24) {
          setErrorMessage('此链接已过期（超过24小时），请联系获取新链接。');
          setSessionValid(false);
          return;
        }

        localStorage.setItem('access_code', accessCode.trim());
        localStorage.setItem('first_access_at', codeData.activated_at);
        setSessionValid(true);
        return;
      }

      const { error: updateError } = await supabase
        .from('access_codes')
        .update({
          activated_at: new Date().toISOString(),
          is_active: true
        })
        .eq('code', accessCode.trim());

      if (updateError) {
        setErrorMessage('激活链接失败，请稍后重试。');
        setSessionValid(false);
        return;
      }

      const now = new Date().toISOString();
      localStorage.setItem('access_code', accessCode.trim());
      localStorage.setItem('first_access_at', now);
      setSessionValid(true);
    } catch (err) {
      console.error('验证访问码时出错:', err);
      setErrorMessage('系统错误，请稍后重试。');
      setSessionValid(false);
    }
  };

  const handleStartTest = () => {
    setCurrentPage('test');
    setAnswers([]);
  };

  const handleComplete = (completedAnswers: number[]) => {
    setAnswers(completedAnswers);
    setCurrentPage('result');
  };

  if (isAdminRoute) {
    if (!isAdminAuthenticated) {
      return <AdminLoginPage onLogin={handleAdminLogin} />;
    }
    return <AdminDashboard onLogout={handleAdminLogout} />;
  }

  if (sessionValid === null) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-neutral-100 flex items-center justify-center">
        <div className="text-neutral-600">加载中...</div>
      </div>
    );
  }

  if (!sessionValid) {
    return <InvalidLinkPage message={errorMessage} />;
  }

  return (
    <>
      {currentPage === 'intro' && (
        <IntroPage onStart={handleStartTest} />
      )}
      {currentPage === 'test' && (
        <TestPage onComplete={handleComplete} />
      )}
      {currentPage === 'result' && (
        <ResultPage answers={answers} />
      )}
    </>
  );
}

export default App;
