"use client"

import { useState, useRef } from "react"
import { createRoot } from "react-dom/client"
import "./bookingstyle.css"

const ServiceBookingPage = () => {
  // State for booking form
  const [bookingDate, setBookingDate] = useState("")
  const [bookingTime, setBookingTime] = useState("")
  const [address, setAddress] = useState("")
  const [phone, setPhone] = useState("")
  const [notes, setNotes] = useState("")
  const [formSubmitted, setFormSubmitted] = useState(false)
  const [formError, setFormError] = useState("")

  // State for image gallery
  const [activeImage, setActiveImage] = useState(0)

  // State for reviews
  const [showAllReviews, setShowAllReviews] = useState(false)

  // Ref for booking section (for scroll to booking)
  const bookingFormRef = useRef(null)

  // Sample service data (would come from API in real app)
  const service = {
    id: 1,
    title: "Electrician for Home Wiring",
    category: "Electrical Services",
    price: 2500,
    extraCharges: [
      { name: "Additional wiring (per meter)", price: 150 },
      { name: "Circuit breaker installation", price: 800 },
      { name: "Emergency service (within 2 hours)", price: 1000 },
    ],
    description: `I provide professional electrical services for residential homes. This service includes:
    
    • Complete home wiring installation
    • Electrical panel upgrades
    • Circuit installation and repair
    • Outlet and switch installation
    • Lighting fixture installation
    • Safety inspections
    
    The service typically takes 4-6 hours depending on the size of your home and complexity of the job.
    
    What's NOT included:
    • Electrical appliance repair
    • Industrial or commercial wiring
    • Electrical permits (if required by your municipality)`,
    provider: {
      id: 101,
      name: "Ahmed Khan",
      profileImage: "./Images/fakeprofile.jpg",
      rating: 4.8,
      reviews: 127,
      memberSince: "June 2021",
      location: "Lahore",
      completedJobs: 215,
    },
    images: [
      "./Images/carpenter.jpg",
      "./Images/electrician.jpg",
      "./Images/Plumber.jpg",
      "./Images/AC.jpg",
    ],
    reviews: [
      {
        id: 1,
        user: "Farhan Ali",
        rating: 5,
        date: "2 weeks ago",
        comment:
          "Ahmed did an excellent job rewiring my entire home. He was punctual, professional, and very knowledgeable. The work was completed faster than I expected and everything works perfectly.",
      },
      {
        id: 2,
        user: "Ayesha Malik",
        rating: 4,
        date: "1 month ago",
        comment:
          "Very satisfied with the electrical work. Ahmed explained everything clearly and fixed all the issues we were having with our circuit breakers. Would recommend.",
      },
      {
        id: 3,
        user: "Imran Hussain",
        rating: 5,
        date: "2 months ago",
        comment:
          "Excellent service! Ahmed installed new lighting fixtures throughout my house and fixed some wiring issues. Very professional and reasonably priced.",
      },
      {
        id: 4,
        user: "Sana Khan",
        rating: 5,
        date: "3 months ago",
        comment:
          "Ahmed is very skilled and professional. He installed new outlets and fixed some electrical issues in my kitchen. Highly recommended!",
      },
      {
        id: 5,
        user: "Zain Ahmed",
        rating: 4,
        date: "3 months ago",
        comment:
          "Good work on upgrading our electrical panel. Everything was done according to safety standards and he cleaned up afterward.",
      },
    ],
    availableTimeSlots: ["09:00 AM - 11:00 AM", "11:00 AM - 01:00 PM", "02:00 PM - 04:00 PM", "04:00 PM - 06:00 PM"],
  }

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault()

    // Validate form
    if (!bookingDate) {
      setFormError("Please select a date")
      return
    }

    if (!bookingTime) {
      setFormError("Please select a time slot")
      return
    }

    if (!address) {
      setFormError("Please enter your address")
      return
    }

    if (!phone) {
      setFormError("Please enter your phone number")
      return
    }

    // Form is valid, submit booking
    console.log("Booking submitted:", {
      service: service.id,
      date: bookingDate,
      time: bookingTime,
      address,
      phone,
      notes,
    })

    // Show success message
    setFormSubmitted(true)
    setFormError("")
  }

  // Handle scroll to booking form
  const scrollToBooking = () => {
    bookingFormRef.current.scrollIntoView({ behavior: "smooth" })
  }

  // Generate stars for ratings
  const renderStars = (rating) => {
    const stars = []
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) {
        stars.push(
          <span key={i} className="star filled">
            ★
          </span>,
        )
      } else if (i - 0.5 <= rating) {
        stars.push(
          <span key={i} className="star half-filled">
            ★
          </span>,
        )
      } else {
        stars.push(
          <span key={i} className="star">
            ★
          </span>,
        )
      }
    }
    return stars
  }

  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "long", day: "numeric" }
    return new Date(dateString).toLocaleDateString(undefined, options)
  }

  // Get tomorrow's date for min date in date picker
  const getTomorrowDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split("T")[0]
  }

  // Get date 3 months from now for max date in date picker
  const getMaxDate = () => {
    const maxDate = new Date()
    maxDate.setMonth(maxDate.getMonth() + 3)
    return maxDate.toISOString().split("T")[0]
  }

  return (
    <div className="service-booking-page">
        <main className="main-content">
        {/* Service Title & Category */}
        <section className="service-header">
          <div className="container">
            <div className="breadcrumbs">
              <a href="#">Home</a> &gt;
              <a href="#">Services</a> &gt;
              <a href="#">{service.category}</a> &gt;
              <span>{service.title}</span>
            </div>
            <h1 className="service-title">{service.title}</h1>
            <p className="service-category">{service.category}</p>
          </div>
        </section>

        <div className="container">
          <div className="service-content-bk">
            <div className="service-main">
              {/* Service Provider Section */}
              <section className="provider-section">
                <div className="provider-card">
                  <div className="provider-info">
                    <img
                      src={service.provider.profileImage || "/placeholder.svg"}
                      alt={service.provider.name}
                      className="provider-image"
                    />
                    <div className="provider-details">
                      <h2>{service.provider.name}</h2>
                      <div className="provider-rating">
                        <div className="stars">{renderStars(service.provider.rating)}</div>
                        <span className="rating-value">{service.provider.rating}</span>
                        <span className="reviews-count">({service.provider.reviews} reviews)</span>
                      </div>
                      <div className="provider-meta">
                        <div className="meta-item">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                          </svg>
                          <span>Member since {service.provider.memberSince}</span>
                        </div>
                        <div className="meta-item">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3"></circle>
                          </svg>
                          <span>{service.provider.location}</span>
                        </div>
                        <div className="meta-item">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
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
                          <span>{service.provider.completedJobs} jobs completed</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Image Gallery */}
              <section className="image-gallery">
                <div className="main-image">
                  <img
                    src={service.images[activeImage] || "/placeholder.svg"}
                    alt={`${service.title} - Image ${activeImage + 1}`}
                  />
                </div>
                <div className="thumbnail-container">
                  {service.images.map((image, index) => (
                    <div
                      key={index}
                      className={`thumbnail ${activeImage === index ? "active" : ""}`}
                      onClick={() => setActiveImage(index)}
                    >
                      <img src={image || "/placeholder.svg"} alt={`Thumbnail ${index + 1}`} />
                    </div>
                  ))}
                </div>
              </section>

              {/* Service Description */}
              <section className="service-description">
                <h2>Service Description</h2>
                <div className="description-content">
                  {service.description.split("\n\n").map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {/* Reviews & Ratings */}
              <section className="reviews-section">
                <div className="reviews-header">
                  <h2>Customer Reviews</h2>
                  <div className="overall-rating">
                    <div className="stars">{renderStars(service.provider.rating)}</div>
                    <span className="rating-value">{service.provider.rating}</span>
                    <span className="reviews-count">({service.provider.reviews} reviews)</span>
                  </div>
                </div>

                <div className="reviews-list">
                  {(showAllReviews ? service.reviews : service.reviews.slice(0, 3)).map((review) => (
                    <div key={review.id} className="review-card">
                      <div className="review-header">
                        <div className="reviewer-info">
                          <h4>{review.user}</h4>
                          <span className="review-date">{review.date}</span>
                        </div>
                        <div className="review-rating">{renderStars(review.rating)}</div>
                      </div>
                      <p className="review-comment">{review.comment}</p>
                    </div>
                  ))}
                </div>

                {service.reviews.length > 3 && (
                  <button className="view-all-button" onClick={() => setShowAllReviews(!showAllReviews)}>
                    {showAllReviews ? "Show Less" : "View All Reviews"}
                  </button>
                )}
              </section>

              {/* Trust/Info Section */}
              <section className="trust-section">
                <h2>Why Book via Quick Repair Solutions?</h2>
                <div className="trust-points">
                  <div className="trust-point">
                    <div className="trust-icon">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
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
                    <div className="trust-text">
                      <h3>Verified Professionals</h3>
                      <p>All service providers are thoroughly vetted and background-checked</p>
                    </div>
                  </div>
                  <div className="trust-point">
                    <div className="trust-icon">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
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
                    <div className="trust-text">
                      <h3>No Commission Taken</h3>
                      <p>We don't take commission from laborers, ensuring fair pricing</p>
                    </div>
                  </div>
                  <div className="trust-point">
                    <div className="trust-icon">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                      </svg>
                    </div>
                    <div className="trust-text">
                      <h3>Fast and Simple Booking</h3>
                      <p>Book a service in minutes with our easy-to-use platform</p>
                    </div>
                  </div>
                  <div className="trust-point">
                    <div className="trust-icon">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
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
                    <div className="trust-text">
                      <h3>Supporting Skilled Workers</h3>
                      <p>We help connect skilled professionals with customers who need their services</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <div className="service-sidebar">
              {/* Pricing Section */}
              <section className="pricing-section">
                <h2>Pricing</h2>
                <div className="price-card">
                  <div className="main-price">
                    <span className="price-value">Rs. {service.price}</span>
                    <span className="price-label">Base Price</span>
                  </div>

                  {service.extraCharges.length > 0 && (
                    <div className="extra-charges">
                      <h3>Additional Charges (if applicable)</h3>
                      <ul>
                        {service.extraCharges.map((charge, index) => (
                          <li key={index}>
                            <span className="charge-name">{charge.name}</span>
                            <span className="charge-price">Rs. {charge.price}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="price-notes">
                    <p>Final price may vary based on the complexity of the job and additional requirements.</p>
                  </div>
                </div>
              </section>

              {/* Booking Form */}
              <section className="booking-form-section" ref={bookingFormRef}>
                <h2>Book This Service</h2>

                {formSubmitted ? (
                  <div className="booking-success">
                    <div className="success-icon">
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
                    <h3>Booking Successful!</h3>
                    <p>Your booking has been confirmed for:</p>
                    <div className="booking-details">
                      <p>
                        <strong>Date:</strong> {formatDate(bookingDate)}
                      </p>
                      <p>
                        <strong>Time:</strong> {bookingTime}
                      </p>
                      <p>
                        <strong>Service:</strong> {service.title}
                      </p>
                      <p>
                        <strong>Provider:</strong> {service.provider.name}
                      </p>
                    </div>
                    <p>
                      We've sent a confirmation to your phone number. The service provider will contact you shortly to
                      confirm the details.
                    </p>
                    <button className="primary-button" onClick={() => setFormSubmitted(false)}>
                      Book Another Service
                    </button>
                  </div>
                ) : (
                  <form className="booking-form" onSubmit={handleSubmit}>
                    {formError && <div className="form-error">{formError}</div>}

                    <div className="form-group">
                      <label htmlFor="booking-date">Select Date</label>
                      <input
                        type="date"
                        id="booking-date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        min={getTomorrowDate()}
                        max={getMaxDate()}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="booking-time">Select Time Slot</label>
                      <select
                        id="booking-time"
                        value={bookingTime}
                        onChange={(e) => setBookingTime(e.target.value)}
                        required
                      >
                        <option value="">Select a time slot</option>
                        {service.availableTimeSlots.map((slot, index) => (
                          <option key={index} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="address">Your Address</label>
                      <textarea
                        id="address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Enter your complete address"
                        rows="3"
                        required
                      ></textarea>
                    </div>

                    <div className="form-group">
                      <label htmlFor="phone">Phone Number</label>
                      <input
                        type="tel"
                        id="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g., 03XX-XXXXXXX"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="notes">Special Instructions (Optional)</label>
                      <textarea
                        id="notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any special requirements or instructions for the service provider"
                        rows="3"
                      ></textarea>
                    </div>

                    <button type="submit" className="primary-button">
                      Confirm Booking
                    </button>
                  </form>
                )}
              </section>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Booking Button (Mobile) */}
      <div className="sticky-booking-button">
        <button onClick={scrollToBooking} className="primary-button">
          Book Now
        </button>
      </div>

    </div>
  )
}

export default ServiceBookingPage;
