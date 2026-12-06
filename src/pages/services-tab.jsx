"use client"

import { useState } from "react"
import "./dashboardstyle.css"

// Mock data for services with bookings
const initialServices = [
  {
    id: 1,
    title: "AC Repair & Gas Refilling",
    category: "Electrical",
    price: 2000,
    status: "Active",
    bookingsCount: 24,
    createdDate: "March 10, 2023",
    description: "Professional AC repair and gas refilling services with warranty.",
    estimatedTime: "1-2 hours",
    availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    location: "Karachi",
    images: [],
    bookings: [
      {
        id: 101,
        customerName: "Ahmed Khan",
        date: "April 15, 2023",
        time: "10:00 AM - 12:00 PM",
        address: "123 Main Street, Karachi",
        status: "Completed",
        amount: 2000,
      },
      {
        id: 102,
        customerName: "Sara Ali",
        date: "April 18, 2023",
        time: "2:00 PM - 4:00 PM",
        address: "456 Park Avenue, Karachi",
        status: "Completed",
        amount: 2200,
      },
      {
        id: 103,
        customerName: "Imran Ahmed",
        date: "April 20, 2023",
        time: "9:00 AM - 11:00 AM",
        address: "789 Garden Road, Karachi",
        status: "Scheduled",
        amount: 2000,
      },
    ],
  },
  {
    id: 2,
    title: "Plumbing Services",
    category: "Plumbing",
    price: 1500,
    status: "Active",
    bookingsCount: 18,
    createdDate: "February 15, 2023",
    description: "All types of plumbing work including pipe fitting and repairs.",
    estimatedTime: "1-3 hours",
    availableDays: ["Monday", "Wednesday", "Friday", "Saturday"],
    location: "Lahore",
    images: [],
    bookings: [
      {
        id: 201,
        customerName: "Fatima Zaidi",
        date: "April 10, 2023",
        time: "11:00 AM - 1:00 PM",
        address: "234 Canal View, Lahore",
        status: "Completed",
        amount: 1500,
      },
      {
        id: 202,
        customerName: "Ali Hassan",
        date: "April 14, 2023",
        time: "3:00 PM - 5:00 PM",
        address: "567 Model Town, Lahore",
        status: "Cancelled",
        amount: 1500,
      },
    ],
  },
  {
    id: 3,
    title: "Home Cleaning",
    category: "Cleaning",
    price: 3000,
    status: "Pending",
    bookingsCount: 0,
    createdDate: "April 5, 2023",
    description: "Complete home cleaning service with professional equipment.",
    estimatedTime: "3-4 hours",
    availableDays: ["Tuesday", "Thursday", "Saturday", "Sunday"],
    location: "Islamabad",
    images: [],
    bookings: [],
  },
  {
    id: 4,
    title: "Furniture Assembly",
    category: "Carpentry",
    price: 2500,
    status: "Cancelled",
    bookingsCount: 3,
    createdDate: "January 20, 2023",
    description: "Professional furniture assembly for all types of furniture.",
    estimatedTime: "2-4 hours",
    availableDays: ["Monday", "Tuesday", "Friday", "Saturday", "Sunday"],
    location: "Rawalpindi",
    images: [],
    bookings: [
      {
        id: 401,
        customerName: "Zainab Malik",
        date: "February 5, 2023",
        time: "10:00 AM - 12:00 PM",
        address: "890 Blue Area, Islamabad",
        status: "Completed",
        amount: 2500,
      },
      {
        id: 402,
        customerName: "Usman Khan",
        date: "February 8, 2023",
        time: "2:00 PM - 4:00 PM",
        address: "123 F-10, Islamabad",
        status: "Completed",
        amount: 2500,
      },
      {
        id: 403,
        customerName: "Ayesha Tariq",
        date: "February 12, 2023",
        time: "11:00 AM - 1:00 PM",
        address: "456 E-11, Islamabad",
        status: "Cancelled",
        amount: 2500,
      },
    ],
  },
  {
    id: 5,
    title: "Electrical Wiring",
    category: "Electrical",
    price: 3500,
    status: "Active",
    bookingsCount: 15,
    createdDate: "March 25, 2023",
    description: "Complete electrical wiring and installation services.",
    estimatedTime: "4-6 hours",
    availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    location: "Faisalabad",
    images: [],
    bookings: [
      {
        id: 501,
        customerName: "Bilal Ahmed",
        date: "April 2, 2023",
        time: "9:00 AM - 1:00 PM",
        address: "789 Satellite Town, Faisalabad",
        status: "Completed",
        amount: 3500,
      },
      {
        id: 502,
        customerName: "Nadia Hussain",
        date: "April 5, 2023",
        time: "2:00 PM - 6:00 PM",
        address: "234 People's Colony, Faisalabad",
        status: "Scheduled",
        amount: 3500,
      },
    ],
  },
]

// Categories for dropdown
const categories = [
  "All Categories",
  "Electrical",
  "Plumbing",
  "Cleaning",
  "Carpentry",
  "Painting",
  "Gardening",
  "Moving",
  "Appliance Repair",
]

const ServicesTab = () => {
  const [services, setServices] = useState(initialServices)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [currentService, setCurrentService] = useState(null)
  const [activeTab, setActiveTab] = useState("All")
  const [expandedServiceId, setExpandedServiceId] = useState(null)
  const [filters, setFilters] = useState({
    search: "",
    category: "All Categories",
  })

  // Toggle service expansion to show bookings
  const toggleServiceExpansion = (serviceId) => {
    if (expandedServiceId === serviceId) {
      setExpandedServiceId(null)
    } else {
      setExpandedServiceId(serviceId)
    }
  }

  // Handle opening the modal for adding a new service
  const handleAddService = () => {
    setIsEditMode(false)
    setCurrentService({
      id: services.length + 1,
      title: "",
      category: "",
      price: 0,
      status: "Pending",
      bookingsCount: 0,
      createdDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      description: "",
      estimatedTime: "",
      availableDays: [],
      location: "",
      images: [],
      bookings: [],
    })
    setIsModalOpen(true)
  }

  // Handle opening the modal for editing an existing service
  const handleEditService = (service, e) => {
    e.stopPropagation() // Prevent triggering the service expansion
    setIsEditMode(true)
    setCurrentService({ ...service })
    setIsModalOpen(true)
  }

  // Handle deleting a service
  const handleDeleteService = (id, e) => {
    e.stopPropagation() // Prevent triggering the service expansion
    if (window.confirm("Are you sure you want to delete this service?")) {
      setServices(services.filter((service) => service.id !== id))
      if (expandedServiceId === id) {
        setExpandedServiceId(null)
      }
    }
  }

  // Handle saving a service (add or edit)
  const handleSaveService = (e) => {
    e.preventDefault()

    if (isEditMode) {
      // Update existing service
      setServices(services.map((service) => (service.id === currentService.id ? currentService : service)))
    } else {
      // Add new service
      setServices([...services, currentService])
    }

    setIsModalOpen(false)
  }

  // Handle input changes in the form
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setCurrentService({
      ...currentService,
      [name]: value,
    })
  }

  // Handle checkbox changes for available days
  const handleDayChange = (day) => {
    const updatedDays = currentService.availableDays.includes(day)
      ? currentService.availableDays.filter((d) => d !== day)
      : [...currentService.availableDays, day]

    setCurrentService({
      ...currentService,
      availableDays: updatedDays,
    })
  }

  // Handle filter changes
  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters({
      ...filters,
      [name]: value,
    })
  }

  // Filter services based on active tab and filters
  const filteredServices = services.filter((service) => {
    // Filter by tab (status)
    if (activeTab !== "All" && service.status !== activeTab) {
      return false
    }

    // Filter by search term
    if (filters.search && !service.title.toLowerCase().includes(filters.search.toLowerCase())) {
      return false
    }

    // Filter by category
    if (filters.category !== "All Categories" && service.category !== filters.category) {
      return false
    }

    return true
  })

  return (
    <div className="services-tab">
      <div className="services-header-dash">
        <h1>My Services</h1>
        <button className="add-button" onClick={handleAddService}>
          + Add New Service
        </button>
      </div>

      <div className="filter-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search services..."
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
          />
        </div>
        <div className="filter-options">
          <select name="category" value={filters.category} onChange={handleFilterChange}>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="status-tabs">
        {["All", "Active", "Pending", "Cancelled"].map((tab) => (
          <button
            key={tab}
            className={`tab-button ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="services-list">
        {filteredServices.length === 0 ? (
          <div className="no-services">
            <p>
              No services found.{" "}
              {activeTab === "All"
                ? "Add a new service to get started."
                : `No ${activeTab.toLowerCase()} services found.`}
            </p>
          </div>
        ) : (
          filteredServices.map((service) => (
            <div key={service.id} className={`service-card-sr ${expandedServiceId === service.id ? "expanded" : ""}`}>
              <div className="service-card-content" onClick={() => toggleServiceExpansion(service.id)}>
                <div className="service-info">
                  <h3>{service.title}</h3>
                  <div className="service-details">
                    <div className="detail-item">
                      <span className="label">Category:</span>
                      <span>{service.category}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Price:</span>
                      <span>PKR {service.price}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Status:</span>
                      <span className={`status ${service.status.toLowerCase()}`}>{service.status}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Bookings:</span>
                      <span>{service.bookingsCount}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Created:</span>
                      <span>{service.createdDate}</span>
                    </div>
                  </div>
                </div>
                <div className="service-actions">
                  <button className="edit-button" onClick={(e) => handleEditService(service, e)}>
                    Edit
                  </button>
                  <button className="delete-button" onClick={(e) => handleDeleteService(service.id, e)}>
                    Delete
                  </button>
                </div>
                <div className="expand-indicator">
                  {expandedServiceId === service.id ? "▲ Hide Bookings" : "▼ Show Bookings"}
                </div>
              </div>

              {expandedServiceId === service.id && (
                <div className="bookings-section">
                  <h4>Bookings for {service.title}</h4>
                  {service.bookings.length === 0 ? (
                    <p className="no-bookings">No bookings found for this service.</p>
                  ) : (
                    <div className="bookings-list">
                      {service.bookings.map((booking) => (
                        <div key={booking.id} className="booking-item">
                          <div className="booking-header">
                            <span className="customer-name">{booking.customerName}</span>
                            <span className={`booking-status ${booking.status.toLowerCase()}`}>{booking.status}</span>
                          </div>
                          <div className="booking-details">
                            <div className="booking-detail">
                              <span className="booking-label">Date:</span>
                              <span>{booking.date}</span>
                            </div>
                            <div className="booking-detail">
                              <span className="booking-label">Time:</span>
                              <span>{booking.time}</span>
                            </div>
                            <div className="booking-detail">
                              <span className="booking-label">Address:</span>
                              <span>{booking.address}</span>
                            </div>
                            <div className="booking-detail">
                              <span className="booking-label">Amount:</span>
                              <span>PKR {booking.amount}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>{isEditMode ? "Edit Service" : "Add New Service"}</h2>
              <button className="close-button" onClick={() => setIsModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveService}>
              <div className="form-group">
                <label htmlFor="title">Service Title</label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={currentService.title}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  name="category"
                  value={currentService.category}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.slice(1).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="price">Price (PKR)</label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={currentService.price}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={currentService.description}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="estimatedTime">Estimated Time</label>
                <input
                  type="text"
                  id="estimatedTime"
                  name="estimatedTime"
                  value={currentService.estimatedTime}
                  onChange={handleInputChange}
                  placeholder="e.g. 1-2 hours"
                  required
                />
              </div>

              <div className="form-group">
                <label>Available Days</label>
                <div className="days-checkboxes">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => (
                    <label key={day} className="day-checkbox">
                      <input
                        type="checkbox"
                        checked={currentService.availableDays.includes(day)}
                        onChange={() => handleDayChange(day)}
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="location">Location/City</label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={currentService.location}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="images">Service Images</label>
                <input type="file" id="images" name="images" multiple accept="image/*" />
                <p className="file-hint">You can upload multiple images</p>
              </div>

              {isEditMode && (
                <div className="form-group">
                  <label htmlFor="status">Status</label>
                  <select id="status" name="status" value={currentService.status} onChange={handleInputChange}>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              )}

              <div className="form-actions">
                <button type="button" className="cancel-button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="save-button">
                  {isEditMode ? "Update Service" : "Add Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ServicesTab
