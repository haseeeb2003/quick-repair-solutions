import React, { useState } from "react";
import { Search, Bell, MessageSquare, Heart, Settings, Menu, X, ShoppingBag, LayoutDashboard, LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./lognav.css";

function LoggedInNavbar() {
    const [searchQuery, setSearchQuery] = useState("");
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <div className="navbar-container">
                {/* Left section */}
                <div className="navbar-left">
                    <Link to="/services" className="logo-link">
                        <img className="navbar-logo" src="/Images/logo.png.png" alt="QRS Logo" />
                    </Link>

                    {/* Mobile menu toggle */}
                    <button
                        className="navbar-toggle"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label="Toggle menu"
                    >
                        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>

                {/* Center section - Search bar */}
                <div className="navbar-search">
                    <div className="search-input-container">
                        <Search className="search-icon" size={18} />
                        <input
                            type="text"
                            placeholder="Services at your doorstep"
                            className="search-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <button className="settings-btn" aria-label="Search settings">
                            <Settings className="settings-icon" size={18} />
                        </button>
                    </div>
                </div>

                {/* Right section - Nav links and user area */}
                <div className="navbar-right">
                    {user ? (
                        <>
                            {/* Nav icons */}
                            <div className="navbar-icons">
                                <button className="icon-btn" aria-label="Notifications">
                                    <Bell size={20} />
                                </button>
                                <button className="icon-btn" aria-label="Messages">
                                    <MessageSquare size={20} />
                                </button>
                                <button className="icon-btn" aria-label="Favorites">
                                    <Heart size={20} />
                                </button>
                                <button className="icon-btn" aria-label="Orders">
                                    <ShoppingBag size={20} />
                                </button>
                                <Link to="/dashboard" className="icon-btn" aria-label="Dashboard">
                                    <LayoutDashboard size={20} />
                                </Link>
                                <button className="icon-btn" onClick={handleLogout} aria-label="Logout">
                                    <LogOut size={20} />
                                </button>
                            </div>

                            {/* User profile */}
                            <div className="user-profile">
                                <span className="greeting">Hello {user.fullName || user.email || 'User'}!</span>
                                <div className="avatar-container">
                                    <img src={user.avatar || '/default-avatar.jpg'} alt="User avatar" className="user-avatar" />
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="auth-buttons">
                            <button className="navbar-btn" onClick={() => navigate('/login')}>
                                Log In
                            </button>
                            <button className="navbar-btn navbar-signup-btn" onClick={() => navigate('/signup')}>
                                Sign Up
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile menu */}
            <div className={`mobile-menu ${isMobileMenuOpen ? "open" : ""}`}>
                <div className="mobile-menu-links">
                    <Link to="/services" className="mobile-menu-link">Services</Link>
                    <Link to="/dashboard" className="mobile-menu-link">Dashboard</Link>
                    <a href="#about" className="mobile-menu-link">About</a>
                    <a href="#contact" className="mobile-menu-link">Contact</a>
                </div>

                {user ? (
                    <div className="mobile-menu-user">
                        <div className="mobile-user-greeting">
                            <img src={user.avatar || '/default-avatar.jpg'} alt="User avatar" className="mobile-user-avatar" />
                            <span>Hello {user.fullName || user.email || 'User'}</span>
                        </div>
                        <div className="mobile-menu-icons">
                            <button className="mobile-icon-btn">
                                <Bell size={20} />
                                <span>Notifications</span>
                            </button>
                            <button className="mobile-icon-btn">
                                <MessageSquare size={20} />
                                <span>Messages</span>
                            </button>
                            <button className="mobile-icon-btn">
                                <Heart size={20} />
                                <span>Favorites</span>
                            </button>
                            <button className="mobile-icon-btn">
                                <ShoppingBag size={20} />
                                <span>Orders</span>
                            </button>
                            <Link to="/dashboard" className="mobile-icon-btn">
                                <LayoutDashboard size={20} />
                                <span>Dashboard</span>
                            </Link>
                            <button className="mobile-icon-btn" onClick={handleLogout}>
                                <LogOut size={20} />
                                <span>Logout</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="mobile-auth-buttons">
                        <button className="navbar-btn" onClick={() => navigate('/login')}>
                            Log In
                        </button>
                        <button className="navbar-btn navbar-signup-btn" onClick={() => navigate('/signup')}>
                            Sign Up
                        </button>
                    </div>
                )}
            </div>
        </nav>
    );
}

export default LoggedInNavbar;