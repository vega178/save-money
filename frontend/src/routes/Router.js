import React, { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import Loadable from '../layouts/full/shared/loadable/Loadable';

/* ***Layouts**** */
const FullLayout = Loadable(lazy(() => import('../layouts/full/FullLayout')));
const BlankLayout = Loadable(lazy(() => import('../layouts/blank/BlankLayout')));

/* ****Pages***** */
const Dashboard = Loadable(lazy(() => import('../views/dashboard/Dashboard')))
const Error = Loadable(lazy(() => import('../views/authentication/Error')));
const Register = Loadable(lazy(() => import('../views/authentication/Register')));
const Login = Loadable(lazy(() => import('../views/authentication/Login')));
const Goals = Loadable(lazy(() => import('../views/goals/GoalsPage')))
const Bills = Loadable(lazy(() => import('../views/savingMoney/BillsPage')))
const BirthDayCalendar = Loadable(lazy(() => import('../views/birthDayCalendar/BirthDayCalendarPage')))
const Landing = Loadable(lazy(() => import('../views/landing/LandingPage')));

const Router = [
  // Public landing page, outside the app layout.
  { path: '/', element: <Landing /> },
  {
    // Pathless layout route: the app pages share the sidebar and header.
    element: <FullLayout />,
    children: [
      { path: '/dashboard', element: <Dashboard /> },
      { path: '/goals', element: <Goals /> },
      { path: '/bills', element: <Bills /> },
      { path: '/birthdays', element: <BirthDayCalendar /> },
    ],
  },
  {
    path: '/auth',
    element: <BlankLayout />,
    children: [
      { path: '404', element: <Error /> },
      { path: '/auth/register', element: <Register /> },
      { path: '/auth/login', element: <Login /> },
      { path: '*', element: <Navigate to="/auth/404" /> },
    ],
  },
  { path: '*', element: <Navigate to="/auth/404" /> },
];

export default Router;
