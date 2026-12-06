"use client"

import { useState, useEffect, useRef } from "react"
import "./bookings-tab.css"

const BookingTab = () => {
  // Sample data for bookings with more details
  const [bookings, setBookings] = useState([
    {
      id: 1,
      customerName: "John Doe",
      customerEmail: "john.doe@example.com",
      customerPhone: "+1 (555) 123-4567",
      service: "Haircut & Styling",
      duration: 60, // minutes
      price: 85.0,
      paymentStatus: "paid",
      date: "2025-04-15",
      time: "10:00",
      endTime: "11:00",
      status: "pending",
      assignedStaff: "Sarah Johnson",
      notes: "First-time customer, prefers minimal conversation",
      history: [
        { date: "2025-04-10", action: "Booking created", user: "Customer" },
        { date: "2025-04-10", action: "Confirmation email sent", user: "System" },
      ],
    },
    {
      id: 2,
      customerName: "Jane Smith",
      customerEmail: "jane.smith@example.com",
      customerPhone: "+1 (555) 987-6543",
      service: "Full Manicure & Pedicure",
      duration: 90, // minutes
      price: 120.0,
      paymentStatus: "partial",
      date: "2025-04-16",
      time: "14:30",
      endTime: "16:00",
      status: "accepted",
      assignedStaff: "Michael Brown",
      notes: "Allergic to certain nail polishes, check before using",
      history: [
        { date: "2025-04-08", action: "Booking created", user: "Customer" },
        { date: "2025-04-09", action: "Booking accepted", user: "Michael Brown" },
        { date: "2025-04-09", action: "Partial payment received ($60)", user: "System" },
      ],
    },
    {
      id: 3,
      customerName: "Mike Johnson",
      customerEmail: "mike.johnson@example.com",
      customerPhone: "+1 (555) 456-7890",
      service: "Deep Tissue Massage",
      duration: 75, // minutes
      price: 95.0,
      paymentStatus: "unpaid",
      date: "2025-04-17",
      time: "11:00",
      endTime: "12:15",
      status: "rejected",
      assignedStaff: "Emily Davis",
      notes: "Requested specific massage therapist who was unavailable",
      history: [
        { date: "2025-04-11", action: "Booking created", user: "Customer" },
        { date: "2025-04-12", action: "Booking rejected", user: "Emily Davis" },
        { date: "2025-04-12", action: "Rejection reason: Staff unavailable", user: "System" },
      ],
    },
    {
      id: 4,
      customerName: "Sarah Williams",
      customerEmail: "sarah.williams@example.com",
      customerPhone: "+1 (555) 789-0123",
      service: "Facial Treatment",
      duration: 45, // minutes
      price: 75.0,
      paymentStatus: "paid",
      date: "2025-04-18",
      time: "15:00",
      endTime: "15:45",
      status: "pending",
      assignedStaff: "Robert Wilson",
      notes: "Sensitive skin, use gentle products only",
      history: [
        { date: "2025-04-13", action: "Booking created", user: "Customer" },
        { date: "2025-04-13", action: "Payment received", user: "System" },
      ],
    },
    {
      id: 5,
      customerName: "David Thompson",
      customerEmail: "david.thompson@example.com",
      customerPhone: "+1 (555) 234-5678",
      service: "Beard Trim & Shave",
      duration: 30, // minutes
      price: 45.0,
      paymentStatus: "unpaid",
      date: "2025-04-19",
      time: "09:30",
      endTime: "10:00",
      status: "accepted",
      assignedStaff: "Sarah Johnson",
      notes: "",
      history: [
        { date: "2025-04-14", action: "Booking created", user: "Customer" },
        { date: "2025-04-14", action: "Booking accepted", user: "Sarah Johnson" },
      ],
    },
  ])

  // Staff list
  const staffList = [
    { id: 1, name: "Sarah Johnson", role: "Senior Stylist" },
    { id: 2, name: "Michael Brown", role: "Nail Technician" },
    { id: 3, name: "Emily Davis", role: "Massage Therapist" },
    { id: 4, name: "Robert Wilson", role: "Esthetician" },
  ]

  // State variables
  const [view, setView] = useState("list") // 'list' or 'calendar'
  const [filter, setFilter] = useState("all") // 'all', 'pending', 'accepted', 'rejected'
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [notification, setNotification] = useState(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [newNote, setNewNote] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const [draggedBooking, setDraggedBooking] = useState(null)
  const [isExporting, setIsExporting] = useState(false)
  const [exportFormat, setExportFormat] = useState("csv")
  const [isAddBookingOpen, setIsAddBookingOpen] = useState(false)
  const [newBooking, setNewBooking] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    service: "",
    duration: 60,
    price: 0,
    paymentStatus: "unpaid",
    date: "",
    time: "",
    assignedStaff: "",
    notes: "",
  })

  const modalRef = useRef(null)

  // Close modal when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        setIsDetailModalOpen(false)
        setIsAddBookingOpen(false)
        setIsExporting(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  // Generate calendar days
  const generateCalendarDays = () => {
    const days = []
    const currentDate = new Date(selectedDate)
    currentDate.setDate(1) // Start from the first day of the month

    // Get the day of the week for the first day (0 = Sunday, 1 = Monday, etc.)
    const firstDayOfMonth = currentDate.getDay()

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null)
    }

    // Get the number of days in the month
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()

    // Add days of the month
    for (let i = 1; i <= lastDay; i++) {
      days.push(i)
    }

    return days
  }

  // Handle booking status change
  const handleStatusChange = (id, newStatus) => {
    const updatedBookings = bookings.map((booking) => {
      if (booking.id === id) {
        const now = new Date()
        const dateStr = now.toISOString().split("T")[0]
        const updatedBooking = {
          ...booking,
          status: newStatus,
          history: [
            ...booking.history,
            {
              date: dateStr,
              action: `Booking ${newStatus}`,
              user: "Staff",
            },
          ],
        }

        // Show notification
        setNotification({
          message: `Booking for ${booking.customerName} has been ${newStatus}`,
          type: newStatus,
        })

        // Clear notification after 3 seconds
        setTimeout(() => {
          setNotification(null)
        }, 3000)

        return updatedBooking
      }
      return booking
    })

    setBookings(updatedBookings)

    // If the selected booking was updated, update it too
    if (selectedBooking && selectedBooking.id === id) {
      const updated = updatedBookings.find((b) => b.id === id)
      setSelectedBooking(updated)
    }
  }

  // Handle payment status change
  const handlePaymentStatusChange = (id, newStatus) => {
    const updatedBookings = bookings.map((booking) => {
      if (booking.id === id) {
        const now = new Date()
        const dateStr = now.toISOString().split("T")[0]
        const updatedBooking = {
          ...booking,
          paymentStatus: newStatus,
          history: [
            ...booking.history,
            {
              date: dateStr,
              action: `Payment status changed to ${newStatus}`,
              user: "Staff",
            },
          ],
        }

        setNotification({
          message: `Payment status for ${booking.customerName} updated to ${newStatus}`,
          type: "info",
        })

        setTimeout(() => {
          setNotification(null)
        }, 3000)

        return updatedBooking
      }
      return booking
    })

    setBookings(updatedBookings)

    if (selectedBooking && selectedBooking.id === id) {
      const updated = updatedBookings.find((b) => b.id === id)
      setSelectedBooking(updated)
    }
  }

  // Handle staff assignment change
  const handleStaffChange = (id, newStaff) => {
    const updatedBookings = bookings.map((booking) => {
      if (booking.id === id) {
        const now = new Date()
        const dateStr = now.toISOString().split("T")[0]
        const updatedBooking = {
          ...booking,
          assignedStaff: newStaff,
          history: [
            ...booking.history,
            {
              date: dateStr,
              action: `Assigned to ${newStaff}`,
              user: "Staff",
            },
          ],
        }

        setNotification({
          message: `Booking for ${booking.customerName} assigned to ${newStaff}`,
          type: "info",
        })

        setTimeout(() => {
          setNotification(null)
        }, 3000)

        return updatedBooking
      }
      return booking
    })

    setBookings(updatedBookings)

    if (selectedBooking && selectedBooking.id === id) {
      const updated = updatedBookings.find((b) => b.id === id)
      setSelectedBooking(updated)
    }
  }

  // Add note to booking
  const addNoteToBooking = (id) => {
    if (!newNote.trim()) return

    const updatedBookings = bookings.map((booking) => {
      if (booking.id === id) {
        const now = new Date()
        const dateStr = now.toISOString().split("T")[0]
        const updatedBooking = {
          ...booking,
          notes: booking.notes ? `${booking.notes}\n${newNote}` : newNote,
          history: [
            ...booking.history,
            {
              date: dateStr,
              action: `Note added: ${newNote}`,
              user: "Staff",
            },
          ],
        }

        return updatedBooking
      }
      return booking
    })

    setBookings(updatedBookings)

    if (selectedBooking && selectedBooking.id === id) {
      const updated = updatedBookings.find((b) => b.id === id)
      setSelectedBooking(updated)
    }

    setNewNote("")

    setNotification({
      message: "Note added successfully",
      type: "info",
    })

    setTimeout(() => {
      setNotification(null)
    }, 3000)
  }

  // Handle booking rescheduling
  const handleReschedule = (id, newDate, newTime) => {
    const updatedBookings = bookings.map((booking) => {
      if (booking.id === id) {
        // Calculate end time based on duration
        const startTime = new Date(`${newDate}T${newTime}:00`)
        const endTime = new Date(startTime.getTime() + booking.duration * 60000)
        const endTimeStr = endTime.toTimeString().substring(0, 5)

        const now = new Date()
        const dateStr = now.toISOString().split("T")[0]

        const updatedBooking = {
          ...booking,
          date: newDate,
          time: newTime,
          endTime: endTimeStr,
          history: [
            ...booking.history,
            {
              date: dateStr,
              action: `Rescheduled to ${newDate} at ${newTime}`,
              user: "Staff",
            },
          ],
        }

        setNotification({
          message: `Booking for ${booking.customerName} rescheduled to ${newDate} at ${newTime}`,
          type: "info",
        })

        setTimeout(() => {
          setNotification(null)
        }, 3000)

        return updatedBooking
      }
      return booking
    })

    setBookings(updatedBookings)

    if (selectedBooking && selectedBooking.id === id) {
      const updated = updatedBookings.find((b) => b.id === id)
      setSelectedBooking(updated)
    }
  }

  // Handle drag start for calendar booking
  const handleDragStart = (e, booking) => {
    setIsDragging(true)
    setDraggedBooking(booking)
  }

  // Handle drag over for calendar day
  const handleDragOver = (e) => {
    e.preventDefault()
  }

  // Handle drop for calendar day
  const handleDrop = (e, day) => {
    e.preventDefault()

    if (!draggedBooking || !day) return

    const newDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day)
    const dateStr = newDate.toISOString().split("T")[0]

    handleReschedule(draggedBooking.id, dateStr, draggedBooking.time)

    setIsDragging(false)
    setDraggedBooking(null)
  }

  // Handle adding new booking
  const handleAddBooking = () => {
    // Validate required fields
    if (
      !newBooking.customerName ||
      !newBooking.service ||
      !newBooking.date ||
      !newBooking.time ||
      !newBooking.assignedStaff
    ) {
      setNotification({
        message: "Please fill in all required fields",
        type: "rejected",
      })

      setTimeout(() => {
        setNotification(null)
      }, 3000)

      return
    }

    // Calculate end time based on duration
    const startTime = new Date(`${newBooking.date}T${newBooking.time}:00`)
    const endTime = new Date(startTime.getTime() + newBooking.duration * 60000)
    const endTimeStr = endTime.toTimeString().substring(0, 5)

    const now = new Date()
    const dateStr = now.toISOString().split("T")[0]

    const newBookingObj = {
      ...newBooking,
      id: bookings.length + 1,
      endTime: endTimeStr,
      status: "pending",
      history: [
        {
          date: dateStr,
          action: "Booking created",
          user: "Staff",
        },
      ],
    }

    setBookings([...bookings, newBookingObj])

    setNotification({
      message: `New booking for ${newBooking.customerName} created successfully`,
      type: "accepted",
    })

    setTimeout(() => {
      setNotification(null)
    }, 3000)

    // Reset form and close modal
    setNewBooking({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      service: "",
      duration: 60,
      price: 0,
      paymentStatus: "unpaid",
      date: "",
      time: "",
      assignedStaff: "",
      notes: "",
    })

    setIsAddBookingOpen(false)
  }

  // Export bookings
  const exportBookings = () => {
    let exportData

    if (exportFormat === "csv") {
      // Create CSV content
      const headers = "ID,Customer,Email,Phone,Service,Duration,Price,Payment,Date,Time,Status,Staff\n"
      const rows = filteredBookings
        .map(
          (booking) =>
            `${booking.id},"${booking.customerName}","${booking.customerEmail}","${booking.customerPhone}","${booking.service}",${booking.duration},${booking.price},${booking.paymentStatus},"${booking.date}","${booking.time}",${booking.status},"${booking.assignedStaff}"`,
        )
        .join("\n")

      exportData = headers + rows

      // Create and trigger download
      const blob = new Blob([exportData], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `bookings_export_${new Date().toISOString().split("T")[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } else if (exportFormat === "json") {
      // Create JSON content
      exportData = JSON.stringify(filteredBookings, null, 2)

      // Create and trigger download
      const blob = new Blob([exportData], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `bookings_export_${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }

    setIsExporting(false)

    setNotification({
      message: `Bookings exported successfully as ${exportFormat.toUpperCase()}`,
      type: "info",
    })

    setTimeout(() => {
      setNotification(null)
    }, 3000)
  }

  // Filter bookings based on selected filter and search term
  const filteredBookings = bookings.filter((booking) => {
    const matchesFilter = filter === "all" || booking.status === filter
    const matchesSearch =
      searchTerm === "" ||
      booking.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.customerPhone.includes(searchTerm)

    return matchesFilter && matchesSearch
  })

  // Get bookings for a specific date (for calendar view)
  const getBookingsForDate = (day) => {
    if (!day) return []

    const date = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day)
    const dateString = date.toISOString().split("T")[0]

    return bookings.filter((booking) => booking.date === dateString)
  }

  // Navigate to previous month
  const prevMonth = () => {
    const newDate = new Date(selectedDate)
    newDate.setMonth(newDate.getMonth() - 1)
    setSelectedDate(newDate)
  }

  // Navigate to next month
  const nextMonth = () => {
    const newDate = new Date(selectedDate)
    newDate.setMonth(newDate.getMonth() + 1)
    setSelectedDate(newDate)
  }

  // Format date for display
  const formatDate = (dateString) => {
    const options = { weekday: "short", year: "numeric", month: "short", day: "numeric" }
    return new Date(dateString).toLocaleDateString(undefined, options)
  }

  // Get payment status class
  const getPaymentStatusClass = (status) => {
    switch (status) {
      case "paid":
        return "payment-paid"
      case "partial":
        return "payment-partial"
      case "unpaid":
        return "payment-unpaid"
      default:
        return ""
    }
  }

  // Open booking details modal
  const openBookingDetails = (booking) => {
    setSelectedBooking(booking)
    setIsDetailModalOpen(true)
  }

  return (
    <div className="booking-container">
      <div className="booking-header">
        <h1>Bookings</h1>
        <div className="booking-actions">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search bookings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="view-toggle">
            <button className={view === "list" ? "active" : ""} onClick={() => setView("list")}>
              List View
            </button>
            <button className={view === "calendar" ? "active" : ""} onClick={() => setView("calendar")}>
              Calendar View
            </button>
          </div>
          <div className="filter-options">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All Bookings</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="booking-toolbar">
        <button className="add-booking-btn" onClick={() => setIsAddBookingOpen(true)}>
          Add New Booking
        </button>
        <button className="export-btn" onClick={() => setIsExporting(true)}>
          Export Bookings
        </button>
        <div className="booking-stats">
          <div className="stat">
            <span className="stat-label">Total:</span>
            <span className="stat-value">{bookings.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Pending:</span>
            <span className="stat-value">{bookings.filter((b) => b.status === "pending").length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Accepted:</span>
            <span className="stat-value">{bookings.filter((b) => b.status === "accepted").length}</span>
          </div>
        </div>
      </div>

      {notification && (
        <div className={`notification ${notification.type}`}>
          <span className="notification-icon"></span>
          {notification.message}
        </div>
      )}

      {view === "list" ? (
        <div className="bookings-list">
          {filteredBookings.length > 0 ? (
            filteredBookings.map((booking) => (
              <div
                key={booking.id}
                className={`booking-card ${booking.status}`}
                onClick={() => openBookingDetails(booking)}
              >
                <div className="booking-info">
                  <h3>{booking.customerName}</h3>
                  <p className="service">{booking.service}</p>
                  <div className="booking-details">
                    <p className="date-time">
                      <span className="detail-label">When:</span> {formatDate(booking.date)} at {booking.time} -{" "}
                      {booking.endTime}
                    </p>
                    <p className="staff">
                      <span className="detail-label">Staff:</span> {booking.assignedStaff}
                    </p>
                    <p className="duration-price">
                      <span className="detail-label">Duration:</span> {booking.duration} min |
                      <span className="detail-label"> Price:</span> ${booking.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="booking-badges">
                    <span className={`status-badge ${booking.status}`}>{booking.status}</span>
                    <span className={`payment-badge ${getPaymentStatusClass(booking.paymentStatus)}`}>
                      {booking.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="no-bookings">No bookings found</div>
          )}
        </div>
      ) : (
        <div className="calendar-view">
          <div className="calendar-header">
            <button onClick={prevMonth}>&lt;</button>
            <h2>
              {selectedDate.toLocaleString("default", { month: "long" })} {selectedDate.getFullYear()}
            </h2>
            <button onClick={nextMonth}>&gt;</button>
          </div>
          <div className="calendar-days">
            <div className="weekday">Sun</div>
            <div className="weekday">Mon</div>
            <div className="weekday">Tue</div>
            <div className="weekday">Wed</div>
            <div className="weekday">Thu</div>
            <div className="weekday">Fri</div>
            <div className="weekday">Sat</div>

            {generateCalendarDays().map((day, index) => {
              const bookingsForDay = day ? getBookingsForDate(day) : []
              const hasBookings = bookingsForDay.length > 0

              return (
                <div
                  key={index}
                  className={`calendar-day ${!day ? "empty" : ""} ${hasBookings ? "has-bookings" : ""}`}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, day)}
                >
                  {day && (
                    <>
                      <span className="day-number">{day}</span>
                      {hasBookings && (
                        <div className="day-bookings">
                          {bookingsForDay.map((booking) => (
                            <div
                              key={booking.id}
                              className={`calendar-booking ${booking.status}`}
                              onClick={() => openBookingDetails(booking)}
                              draggable
                              onDragStart={(e) => handleDragStart(e, booking)}
                            >
                              <span className="time">{booking.time}</span>
                              <span className="name">{booking.customerName}</span>
                              <span className="service-short">
                                {booking.service.substring(0, 15)}
                                {booking.service.length > 15 ? "..." : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <div className="calendar-legend">
            <div className="legend-item">
              <span className="legend-color pending"></span>
              <span>Pending</span>
            </div>
            <div className="legend-item">
              <span className="legend-color accepted"></span>
              <span>Accepted</span>
            </div>
            <div className="legend-item">
              <span className="legend-color rejected"></span>
              <span>Rejected</span>
            </div>
            <div className="legend-note">
              <span>* Drag and drop bookings to reschedule</span>
            </div>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {isDetailModalOpen && selectedBooking && (
        <div className="modal-overlay">
          <div className="modal booking-detail-modal" style={{padding: 25}} ref={modalRef}>
            <div className="modal-header">
              <h2>Booking Details</h2>
              <button className="close-btn" onClick={() => setIsDetailModalOpen(false)}>
                ×
              </button>
            </div>
           
              <div className="detail-section">
                <h3>Customer Information</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">Name:</span>
                    <span className="detail-value">{selectedBooking.customerName}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedBooking.customerEmail}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Phone:</span>
                    <span className="detail-value">{selectedBooking.customerPhone}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Service Details</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">Service:</span>
                    <span className="detail-value">{selectedBooking.service}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Duration:</span>
                    <span className="detail-value">{selectedBooking.duration} minutes</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Price:</span>
                    <span className="detail-value">${selectedBooking.price.toFixed(2)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Date:</span>
                    <span className="detail-value">{formatDate(selectedBooking.date)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Time:</span>
                    <span className="detail-value">
                      {selectedBooking.time} - {selectedBooking.endTime}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Staff:</span>
                    <span className="detail-value">{selectedBooking.assignedStaff}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Status Information</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">Booking Status:</span>
                    <div className="detail-value status-selector">
                      <select
                        value={selectedBooking.status}
                        onChange={(e) => handleStatusChange(selectedBooking.id, e.target.value)}
                        className={selectedBooking.status}
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Payment Status:</span>
                    <div className="detail-value payment-selector">
                      <select
                        value={selectedBooking.paymentStatus}
                        onChange={(e) => handlePaymentStatusChange(selectedBooking.id, e.target.value)}
                        className={getPaymentStatusClass(selectedBooking.paymentStatus)}
                      >
                        <option value="unpaid">Unpaid</option>
                        <option value="partial">Partial</option>
                        <option value="paid">Paid</option>
                      </select>
                    </div>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Assigned Staff:</span>
                    <div className="detail-value staff-selector">
                      <select
                        value={selectedBooking.assignedStaff}
                        onChange={(e) => handleStaffChange(selectedBooking.id, e.target.value)}
                      >
                        {staffList.map((staff) => (
                          <option key={staff.id} value={staff.name}>
                            {staff.name} ({staff.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Reschedule</h3>
                <div className="reschedule-form">
                  <div className="form-group">
                    <label>New Date:</label>
                    <input type="date" defaultValue={selectedBooking.date} id="reschedule-date" />
                  </div>
                  <div className="form-group">
                    <label>New Time:</label>
                    <input type="time" defaultValue={selectedBooking.time} id="reschedule-time" />
                  </div>
                  <button
                    className="reschedule-btn"
                    onClick={() => {
                      const newDate = document.getElementById("reschedule-date").value
                      const newTime = document.getElementById("reschedule-time").value
                      handleReschedule(selectedBooking.id, newDate, newTime)
                    }}
                  >
                    Reschedule
                  </button>
                </div>
              </div>

              <div className="detail-section">
                <h3>Notes</h3>
                <div className="notes-area">
                  <div className="existing-notes">
                    {selectedBooking.notes ? (
                      <p>{selectedBooking.notes}</p>
                    ) : (
                      <p className="no-notes">No notes available</p>
                    )}
                  </div>
                  <div className="add-note">
                    <textarea
                      placeholder="Add a new note..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                    ></textarea>
                    <button onClick={() => addNoteToBooking(selectedBooking.id)}>Add Note</button>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Booking History</h3>
                <div className="history-timeline">
                  {selectedBooking.history.map((item, index) => (
                    <div key={index} className="history-item">
                      <div className="history-date">{item.date}</div>
                      <div className="history-action">{item.action}</div>
                      <div className="history-user">{item.user}</div>
                    </div>
                  ))}
                </div>
              </div>
            
          </div>
        </div>
      )}

      {/* Add New Booking Modal */}
      {isAddBookingOpen && (
        <div className="modal-overlay">
          <div className="booking-modal add-booking-modal" ref={modalRef}>
            <div className="booking-modal-header">
              <h2>Add New Booking</h2>
              <button className="close-btn" onClick={() => setIsAddBookingOpen(false)}>
                ×
              </button>
            </div>
            <div className="booking-modal-content">
              <div className="form-section">
                <h3>Customer Information</h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label>
                      Name: <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      value={newBooking.customerName}
                      onChange={(e) => setNewBooking({ ...newBooking, customerName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email:</label>
                    <input
                      type="email"
                      value={newBooking.customerEmail}
                      onChange={(e) => setNewBooking({ ...newBooking, customerEmail: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone:</label>
                    <input
                      type="tel"
                      value={newBooking.customerPhone}
                      onChange={(e) => setNewBooking({ ...newBooking, customerPhone: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Service Details</h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label>
                      Service: <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      value={newBooking.service}
                      onChange={(e) => setNewBooking({ ...newBooking, service: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Duration (minutes):</label>
                    <input
                      type="number"
                      value={newBooking.duration}
                      onChange={(e) => setNewBooking({ ...newBooking, duration: Number.parseInt(e.target.value) })}
                      min="15"
                      step="15"
                    />
                  </div>
                  <div className="form-group">
                    <label>Price ($):</label>
                    <input
                      type="number"
                      value={newBooking.price}
                      onChange={(e) => setNewBooking({ ...newBooking, price: Number.parseFloat(e.target.value) })}
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="form-group">
                    <label>
                      Date: <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      value={newBooking.date}
                      onChange={(e) => setNewBooking({ ...newBooking, date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>
                      Time: <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      value={newBooking.time}
                      onChange={(e) => setNewBooking({ ...newBooking, time: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Payment Status:</label>
                    <select
                      value={newBooking.paymentStatus}
                      onChange={(e) => setNewBooking({ ...newBooking, paymentStatus: e.target.value })}
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="partial">Partial</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>
                      Assigned Staff: <span className="required">*</span>
                    </label>
                    <select
                      value={newBooking.assignedStaff}
                      onChange={(e) => setNewBooking({ ...newBooking, assignedStaff: e.target.value })}
                      required
                    >
                      <option value="">Select Staff</option>
                      {staffList.map((staff) => (
                        <option key={staff.id} value={staff.name}>
                          {staff.name} ({staff.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Additional Information</h3>
                <div className="form-group">
                  <label>Notes:</label>
                  <textarea
                    value={newBooking.notes}
                    onChange={(e) => setNewBooking({ ...newBooking, notes: e.target.value })}
                    rows="4"
                  ></textarea>
                </div>
              </div>

              <div className="form-actions">
                <button className="cancel-btn" onClick={() => setIsAddBookingOpen(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleAddBooking}>
                  Create Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {isExporting && (
        <div className="modal-overlay">
          <div className="modal export-modal" ref={modalRef}>
            <div className="modal-header">
              <h2>Export Bookings</h2>
              <button className="close-btn" onClick={() => setIsExporting(false)}>
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="export-options">
                <h3>Select Export Format</h3>
                <div className="format-selector">
                  <label>
                    <input
                      type="radio"
                      name="exportFormat"
                      value="csv"
                      checked={exportFormat === "csv"}
                      onChange={() => setExportFormat("csv")}
                    />
                    CSV Format
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="exportFormat"
                      value="json"
                      checked={exportFormat === "json"}
                      onChange={() => setExportFormat("json")}
                    />
                    JSON Format
                  </label>
                </div>
                <p className="export-note">
                  This will export {filteredBookings.length} bookings based on your current filter settings.
                </p>
                <div className="export-actions">
                  <button className="cancel-btn" onClick={() => setIsExporting(false)}>
                    Cancel
                  </button>
                  <button className="export-confirm-btn" onClick={exportBookings}>
                    Export
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BookingTab
