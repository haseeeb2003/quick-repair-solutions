import React from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoggedInNavbar from './components/loggedinnavbar';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import Home from './pages/home';
import About from './pages/about';
import Contact from './pages/contact';
import Login from './pages/Loginpage';
import Signup from './pages/signup';
import Dashboard from './pages/dashboard';
import Services from './pages/services';
import ServiceProviderProfile from './pages/ServiceProviderProfile';
import NotAuthorized from './pages/NotAuthorized';
import ServiceBookingPage from './pages/bookingpage';

function AppContent() {
    const location = useLocation();
    const { user } = useAuth();
    const noHeaderFooterPaths = ['/login', '/signup','/dashboard'];
    const shouldShowHeaderFooter = !noHeaderFooterPaths.includes(location.pathname);
    const showNavbar = !noHeaderFooterPaths.includes(location.pathname); // Separate variable for navbar

    return (
        <div className="app-container">
            {showNavbar && (user ? <LoggedInNavbar /> : <Navbar />)} 
            <main>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Navigate to="/home" replace />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/not-authorized" element={<NotAuthorized />} />

                    {/* Previously Protected Routes - Now Direct Access */}
                    <Route path="/services" element={<Services />} />
                    <Route path="/bookingpage" element={<ServiceBookingPage />} />
                    <Route path="/provider/:id" element={<ServiceProviderProfile />} />
                    <Route path="/dashboard" element={<Dashboard />} />

                    {/* Fallback Route */}
                    <Route path="*" element={<Navigate to="/home" replace />} />
                </Routes>
            </main>
            {shouldShowHeaderFooter && <Footer />}
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;
