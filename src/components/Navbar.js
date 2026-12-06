import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom"; // Import useNavigate
import { Search, Settings, Menu } from "lucide-react"; // Importing Menu icon
import Modal from "./Modal"; // Import the Modal component
import "./Navbar.css";

function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // State for menu toggle

  // State for modal visibility
  const [isSignInOpen, setSignInOpen] = useState(false);
  const [isSignUpOpen, setSignUpOpen] = useState(false);

  const navigate = useNavigate(); // Initialize useNavigate

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Left section */}
        <div className="navbar-left">
        
        <img className="navbar-logo" src="/Images/logo.png.png" alt="QRS Logo"/>

          {/* Hamburger menu toggle */}
          <button
            className="navbar-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu />
          </button>

          {/* Links */}
          <div className={`navbar-links ${isMobileMenuOpen ? "active" : ""}`}>
            <Link to="/home" className="navbar-link">
              Home
            </Link>
            <Link to="/about" className="navbar-link">
              About
            </Link>
            <Link to="/contact" className="navbar-link">
              Contact
            </Link>
          </div>
        </div>

       {/* Center section - Search bar */}
       <div className="navbar-search">
          <div className="search-input-container">
            <input
              type="text"
              placeholder="Services at your doorstep"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search className="search-icon" />
            <button className="settings-btn">
              <Settings className="settings-icon" />
            </button>
          </div>
        </div>

        {/* Left section - Search bar */}
        <div className="navbar-right">
          {/* Updated Log In Button */}
          <button className="navbar-btn" onClick={() => navigate("/login")}>
            Log In
          </button>

          
          <button
          className="navbar-btn navbar-signup-btn"
          onClick={() => navigate('/signup')} // Navigate to signup page
          >
          Sign Up
        </button>
        </div>
      </div>

      {/* Sign-In Modal */}
      <Modal isOpen={isSignInOpen} onClose={() => setSignInOpen(false)}>
        <h2>Sign In</h2>
        <form className="sign_inmod">
          <label>Email:</label>
          <input type="email" placeholder="Enter your email" />
          <br />
          <label>Password:</label>
          <input type="password" placeholder="Enter your password" />
          <br />
          <button id="sign-inmod" type="submit">Log In</button>
        </form>
      </Modal>

      {/* Sign-Up Modal */}
      <Modal isOpen={isSignUpOpen} onClose={() => setSignUpOpen(false)}>
        <h2>Sign Up</h2>
        <form id="sign-upmod">
          <label>Name:</label>
          <input type="text" placeholder="Enter your name" />
          <br />
          <label>Email:</label>
          <input type="email" placeholder="Enter your email" />
          <br />
          <label>Password:</label>
          <input type="password" placeholder="Create a password" />
          <br />
          <button type="submit">Sign Up</button>
        </form>
      </Modal>
    </nav>
  );
}

export default Navbar;
