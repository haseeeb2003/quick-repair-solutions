import React, { useState } from 'react';
import { AlignCenter, Icon, Search, Settings } from 'lucide-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './home.css';
// Services data for the slider
const services = [
  { title: "Electrician", image: "/images/Electrician.jpg", color: "emerald" },
  { title: "Plumber", image: "/images/Plumber.jpg", color: "orange" },
  { title: "Carpenter", image: "/images/carpenter.jpg", color: "green" },
  { title: "Interior Design", image: "/images/design.jpg", color: "purple" },
  { title: "AC Repair", image: "/images/AC.jpg", color: "olive" },
  { title: "Electronics Repair", image: "/images/electronics.jpg", color: "brown" },
  { title: "False Ceiling Design", image: "/images/falseceiling.jpg", color: "pink" }
];

// Service cards data
const servicesData = [
  {
    id: 1,
    category: 'SKILLS',
    title: 'Experienced Plumber For Repairs, Leaks, And Installations',
    rating: 4.8,
    hours: '1.5 hours',
    price: 'RS 1000',
    author: 'Jon Yoshiaki',
    image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=500&auto=format'
  },
  {
    id: 2,
    category: 'SKILLS',
    title: 'Licensed Electrician: Wiring, Repairs, And Upgrades',
    rating: 4.7,
    hours: '2.5 hours',
    price: 'RS 1000',
    author: 'Rita Claire',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format'
  },
  {
    id: 3,
    category: 'SKILLS',
    title: 'AC Repair',
    rating: 4.7,
    hours: '2.5 hours',
    price: 'RS 1000',
    author: 'Rita Claire',
    image: '/Images/AC.jpg'
  },
  {
    id: 4,
    category: 'SKILLS',
    title: 'Carpenter',
    rating: 4.7,
    hours: '2.5 hours',
    price: 'RS 1000',
    author: 'Rita Claire',
    image: '/Images/carpenter.jpg'
  },
  {
    id: 5,
    category: 'SKILLS',
    title: 'Interior Designing for home',
    rating: 4.7,
    hours: '2.5 hours',
    price: 'RS 1000',
    author: 'Rita Claire',
    image: '/Images/design.jpg'
  },
  {
    id: 6,
    category: 'SKILLS',
    title: 'TV, Washing Machine, Radio Repair',
    rating: 4.7,
    hours: '2.5 hours',
    price: 'RS 1000',
    author: 'Rita Claire',
    image: '/Images/electronics.jpg'
  }
];

// ServiceCard Component
function ServiceCard({ category, title, rating, hours, price, author, image }) {
  return (
    <div className="service-card">
      <div className="service-image">
        <img src={image} alt={title} />
      </div>
      <div className="service-content">
        <span className="category">{category}</span>
        <h3 className="title">{title}</h3>
        <div className="service-meta">
          <div className="rating">
            <span className="star">★</span>
            <span>{rating}</span>
          </div>
          <div className="time">
            <span className="clock">⏰</span>
            <span>{hours}</span>
          </div>
        </div>
        <div className="service-footer">
          <span className="author">by {author}</span>
          <span className="price">{price}</span>
        </div>
      </div>
    </div>
  );
}

function ServicesSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToNext = () => {
    if (currentIndex < services.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <section className="services-slider-container">
      <h2 className="services-title">Popular Services</h2>
      <div className="carousel">
        <div
          className="carousel-content"
          style={{ transform: `translateX(-${currentIndex * 220}px)` }}
        >
          {services.map((service, index) => (
            <div key={index} className="carousel-item">
              <div className={`card ${service.color}-bg`}>
                <div className="card-content">
                  <h4 className="card-title">{service.title}</h4>
                  <div className="card-image">
                    <img src={service.image} alt={service.title} className="image" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button className="carousel-prev" onClick={goToPrevious}>
          <ChevronLeft className="carousel-icon" />
        </button>
        <button className="carousel-next" onClick={goToNext}>
          <ChevronRight className="carousel-icon" />
        </button>
      </div>
    </section>
  );
}

function Home() {
  return (
    <div className="hero-container">
      <div className="hero-content">
        <h1 className="hero-heading">
         Empowering Skilled Hands to Build Better Lives, One Service at a Time
        </h1>
        <div className="hero-search">
          <div className="search-input-container">
            <input
              type="text"
              placeholder="Try 'two souls intertwining'"
              className="hero-search-input"
            />
            <Search className="hero-search-icon" />
            <button className="hero-settings-btn">
              <Settings className="hero-settings-icon" />
            </button>
          </div>

          {/* <div className="trusted-section">
              <p>Trusted by:</p>
              <div className="trusted-logos" >
                {['Meta', 'Google', 'Netflix', 'P&G', 'PayPal', 'Payoneer'].map((company) => (
                  <span key={company} className="trusted-logo">{company}</span>
                ))}
              </div>
            </div> */}
        </div>
        
      </div>

      <ServicesSlider />

      {/* New Services Section */}
      <section className="services-section" style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <h2 className="services-title">Quick & Quality Services</h2>
        
        <div className="services-categories">
          <button className="category-btn active">All Services</button>
          <button className="category-btn">Plumbing</button>
          <button className="category-btn">Electrician</button>
          <button className="category-btn">Carpenter</button>
          <button className="category-btn">Ac Repair</button>
          <button className="category-btn">Decorators</button>
          <button className="category-btn">Video & Photography</button>
          <button className="category-btn">Technicians</button>
        </div>

        <div className="services-grid">
          {servicesData.map(service => (
            <ServiceCard key={service.id} {...service} />
          ))}
        </div>

        <button className="view-all-btn">View All Service</button>
      </section>
      <section className="our-mission">
        <div className="mission-container">
          <div className="mission-content">
            <span className="subtitle">Our Mission</span>
            <h2>Empowering Skilled Hands to Build Better Lives.</h2>
            <p className="mission-description">
              We aim to uplift hardworking individuals by transforming their skills into sustainable careers. Through our platform, laborers can showcase their expertise, connect with nearby clients, and earn more with dignity. Quick Repair Solutions helps bridge the gap between talent and opportunity in a growing digital economy.
            </p>
            <button className="services-button">Our Services</button>
          </div>
          <div className="mission-image">
            <img 
              src="/images/hands.jpg" 
              alt="Team working together" 
              className="main-image" 
            />
            <div className="color-block-hm"></div>
          </div>
        </div>
      </section>

      {/* Updated Services Container Section */}
<div className="services-container">
  <div className="services-content">
    {/* Left side - Header section */}
    <div className="services-header">
      <h1>Your Home, <br /> Your Schedule, <br /> Your Expert</h1>
      <p>Connect with trusted local professionals in minutes. From emergency repairs to home improvements, find verified experts ready to help when you need them most.</p>
      <button className="get-started-btn">Get started</button>
    </div>

    {/* Right side - Services grid with new class name */}
    <div className="services-icon-grid">
      <div className="service-box">
        <span className="service-icon-sr">🛠️</span>
        <h3>Emergency Plumbing</h3>
        <p>24/7 emergency plumbing services. Burst pipes, blocked drains, leaky faucets, and water heater repairs. Licensed plumbers available within 30 minutes.</p>
      </div>
      <div className="service-box">
        <span className="service-icon-sr">🪛</span>
        <h3>Certified Electricians</h3>
        <p>Safe, reliable electrical work by licensed professionals. Wiring, outlets, lighting installation, panel upgrades, and emergency electrical repair</p>
      </div>
      <div className="service-box">
        <span className="service-icon-sr">❄️</span>
        <h3>HVAC & Air Conditioning</h3>
        <p>Keep your home comfortable year-round. AC installation, repair, maintenance, heating systems, and indoor air quality solutions from certified technicians.</p>
      </div>
      <div className="service-box">
        <span className="service-icon-sr">🪚</span>
        <h3>Custom Carpentry</h3>
        <p>Expert woodworking and carpentry services. Custom furniture, built-ins, deck construction, trim work, and home renovations by skilled craftsmen.</p>
      </div>
      <div className="service-box">
        <span className="service-icon-sr">🪩</span>
        <h3>Interior Design</h3>
        <p>Transform your space with professional interior decorators. Color consultation, furniture arrangement, complete room makeovers, and staging services.</p>
      </div>
      <div className="service-box">
        <span className="service-icon-sr">⚙️</span>
        <h3>Technicians</h3>
        <p>Home technology solutions made simple. TV mounting, smart home setup, computer repair, WiFi installation, and electronic troubleshooting.</p>
      </div>
    </div>
  </div>
  <div className="image-gallery-hm">
        {[
          '/Images/design.jpg?auto=format&fit=crop&w=300',
          '/Images/falseceiling.jpg?auto=format&fit=crop&w=300',
          '/Images/electrician.jpg?auto=format&fit=crop&w=300',
          '/Images/plumber.jpg?auto=format&fit=crop&w=300'
        ].map((image, index) => (
          <div key={index} className="gallery-item">
            <img src={image} alt={`Service ${index + 1}`} />
            <div className="image-overlay">
              <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
            </div>
          </div>
        ))}
      </div>
    </div>

    
    

      

</div>

      
  );
}

export default Home;