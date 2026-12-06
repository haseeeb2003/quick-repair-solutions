"use client"
import { useAuth } from "../context/AuthContext"; // Add this import
import { useState, useEffect } from "react"
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Settings,
  Bell,
  Search,
  ChevronDown,
  Wallet,
  TrendingUp,
  Users2,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight,
  BarChart2,
  Menu,
  X,
  Layers,
  LogOut,
  Plus,
  Download,
  Eye,
  Edit,
  Lock,
  Unlock,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FileUser,
  MessagesSquare,
} from "lucide-react"
import "./dashboardstyle.css"
import ServicesTab from "./services-tab" // Import the ServicesTab component
import BookingsTab from "./bookings-tab" // Import the BookingsTab component
import MessagesTab from "./messages-tab" // Import the ServicesTab component
import LoggedInNavbar from "../components/loggedinnavbar";



function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("Dashboard");

  // Single auth context declaration
  const { user, logout } = useAuth();

  useEffect(() => {
    console.log('Dashboard user:', user);
  }, [user]);


  // Mock data for demonstration
  const mockUsers = [
    {
      id: 1,
      name: "John Doe",
      email: "john@example.com",
      role: "User",
      status: "Active",
      registrationDate: "2023-01-15",
    },
    {
      id: 2,
      name: "Jane Smith",
      email: "jane@example.com",
      role: "Service Provider",
      status: "Active",
      registrationDate: "2023-02-20",
    },
    // ... (add the rest of your mock users data)
  ]
 
  
  

  // User management state
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUsers, setSelectedUsers] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [usersPerPage, setUsersPerPage] = useState(5)
  const [isAllSelected, setIsAllSelected] = useState(false)
  const [filters, setFilters] = useState({
    role: "",
    status: "",
    registrationDate: "",
  })

  // Modals state
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)

  // Toast notification state
  const [toast, setToast] = useState({ show: false, message: "", type: "" })

  // Load mock data
  useEffect(() => {
    setUsers(mockUsers)
    setFilteredUsers(mockUsers)
  }, [])

  // Apply filters and search
  useEffect(() => {
    let result = [...users]

    // Apply search
    if (searchTerm) {
      result = result.filter(
        (user) =>
          user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Apply filters
    if (filters.role) {
      result = result.filter((user) => user.role === filters.role)
    }

    if (filters.status) {
      result = result.filter((user) => user.status === filters.status)
    }

    if (filters.registrationDate) {
      const filterDate = new Date(filters.registrationDate)
      result = result.filter((user) => {
        const userDate = new Date(user.registrationDate)
        return userDate >= filterDate
      })
    }

    setFilteredUsers(result)
    setCurrentPage(1) // Reset to first page when filters change
  }, [searchTerm, filters, users])

  // Pagination logic
  const indexOfLastUser = currentPage * usersPerPage
  const indexOfFirstUser = indexOfLastUser - usersPerPage
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser)
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage)

  // Handle select all checkbox
  useEffect(() => {
    if (currentUsers.length > 0) {
      const allCurrentSelected = currentUsers.every((user) => selectedUsers.includes(user.id))
      setIsAllSelected(allCurrentSelected)
    }
  }, [selectedUsers, currentUsers])

  // Handle select all
  const handleSelectAll = () => {
    if (!isAllSelected) {
      const currentUserIds = currentUsers.map((user) => user.id)
      setSelectedUsers((prev) => {
        const newSelected = [...prev]
        currentUserIds.forEach((id) => {
          if (!newSelected.includes(id)) {
            newSelected.push(id)
          }
        })
        return newSelected
      })
    } else {
      const currentUserIds = currentUsers.map((user) => user.id)
      setSelectedUsers((prev) => prev.filter((id) => !currentUserIds.includes(id)))
    }
    setIsAllSelected(!isAllSelected)
  }

  // Handle individual checkbox selection
  const handleSelectUser = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId))
    } else {
      setSelectedUsers([...selectedUsers, userId])
    }
  }

  // Handle bulk actions
  const handleBulkAction = (action) => {
    if (selectedUsers.length === 0) {
      showToast("Please select users first", "error")
      return
    }

    let updatedUsers = [...users]

    switch (action) {
      case "block":
        updatedUsers = updatedUsers.map((user) =>
          selectedUsers.includes(user.id) ? { ...user, status: "Blocked" } : user,
        )
        showToast(`${selectedUsers.length} users blocked`, "success")
        break
      case "unblock":
        updatedUsers = updatedUsers.map((user) =>
          selectedUsers.includes(user.id) ? { ...user, status: "Active" } : user,
        )
        showToast(`${selectedUsers.length} users activated`, "success")
        break
      case "delete":
        updatedUsers = updatedUsers.filter((user) => !selectedUsers.includes(user.id))
        showToast(`${selectedUsers.length} users deleted`, "success")
        break
      case "changeRole":
        updatedUsers = updatedUsers.map((user) =>
          selectedUsers.includes(user.id)
            ? { ...user, role: user.role === "User" ? "Service Provider" : "User" }
            : user,
        )
        showToast(`${selectedUsers.length} users' roles updated`, "success")
        break
      default:
        break
    }

    setUsers(updatedUsers)
    setSelectedUsers([])
  }

  // Individual user actions
  const handleViewUser = (user) => {
    setCurrentUser(user)
    setShowViewModal(true)
  }

  const handleEditUser = (user) => {
    setCurrentUser({ ...user })
    setShowEditModal(true)
  }

  const handleToggleUserStatus = (userId) => {
    const updatedUsers = users.map((user) => {
      if (user.id === userId) {
        const newStatus = user.status === "Blocked" ? "Active" : "Blocked"
        showToast(`User ${user.name} ${newStatus === "Blocked" ? "blocked" : "activated"}`, "success")
        return { ...user, status: newStatus }
      }
      return user
    })

    setUsers(updatedUsers)
  }

  const handleDeleteUser = (userId) => {
    setCurrentUser(users.find((user) => user.id === userId))
    setShowDeleteModal(true)
  }

  const confirmDeleteUser = () => {
    const updatedUsers = users.filter((user) => user.id !== currentUser.id)
    setUsers(updatedUsers)
    setShowDeleteModal(false)
    showToast(`User ${currentUser.name} deleted`, "success")
  }

  // Add new user
  const handleAddUser = (newUser) => {
    const highestId = Math.max(...users.map((user) => user.id), 0)
    const userToAdd = {
      ...newUser,
      id: highestId + 1,
      registrationDate: new Date().toISOString().split("T")[0],
    }

    setUsers([...users, userToAdd])
    setShowAddModal(false)
    showToast("New user added successfully", "success")
  }

  // Update user
  const handleUpdateUser = (updatedUser) => {
    const updatedUsers = users.map((user) => (user.id === updatedUser.id ? updatedUser : user))

    setUsers(updatedUsers)
    setShowEditModal(false)
    showToast(`User ${updatedUser.name} updated`, "success")
  }

  // Export users to CSV
  const handleExportUsers = () => {
    const headers = ["ID", "Name", "Email", "Role", "Status", "Registration Date"]
    const csvContent = [
      headers.join(","),
      ...filteredUsers.map((user) =>
        [user.id, user.name, user.email, user.role, user.status, user.registrationDate].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", "users.csv")
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast("Users exported to CSV", "success")
  }

  // Toast notification
  const showToast = (message, type) => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000)
  }

  // Status badge component
  const StatusBadge = ({ status }) => {
    let badgeClass = ""

    switch (status) {
      case "Active":
        badgeClass = "status-badge status-active"
        break
      case "Blocked":
        badgeClass = "status-badge status-blocked"
        break
      case "Pending":
        badgeClass = "status-badge status-pending"
        break
      default:
        badgeClass = "status-badge"
    }

    return <span className={badgeClass}>{status}</span>
  }

  

  return (
    <div className="app-containerdash">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "expanded" : "collapsed"}`}>
        <div className="sidebar-header">
          <img className={`logo ${!sidebarOpen && "hidden"}`} src="/Images/QRSdark.jpg" alt="Logo" />
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="toggle-button">
            {sidebarOpen ? <X className="icon" /> : <Menu className="icon" />}
          </button>
        </div>
        
        <nav className="sidebar-nav">
  {/* Dashboard - for all roles */}
  <a
    href="#"
    onClick={() => setActiveTab("Dashboard")}
    className={`nav-item ${activeTab === "Dashboard" ? "active" : ""}`}
  >
    <LayoutDashboard className="icon" />
    {sidebarOpen && <span className="nav-text">Dashboard</span>}
  </a>

  {/* Users - only for admin */}
  {user?.role === "admin" && (
    <a
      href="#"
      onClick={() => setActiveTab("Users")}
      className={`nav-item ${activeTab === "Users" ? "active" : ""}`}
    >
      <Users className="icon" />
      {sidebarOpen && <span className="nav-text">Users</span>}
    </a>
  )}

  {/* Services - only for providers */}
  {user?.role === "serviceProvider" && (
    <a
      href="#"
      onClick={() => setActiveTab("Services")}
      className={`nav-item ${activeTab === "Services" ? "active" : ""}`}
    >
      <Layers className="icon" />
      {sidebarOpen && <span className="nav-text">Services</span>}
    </a>
  )}

  {/* Bookings - for all roles */}
  <a
    href="#"
    onClick={() => setActiveTab("Bookings")}
    className={`nav-item ${activeTab === "Bookings" ? "active" : ""}`}
  >
    <FileUser className="icon" />
    {sidebarOpen && <span className="nav-text">Bookings</span>}
  </a>

  {/* Messages - for all roles */}
  <a
    href="#"
    onClick={() => setActiveTab("Messages")}
    className={`nav-item ${activeTab === "Messages" ? "active" : ""}`}
  >
    <MessagesSquare className="icon" />
    {sidebarOpen && <span className="nav-text">Messages</span>}
  </a>

  {/* Earnings - only for providers */}
  {user?.role === "serviceProvider" && (
    <a
      href="#"
      onClick={() => setActiveTab("Earnings")}
      className={`nav-item ${activeTab === "Earnings" ? "active" : ""}`}
    >
      <TrendingUp className="icon" />
      {sidebarOpen && <span className="nav-text">Earnings</span>}
    </a>
  )}
</nav>
  
<div className="logout-container">
  <a 
    href="#" 
    className={`logout-link ${!sidebarOpen && "centered"}`}
    onClick={(e) => {
      e.preventDefault();
      logout();
    }}
  >
    <LogOut className="icon" />
    {sidebarOpen && <span className="logout-text">Logout</span>}
  </a>
</div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="header">
          <div className="header-container">
           <LoggedInNavbar />
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="dashboard-content">
          {activeTab === "Dashboard" && (
            <>
              {/* Stats Grid */}
              <div className="stats-grid">
                {[
                  {
                    title: "Total Revenue",
                    value: "$54,239",
                    change: "+12.5%",
                    icon: Wallet,
                    gradient: "purple-pink",
                  },
                  {
                    title: "Sales",
                    value: "2,345",
                    change: "+23.1%",
                    icon: TrendingUp,
                    gradient: "blue-cyan",
                  },
                  {
                    title: "Active Users",
                    value: "12,789",
                    change: "-2.4%",
                    icon: Users2,
                    gradient: "orange-red",
                  },
                  {
                    title: "Orders",
                    value: "478",
                    change: "+17.8%",
                    icon: ShoppingCart,
                    gradient: "green-emerald",
                  },
                ].map((stat, index) => (
                  <div key={index} className={`stat-card ${stat.gradient}`}>
                    <div className="stat-card-inner">
                      <div className="stat-header">
                        <div className="stat-icon-container">
                          <stat.icon className="stat-icon" />
                        </div>
                        <div className="stat-change">
                          {stat.change.startsWith("+") ? (
                            <ArrowUpRight className="change-icon" />
                          ) : (
                            <ArrowDownRight className="change-icon" />
                          )}
                          <span className="change-text">{stat.change}</span>
                        </div>
                      </div>
                      <h3 className="stat-value">{stat.value}</h3>
                      <p className="stat-title">{stat.title}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Section */}
              <div className="charts-grid">
                <div className="chart-card">
                  <div className="chart-header">
                    <h2 className="chart-title">Sales Overview</h2>
                    <select className="chart-select">
                      <option>Last 7 days</option>
                      <option>Last 30 days</option>
                      <option>Last 90 days</option>
                    </select>
                  </div>
                  <div className="chart-placeholder">
                    <div className="chart-placeholder-content">
                      <BarChart2 className="chart-placeholder-icon" />
                      <p className="chart-placeholder-text">Sales chart visualization goes here</p>
                    </div>
                  </div>
                </div>

                <div className="chart-card">
                  <h2 className="chart-title">Recent Activity</h2>
                  <div className="activity-list">
                    {[
                      {
                        title: "New order received",
                        time: "2 hours ago",
                        description: "Order #38294 from John Smith",
                      },
                      {
                        title: "Payment processed",
                        time: "5 hours ago",
                        description: "Payment for order #38293 confirmed",
                      },
                      {
                        title: "New customer registered",
                        time: "6 hours ago",
                        description: "Sarah Johnson created an account",
                      },
                      {
                        title: "Product stock update",
                        time: "8 hours ago",
                        description: "Item #4872 stock decreased by 5",
                      },
                    ].map((activity, index) => (
                      <div key={index} className="activity-item">
                        <div className="activity-indicator"></div>
                        <div className="activity-content">
                          <h4 className="activity-title">{activity.title}</h4>
                          <p className="activity-description">{activity.description}</p>
                          <span className="activity-time">{activity.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Users Tab */}
          {activeTab === "Users" && (
            <div className="users-tab">
              {/* Action bar */}
              <div className="action-bar">
                {/* Search */}
                <div className="search-container">
                  <input
                    type="text"
                    placeholder="Search by name or email"
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="search-icon" />
                </div>

                {/* Filters */}
                <div className="filter-container">
                  {/* Role filter */}
                  <select
                    className="filter-select"
                    value={filters.role}
                    onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                  >
                    <option value="">All Roles</option>
                    <option value="User">User</option>
                    <option value="Service Provider">Service Provider</option>
                  </select>

                  {/* Status filter */}
                  <select
                    className="filter-select"
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  >
                    <option value="">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Pending">Pending</option>
                  </select>

                  {/* Date filter */}
                  <div className="date-filter">
                    <input
                      type="date"
                      className="filter-date"
                      value={filters.registrationDate}
                      onChange={(e) => setFilters({ ...filters, registrationDate: e.target.value })}
                    />
                    {filters.registrationDate && (
                      <button
                        onClick={() => setFilters({ ...filters, registrationDate: "" })}
                        className="clear-date-btn"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="action-buttons">
                  <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
                    <Plus size={16} />
                    <span>Add User</span>
                  </button>

                  <button onClick={handleExportUsers} className="btn btn-secondary">
                    <Download size={16} />
                    <span>Export</span>
                  </button>
                </div>
              </div>

              {/* Bulk actions */}
              {selectedUsers.length > 0 && (
                <div className="bulk-actions">
                  <span className="selected-count">{selectedUsers.length} selected</span>
                  <div className="bulk-buttons">
                    <button onClick={() => handleBulkAction("block")} className="bulk-btn">
                      Block
                    </button>
                    <button onClick={() => handleBulkAction("unblock")} className="bulk-btn">
                      Activate
                    </button>
                    <button onClick={() => handleBulkAction("changeRole")} className="bulk-btn">
                      Toggle Role
                    </button>
                    <button onClick={() => handleBulkAction("delete")} className="bulk-btn bulk-btn-delete">
                      Delete
                    </button>
                  </div>
                </div>
              )}

              {/* Users table */}
              <div className="table-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={isAllSelected}
                          onChange={handleSelectAll}
                          className="checkbox"
                        />
                      </th>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Registration Date</th>
                      <th className="actions-header">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentUsers.length > 0 ? (
                      currentUsers.map((user) => (
                        <tr key={user.id} className="table-row">
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedUsers.includes(user.id)}
                              onChange={() => handleSelectUser(user.id)}
                              className="checkbox"
                            />
                          </td>
                          <td className="user-id">{user.id}</td>
                          <td className="user-name">{user.name}</td>
                          <td className="user-email">{user.email}</td>
                          <td className="user-role">{user.role}</td>
                          <td>
                            <StatusBadge status={user.status} />
                          </td>
                          <td className="user-date">{user.registrationDate}</td>
                          <td className="user-actions">
                            <div className="action-icons">
                              <button onClick={() => handleViewUser(user)} className="action-icon" title="View">
                                <Eye size={18} />
                              </button>
                              <button onClick={() => handleEditUser(user)} className="action-icon" title="Edit">
                                <Edit size={18} />
                              </button>
                              <button
                                onClick={() => handleToggleUserStatus(user.id)}
                                className="action-icon"
                                title={user.status === "Blocked" ? "Unblock" : "Block"}
                              >
                                {user.status === "Blocked" ? <Unlock size={18} /> : <Lock size={18} />}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="action-icon delete-icon"
                                title="Delete"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="no-users">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="pagination">
                <div className="per-page-selector">
                  <select
                    className="per-page-select"
                    value={usersPerPage}
                    onChange={(e) => setUsersPerPage(Number(e.target.value))}
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="20">20</option>
                  </select>
                  <span className="per-page-label">per page</span>
                </div>

                <div className="pagination-controls">
                  <span className="pagination-info">
                    {indexOfFirstUser + 1}-{Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length}
                  </span>
                  <div className="pagination-buttons">
                    <button
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className={`pagination-btn ${currentPage === 1 ? "pagination-btn-disabled" : ""}`}
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages || totalPages === 0}
                      className={`pagination-btn ${currentPage === totalPages || totalPages === 0 ? "pagination-btn-disabled" : ""}`}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Services Tab */}
          {activeTab === "Services" && (
           
              <ServicesTab />
           
          )}
         
          {/* Bookings Tab */}
          {activeTab === "Bookings" && (
                         <BookingsTab />
                     )}

          {/* Messages Tab */}
          {activeTab === "Messages" && (
            <div
              className="messages-container-wrapper"
              style={{ backgroundColor: "#1A1F2B", borderRadius: "12px", padding: "20px" }}
            >
            <MessagesTab />
            </div>
          )}


        </div>
      </main>

      {/* View User Modal */}
      {showViewModal && currentUser && (
        <div className="modal-overlay">
          <div className="user-modal">
            <div className="user-modal-content">
              <h2 className="user-modal-title">User Details</h2>
              <div className="user-details">
                <div className="detail-item">
                  <p className="detail-label">ID</p>
                  <p className="detail-value">{currentUser.id}</p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Name</p>
                  <p className="detail-value">{currentUser.name}</p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Email</p>
                  <p className="detail-value">{currentUser.email}</p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Role</p>
                  <p className="detail-value">{currentUser.role}</p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Status</p>
                  <StatusBadge status={currentUser.status} />
                </div>
                <div className="detail-item">
                  <p className="detail-label">Registration Date</p>
                  <p className="detail-value">{currentUser.registrationDate}</p>
                </div>
              </div>
              <div className="user-modal-footer">
                <button onClick={() => setShowViewModal(false)} className="btn btn-primary">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && currentUser && (
        <div className="modal-overlay">
          <div className="user-modal">
            <div className="user-modal-content">
              <h2 className="user-modal-title">Edit User</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleUpdateUser(currentUser)
                }}
              >
                <div className="form-fields">
                  <div className="form-field">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      value={currentUser.name}
                      onChange={(e) => setCurrentUser({ ...currentUser, name: e.target.value })}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      value={currentUser.email}
                      onChange={(e) => setCurrentUser({ ...currentUser, email: e.target.value })}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Role</label>
                    <select
                      value={currentUser.role}
                      onChange={(e) => setCurrentUser({ ...currentUser, role: e.target.value })}
                      className="form-select"
                    >
                      <option value="User">User</option>
                      <option value="Service Provider">Service Provider</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Status</label>
                    <select
                      value={currentUser.status}
                      onChange={(e) => setCurrentUser({ ...currentUser, status: e.target.value })}
                      className="form-select"
                    >
                      <option value="Active">Active</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && currentUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-content">
              <h2 className="modal-title">Confirm Delete</h2>
              <p className="modal-text">
                Are you sure you want to delete user <span className="bold-text">{currentUser.name}</span>? This action
                cannot be undone.
              </p>
              <div className="modal-footer">
                <button onClick={() => setShowDeleteModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button onClick={confirmDeleteUser} className="btn btn-delete">
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="user-modal">
            <div className="user-modal-content">
              <h2 className="user-modal-title">Add New User</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const formData = new FormData(e.target)
                  const newUser = {
                    name: formData.get("name"),
                    email: formData.get("email"),
                    role: formData.get("role"),
                    status: formData.get("status"),
                  }
                  handleAddUser(newUser)
                }}
              >
                <div className="form-fields">
                  <div className="form-field">
                    <label className="form-label">Name</label>
                    <input type="text" name="name" className="form-input" required />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email</label>
                    <input type="email" name="email" className="form-input" required />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Role</label>
                    <select name="role" className="form-select" defaultValue="User">
                      <option value="User">User</option>
                      <option value="Service Provider">Service Provider</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Status</label>
                    <select name="status" className="form-select" defaultValue="Active">
                      <option value="Active">Active</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add User
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  )
}

export default Dashboard
