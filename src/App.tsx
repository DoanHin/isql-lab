import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { PageLoading } from './ui/kit';
import Login from './pages/Login';
import StudentLayout from './student/StudentLayout';
import AdminLayout from './admin/AdminLayout';

const Home = lazy(() => import('./student/Home'));
const PracticeHub = lazy(() => import('./student/PracticeHub'));
const PracticeQuiz = lazy(() => import('./student/PracticeQuiz'));
const SqlSets = lazy(() => import('./student/SqlSets'));
const SqlWorkspace = lazy(() => import('./student/SqlWorkspace'));
const Exams = lazy(() => import('./student/Exams'));
const ExamRoom = lazy(() => import('./student/ExamRoom'));
const ExamReview = lazy(() => import('./student/ExamReview'));
const DatabaseView = lazy(() => import('./student/DatabaseView'));
const Results = lazy(() => import('./student/Results'));
const Account = lazy(() => import('./student/Account'));

const Dashboard = lazy(() => import('./admin/Dashboard'));
const Students = lazy(() => import('./admin/Students'));
const Questions = lazy(() => import('./admin/Questions'));
const DbSets = lazy(() => import('./admin/DbSets'));
const DbSetEdit = lazy(() => import('./admin/DbSetEdit'));
const ExamList = lazy(() => import('./admin/ExamList'));
const ExamEdit = lazy(() => import('./admin/ExamEdit'));
const Monitor = lazy(() => import('./admin/Monitor'));
const AdminResults = lazy(() => import('./admin/AdminResults'));
const PracticeStats = lazy(() => import('./admin/PracticeStats'));
const Logs = lazy(() => import('./admin/Logs'));
const Settings = lazy(() => import('./admin/Settings'));

function Guard({ role, children }: { role: 'student' | 'admin' | 'any'; children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoading />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (role === 'admin' && user.role !== 'admin') return <Navigate to="/app" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/login" element={loading ? <PageLoading /> : user ? <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace /> : <Login />} />
        <Route path="/exam/:id" element={<Guard role="any"><ExamRoom /></Guard>} />
        <Route path="/app" element={<Guard role="any"><StudentLayout /></Guard>}>
          <Route index element={<Home />} />
          <Route path="practice" element={<PracticeHub />} />
          <Route path="practice/mcq" element={<PracticeQuiz kind="mcq" />} />
          <Route path="practice/tf" element={<PracticeQuiz kind="tf" />} />
          <Route path="practice/sql" element={<SqlSets mode="practice" />} />
          <Route path="practice/sql/:id" element={<SqlWorkspace />} />
          <Route path="exams" element={<Exams />} />
          <Route path="exams/review/:id" element={<ExamReview />} />
          <Route path="databases" element={<SqlSets mode="browse" />} />
          <Route path="databases/:id" element={<DatabaseView />} />
          <Route path="results" element={<Results />} />
          <Route path="account" element={<Account />} />
        </Route>
        <Route path="/admin" element={<Guard role="admin"><AdminLayout /></Guard>}>
          <Route index element={<Dashboard />} />
          <Route path="approvals" element={<Students mode="approvals" />} />
          <Route path="students" element={<Students mode="all" />} />
          <Route path="questions" element={<Questions />} />
          <Route path="databases" element={<DbSets />} />
          <Route path="databases/:id" element={<DbSetEdit />} />
          <Route path="exams" element={<ExamList />} />
          <Route path="exams/:id" element={<ExamEdit />} />
          <Route path="monitor" element={<Monitor />} />
          <Route path="results" element={<AdminResults />} />
          <Route path="practice" element={<PracticeStats />} />
          <Route path="logs" element={<Logs />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to={user ? (user.role === 'admin' ? '/admin' : '/app') : '/login'} replace />} />
      </Routes>
    </Suspense>
  );
}
