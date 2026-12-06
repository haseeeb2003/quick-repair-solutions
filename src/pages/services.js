"use client"

import { useState, useEffect } from "react"
import { useNavigate } from 'react-router-dom';



const App = () => {
  // State for services data
  const [services, setServices] = useState([])
  const [filteredServices, setFilteredServices] = useState([])
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState("All")
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState("recommended")
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const navigate = useNavigate(); // Initialize useNavigate

  

  // Fetch services data (simulated)
  useEffect(() => {
    // This would be an API call in a real application
    const fetchedServices = [
      {
        id: 1,
        name: "Ahmed Ali",
        category: "Electrical",
        description: "Professional electrical services for your home and office",
        rating: 4.8,
        reviews: 458,
        price: 500,
        image: "./Images/electrician.jpg",
      },
      {
        id: 2,
        name: "Jabbar",
        category: "Plumbing",
        description: "Expert plumbing solutions for all your needs",
        rating: 4.6,
        reviews: 349,
        price: 500,
        image: "./Images/Plumber.jpg",
      },
      {
        id: 3,
        name: "Asif Ali",
        category: "Carpentry",
        description: "Custom woodworking and furniture repair",
        rating: 4.7,
        reviews: 287,
        price: 550,
        image: "./Images/carpenter.jpg",
      },
      {
        id: 4,
        name: "Shamsher",
        category: "Interior Design",
        description: "Transform your space with professional design services",
        rating: 4.9,
        reviews: 178,
        price: 750,
        image: "./Images/falseceiling.jpg",
      },
      {
        id: 5,
        name: "Ustad Wazeer",
        category: "HVAC",
        description: "Air conditioning repair and maintenance services",
        rating: 4.5,
        reviews: 265,
        price: 600,
        image: "./Images/AC.jpg",
      },
      {
        id: 6,
        name: "Muhammad Pannah",
        category: "Painting",
        description: "Professional painting services for interior and exterior",
        rating: 4.4,
        reviews: 192,
        price: 400,
        image: "./Images/painter.jpg",
      },
      {
        id: 7,
        name: "Muhammad Saleh",
        category: "Gardening",
        description: "Lawn care and garden maintenance services",
        rating: 4.3,
        reviews: 156,
        price: 350,
        image: "./Images/gardener.jpg",
      },
      {
        id: 8,
        name: "Safy Ahmed",
        category: "Cleaning",
        description: "Thorough home cleaning services",
        rating: 4.7,
        reviews: 321,
        price: 300,
        image: "./Images/housecleam.jpg",
      },
    ]

    // Extract unique categories
    const uniqueCategories = ["All", ...new Set(fetchedServices.map((service) => service.category))]

    setServices(fetchedServices)
    setFilteredServices(fetchedServices)
    setCategories(uniqueCategories)
  }, [])

  // Filter services based on category and search
  useEffect(() => {
    let result = [...services]

    // Filter by category
    if (activeCategory !== "All") {
      result = result.filter((service) => service.category === activeCategory)
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (service) =>
          service.name.toLowerCase().includes(query) ||
          service.description.toLowerCase().includes(query) ||
          service.category.toLowerCase().includes(query),
      )
    }

    // Sort results
    if (sortBy === "recommended") {
      result.sort((a, b) => b.rating - a.rating)
    } else if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price)
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price)
    } else if (sortBy === "reviews") {
      result.sort((a, b) => b.reviews - a.reviews)
    }

    setFilteredServices(result)
  }, [services, activeCategory, searchQuery, sortBy])

  // Handle search input
  const handleSearch = (e) => {
    setSearchQuery(e.target.value)
  }

  // Handle hero search form submission
  const handleHeroSearchSubmit = (e) => {
    e.preventDefault()
    // You would typically navigate to search results or filter
    console.log("Searching for:", searchQuery)
  }

  // Handle category change
  const handleCategoryChange = (category) => {
    setActiveCategory(category)
  }

  // Handle sort change
  const handleSortChange = (e) => {
    setSortBy(e.target.value)
  }

  // Toggle mobile menu
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  return (
    <div className="app">
     
      {/* Hero Section */}
      
        <div className="hero-content">
          <h1>
            Empowering Skilled Hands to Build Better Lives, One Service at a Time
          </h1>
          <form className="hero-search" onSubmit={handleHeroSearchSubmit}>
            <input type="text" placeholder="Try 'home maintenance'" value={searchQuery} onChange={handleSearch} />
            <button type="submit">Search</button>
          </form>
        </div>

      {/* Popular Services */}
      <section className="popular-services">
        <div className="section-container">
          <h2>Popular Services</h2>
          <div className="service-categories">
            {categories.slice(1, 6).map((category, index) => {
            // Find the first service in this category
           const categoryService = services.find(service => service.category === category);
             return (
              <div key={index} className="category-card" onClick={() => handleCategoryChange(category)}>
                <div className="category-image">
                  <img 
                      src={categoryService?.image || "/placeholder.svg"} 
                      alt={category} 
                  />
              </div>
              <h3>{category}</h3>
        </div>
        )
        })}
        </div>
        </div>
      </section>

      {/* All Services */}
      <section className="all-services" id="services">
        <div className="section-container">
          <h2>All Services</h2>

          {/* Filter and Sort */}
          <div className="filter-container">
            <div className="category-filters">
              {categories.map((category, index) => (
                <button
                  key={index}
                  className={`filter-button ${activeCategory === category ? "active" : ""}`}
                  onClick={() => handleCategoryChange(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="sort-container">
              <label>Sort by:</label>
              <select value={sortBy} onChange={handleSortChange}>
                <option value="recommended">Recommended</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="reviews">Most Reviews</option>
              </select>
            </div>
          </div>

          {/* Service Results */}
          <div className="services-count">
            <span>{filteredServices.length} services available</span>
          </div>

          <div className="services-grid">
            {filteredServices.map((service) => (
              <div key={service.id} className="service-card">
                <div className="service-image">
                  <img src={service.image || "/placeholder.svg"} alt={service.name} />
                </div>
                <div className="service-details">
                  <h4 id>{service.name}</h4>
                  <h3>{service.category}</h3>
                  
                  <div className="service-meta">
                    <div className="rating">
                      <div className="stars">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={`star ${i < Math.floor(service.rating) ? "filled" : ""}`}>
                            ★
                          </span>
                        ))}
                      </div>
                      <span className="rating-value">{service.rating}</span>
                      <span className="reviews-count">({service.reviews})</span>
                    </div>
                    <div className="price">
                      <span className="price-value">PKR {service.price}/hr</span>
                    </div>
                  </div>
                  <button  className="book-button" onClick={() => navigate("/bookingpage")}>Book Now</button>
                </div>
              </div>
            ))}
          </div>

          {filteredServices.length === 0 && (
            <div className="no-results">
              <h3>No services found</h3>
              <p>Try adjusting your search or filter criteria</p>
            </div>
          )}

          {filteredServices.length > 0 && (
            <div className="load-more">
              <button className="load-more-button">Load More</button>
            </div>
          )}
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

      {/* How It Works */}
      <section className="how-it-works" id="how-it-works">
        <div className="section-container">
          <h2>How It Works</h2>
          <div className="steps-container">
            <div className="step">
              <div className="step-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                  <line x1="9" y1="9" x2="9.01" y2="9"></line>
                  <line x1="15" y1="9" x2="15.01" y2="9"></line>
                </svg>
              </div>
              <h3>1. Discover</h3>
              <p>Browse through our wide range of professional services and find what you need.</p>
            </div>
            <div className="step">
              <div className="step-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <h3>2. Connect</h3>
              <p>Choose a service provider based on ratings, reviews, and pricing that fits your budget.</p>
            </div>
            <div className="step">
              <div className="step-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
              </div>
              <h3>3. Schedule</h3>
              <p>Book an appointment at a time that's convenient for you with our easy scheduling system.</p>
            </div>
            <div className="step">
              <div className="step-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <h3>4. Enjoy</h3>
              <p>Sit back and relax while our professionals take care of your needs with quality service.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="testimonials">
        <div className="section-container">
          <h2>What Our Customers Say</h2>
          <div className="testimonials-slider">
            <div className="testimonial">
              <div className="testimonial-content">
                <p>
                  "I needed an emergency plumber and found one within minutes. The service was excellent and the price
                  was reasonable. Highly recommend!"
                </p>
              </div>
              <div className="testimonial-author">
                <img src="/placeholder.svg?height=50&width=50" alt="Customer" />
                <div className="author-info">
                  <h4>Sarah Johnson</h4>
                  <div className="rating">
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="testimonial">
              <div className="testimonial-content">
                <p>
                  "The carpenter I hired through this platform did an amazing job with my custom furniture.
                  Professional, on time, and skilled. Will use again!"
                </p>
              </div>
              <div className="testimonial-author">
                <img src="/placeholder.svg?height=50&width=50" alt="Customer" />
                <div className="author-info">
                  <h4>Michael Brown</h4>
                  <div className="rating">
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star">★</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="testimonial">
              <div className="testimonial-content">
                <p>
                  "Quick Repair Solutions made finding an electrician so easy. The booking process was smooth, and the
                  service provider was excellent. 5 stars!"
                </p>
              </div>
              <div className="testimonial-author">
                <img src="/placeholder.svg?height=50&width=50" alt="Customer" />
                <div className="author-info">
                  <h4>Emily Davis</h4>
                  <div className="rating">
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                    <span className="star filled">★</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="section-container">
          <div className="cta-content">
            <h2>Become a Service Provider</h2>
            <p>Join our platform and grow your business. Reach more customers and manage your bookings easily.</p>
            <button className="cta-button">Join as Provider</button>
          </div>
        </div>
      </section>

      

      <style jsx>{`
        /* Reset and Base Styles */
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        body {
          background-color: #f9fafb;
          color: #333;
          line-height: 1.6;
        }

        a {
          text-decoration: none;
          color: #333;
        }

        button {
          cursor: pointer;
          border: none;
          outline: none;
        }

        ul {
          list-style: none;
        }

        img {
          max-width: 100%;
          height: auto;
        }

        /* Layout */
        .app {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }

        .section-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 20px;
        }

        
        /* Hero Section */
        .hero {
          background-image: linear-gradient(rgba(0, 0, 0, 0.74), rgba(0, 0, 0, 0.72)), url('/placeholder.svg?height=600&width=1200');
          background-size: cover;
          background-position: center;
          color: white;
          padding: 80px 20px;
          text-align: center;
        }

        .hero-content {
          max-width: 1200px;
          margin: 20px auto;
          min-height: 500px;
          display:flex;
          justify-content: center;
          align-items: center;
          row-gap: 20px;
        }

        .hero h1 {
          font-size: 36px;
          font-weight: 700;
          margin-bottom: 24px;
          line-height: 1.2;
        }

        .hero h1 span {
          color: #3b82f6;
        }

        .hero-search {
          display: flex;
          align-items: center;
          background-color: white;
          border-radius: 8px;
          padding: 6px;
          max-width: 600px;
          margin: 0 auto;
        }

        .search-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 12px;
          color: #6b7280;
        }

        .hero-search input {
          flex: 1;
          border: none;
          padding: 12px;
          font-size: 16px;
          outline: none;
        }

        .hero-search button {
          background-color: #2e3142;
          color: white;
          padding: 12px 24px;
          border-radius: 6px;
          font-size: 16px;
          font-weight: 500;
          transition: background-color 0.3s;
        }

        .hero-search button:hover {
          background-color: #1d4ed8;
        }

        /* Popular Services */
        .popular-services {
          padding: 60px 0;
        }

        .popular-services h2 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 30px;
          text-align: center;
        }

        .service-categories {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 20px;
        }

        .category-card {
          background-color: white;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
          transition: transform 0.3s, box-shadow 0.3s;
          cursor: pointer;
        }

        .category-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
        }

        .category-image {
          height: 150px;
          overflow: hidden;
        }

        .category-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s;
        }

        .category-card:hover .category-image img {
          transform: scale(1.05);
        }

        .category-card h3 {
          padding: 16px;
          font-size: 18px;
          font-weight: 600;
          text-align: center;
        }

        /* All Services Section */
        .all-services {
          padding: 60px 0;
          background-color: #fff;
        }

        .all-services h2 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 30px;
          text-align: center;
        }

          .filter-container {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            flex-wrap: wrap;
            gap: 20px;
          }

        .category-filters {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .filter-button {
          padding: 8px 16px;
          background-color: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          transition: all 0.3s;
        }

        .filter-button:hover {
          background-color: #f9fafb;
        }

        .filter-button.active {
          background-color: #2e3142;
          color: white;
          border-color: #2e3142;
        }

        .sort-container {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .sort-container label {
          font-size: 14px;
          font-weight: 500;
        }

        .sort-container select {
          padding: 8px 16px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background-color: white;
          font-size: 14px;
          outline: none;
        }

        .services-count {
          margin-bottom: 20px;
          font-size: 14px;
          color: #6b7280;
        }

        .services-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 30px;
        }

        .service-card {
          background-color: white;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid rgba(46, 49, 66, 0.57);
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
          transition: transform 0.3s, box-shadow 0.3s;
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .service-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
        }

            .service-image {
          height: 200px;
          overflow: hidden;
          flex-shrink: 0;
        }

        .service-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s;
        }

        .service-card:hover .service-image img {
          transform: scale(1.05);
        }

        .service-details {
          padding: 20px;
          display: flex;
          flex-direction: column;
          flex-grow: 1;
        }

        .service-details h3 {
          font-size: 24px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        

        .service-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .rating {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .stars {
          display: flex;
          color: #d1d5db;
        }

        .star.filled {
          color: #f59e0b;
        }

        .rating-value {
          font-weight: 600;
          font-size: 14px;
        }

        .reviews-count {
          color: #6b7280;
          font-size: 14px;
        }

        .price-value {
          font-weight: 600;
          font-size: 16px;
          color: #2e3142;
        }

          .book-button {
            width: 100%;
            padding: 12px;
            background-color: #2e3142;
            color: white;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 500;
            transition: background-color 0.3s;
            margin-top: auto;
          }

        .book-button:hover {
          background-color: #1d4ed8;
        }

        .no-results {
          text-align: center;
          padding: 40px 0;
        }

        .no-results h3 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .no-results p {
          color: #6b7280;
        }

        .load-more {
          text-align: center;
          margin-top: 40px;
        }

        .load-more-button {
          padding: 10px 24px;
          background-color: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 500;
          transition: all 0.3s;
        }

        .load-more-button:hover {
          background-color: #f9fafb;
        }

        /* How It Works */
        .how-it-works {
          padding: 60px 0;
          background-color: white;
        }

        .how-it-works h2 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 40px;
          text-align: center;
        }

        .steps-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 30px;
        }

        .step {
          text-align: center;
          padding: 20px;
        }

        .step-icon {
          margin: 0 auto 20px;
          width: 80px;
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: #ebf5ff;
          border-radius: 50%;
          color: #2e3142;
        }

        .step h3 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .step p {
          color: #6b7280;
          font-size: 16px;
        }

        /* Testimonials */
        .testimonials {
          padding: 60px 0;
          background-color: #fff;
        }

        .testimonials h2 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 40px;
          text-align: center;
        }

        .testimonials-slider {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 30px;
        }

        .testimonial {
          background-color: #2e3142;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
        }

        .testimonial-content {
          margin-bottom: 20px;
        }

        .testimonial-content p {
          font-size: 16px;
          line-height: 1.6;
          color: #fff;
          font-style: italic;
        }

        .testimonial-author {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .testimonial-author img {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          object-fit: cover;
        }

        .author-info h4 {
          font-size: 16px;
          font-weight: 600;
          color:white;
        }

        /* CTA Section */
        .cta-section {
          padding: 80px 0;
          background-color: #2e3142;
          color: white;
        }

        .cta-content {
          text-align: center;
          max-width: 700px;
          margin: 0 auto;
        }

        .cta-content h2 {
          font-size: 32px;
          font-weight: 700;
          margin-bottom: 16px;
        }

        .cta-content p {
          font-size: 18px;
          margin-bottom: 24px;
          opacity: 0.9;
        }

        .cta-button {
          padding: 12px 32px;
          background-color: white;
          color: #2e3142;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          transition: all 0.3s;
        }

        .cta-button:hover {
          background-color: #f9fafb;
          transform: translateY(-2px);
        }

        

        /* Responsive Styles */
        @media (max-width: 1024px) {
          .hero h1 {
            font-size: 32px;
          }
        }

        @media (max-width: 768px) {
          .nav-links {
            display: none;
          }

          .menu-toggle {
            display: block;
          }

          .mobile-menu.open {
            display: flex;
          }

          .search-container {
            width: 200px;
          }

          .hero {
            padding: 60px 20px;
          }

          .hero h1 {
            font-size: 28px;
          }

          .filter-container {
            flex-direction: column;
            align-items: flex-start;
          }
           .services-grid {
            grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
            gap: 20px;
          }

          .sort-container {
            width: 100%;
          }

          .sort-container select {
            flex: 1;
          }

          .footer-bottom {
            flex-direction: column;
            gap: 20px;
            text-align: center;
          }
        }

        @media (max-width: 480px) {
          .header-container {
            padding: 15px 10px;
          }

          .logo h1 {
            display: none;
          }

          .search-container {
            width: 150px;
          }

          .hero h1 {
            font-size: 24px;
          }

          .hero-search {
            flex-direction: column;
            background-color: transparent;
            padding: 0;
          }

          .hero-search input {
            width: 100%;
            border-radius: 8px;
            margin-bottom: 10px;
          }

          .hero-search button {
            width: 100%;
          }

          .service-categories {
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          }

          .services-grid {
            grid-template-columns: 1fr;
          }

          .steps-container {
            grid-template-columns: 1fr;
          }

          .testimonials-slider {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}

export default App;