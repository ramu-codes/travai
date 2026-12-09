/**
 * File: src/App.jsx
 * Purpose: Defines all public, authentication and protected client routes.
 * Used by: main.jsx inside BrowserRouter.
 * Performance: Page modules are lazy-loaded for route-based code splitting.
 */
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/routes/ProtectedRoute';
import AdminRoute from './components/routes/AdminRoute';

const Home = lazy(() => import('./pages/Home'));
const Explore = lazy(() => import('./pages/Explore'));
const Blogs = lazy(() => import('./pages/Blogs'));
const BlogDetails = lazy(() => import('./pages/BlogDetails'));
const DestinationDetails = lazy(() => import('./pages/DestinationDetails'));
const AIPlanner = lazy(() => import('./pages/AIPlanner'));
const TripResults = lazy(() => import('./pages/TripResults'));
const MyTrips = lazy(() => import('./pages/MyTrips'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const About = lazy(() => import('./pages/About'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminDemo = lazy(() => import('./pages/AdminDemo'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return <Suspense fallback={<div className="page-loading" aria-live="polite">Opening TravAI…</div>}>
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="blogs" element={<Blogs />} />
        <Route path="blogs/:slug" element={<BlogDetails />} />
        <Route path="destinations/:slug" element={<DestinationDetails />} />
        <Route path="planner" element={<AIPlanner />} />
        <Route path="planner/results" element={<TripResults />} />
        <Route path="trips" element={<ProtectedRoute><MyTrips /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="about" element={<About />} />
        <Route path="admin" element={<AdminRoute><Admin /></AdminRoute>} />
        <Route path="admin/demo" element={<AdminDemo />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
    </Routes>
  </Suspense>;
}
