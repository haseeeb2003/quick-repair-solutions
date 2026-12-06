"use client"

import { useState, useEffect, useRef } from "react"
import { useChat } from "@ai-sdk/react"
import "./messages-tab.css"

export default function Messages() {
  const [activeChat, setActiveChat] = useState(null)
  const [contacts, setContacts] = useState([
    {
      id: 1,
      name: "John Smith",
      role: "Plumber",
      unread: 2,
      lastMessage: "I'll be there at 3pm",
      lastSeen: "2 min ago",
      online: true,
    },
    {
      id: 2,
      name: "Sarah Johnson",
      role: "Electrician",
      unread: 0,
      lastMessage: "The wiring is complete",
      lastSeen: "1 hour ago",
      online: false,
    },
    {
      id: 3,
      name: "Mike Davis",
      role: "Gardener",
      unread: 1,
      lastMessage: "Do you want roses or tulips?",
      lastSeen: "5 min ago",
      online: true,
    },
    {
      id: 4,
      name: "Emma Wilson",
      role: "House Cleaner",
      unread: 0,
      lastMessage: "Finished the upstairs rooms",
      lastSeen: "3 hours ago",
      online: false,
    },
  ])
  const [searchTerm, setSearchTerm] = useState("")
  const [showNotification, setShowNotification] = useState(false)
  const [notificationMessage, setNotificationMessage] = useState("")
  const messagesEndRef = useRef(null)

  const { messages, input, handleInputChange, handleSubmit } = useChat({
    initialMessages: activeChat
      ? [
          { id: "1", role: "user", content: "Hi, I need some help with my service request." },
          { id: "2", role: "assistant", content: "Hello! I'd be happy to help. What can I do for you today?" },
          { id: "3", role: "user", content: "When can you come to fix my issue?" },
          {
            id: "4",
            role: "assistant",
            content: "I can schedule a visit for tomorrow between 2-4pm. Would that work for you?",
          },
          { id: "5", role: "user", content: "Yes, that works perfectly. Thank you!" },
          {
            id: "6",
            role: "assistant",
            content:
              "Great! I've scheduled your appointment. I'll send you a reminder tomorrow morning. Is there anything else you need help with?",
          },
        ]
      : [],
  })

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  const handleChatSelect = (contactId) => {
    setActiveChat(contactId)
    // Mark messages as read when selecting a chat
    setContacts(contacts.map((contact) => (contact.id === contactId ? { ...contact, unread: 0 } : contact)))
  }

  const filteredContacts = contacts.filter(
    (contact) =>
      contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.lastMessage.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleMessageSubmit = (e) => {
    e.preventDefault()
    if (!input.trim()) return

    handleSubmit(e)

    // Simulate receiving a response after sending a message
    setTimeout(() => {
      showNewMessageNotification("New message received")
    }, 3000)
  }

  const showNewMessageNotification = (message) => {
    setNotificationMessage(message)
    setShowNotification(true)
    setTimeout(() => {
      setShowNotification(false)
    }, 3000)
  }

  return (
    <div className="messages-container">
      {showNotification && (
        <div className="notification">
          <div className="notification-icon"></div>
          <p>{notificationMessage}</p>
        </div>
      )}

      <div className="sidebar">
        <div className="sidebar-header">
          <h1>Messages</h1>
        </div>

        <div className="search-container">
         
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="contacts-list">
          {filteredContacts.map((contact) => (
            <div
              key={contact.id}
              className={`contact-item ${activeChat === contact.id ? "active" : ""}`}
              onClick={() => handleChatSelect(contact.id)}
            >
              <div className="contact-avatar" style={{ backgroundColor: getAvatarColor(contact.id) }}>
                {contact.name.charAt(0)}
                {contact.online && <span className="online-indicator"></span>}
              </div>
              <div className="contact-info">
                <div className="contact-header">
                  <h3>{contact.name}</h3>
                  <span className="contact-time">{getTimeString(contact.id)}</span>
                </div>
                <p className="contact-role">{contact.role}</p>
                <div className="contact-footer">
                  <p className="last-message">{contact.lastMessage}</p>
                  {contact.unread > 0 && <span className="unread-badge">{contact.unread}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="chat-main">
        {activeChat ? (
          <>
            <div className="chat-header">
              <div className="chat-header-info">
                <h2>{contacts.find((c) => c.id === activeChat)?.name}</h2>
                <div className="status-indicator">
                  <span
                    className={`status-dot ${contacts.find((c) => c.id === activeChat)?.online ? "online" : "offline"}`}
                  ></span>
                  <p>
                    {contacts.find((c) => c.id === activeChat)?.online
                      ? "Online"
                      : contacts.find((c) => c.id === activeChat)?.lastSeen}
                  </p>
                </div>
              </div>
              <div className="chat-actions">
                <button className="action-button search-chat"></button>
                <button className="action-button more-options"></button>
              </div>
            </div>

            <div className="messages-list">
              <div className="date-divider">
                <span>Today</span>
              </div>
              {messages.map((message, index) => (
                <div
                  key={message.id}
                  className={`message ${message.role === "user" ? "user-message" : "provider-message"}`}
                >
                  {message.role !== "user" && index > 0 && messages[index - 1].role !== message.role && (
                    <div className="avatar-container">
                      <div className="message-avatar">{contacts.find((c) => c.id === activeChat)?.name.charAt(0)}</div>
                    </div>
                  )}
                  <div className="message-bubble">
                    <div className="message-content">{message.content}</div>
                    <div className="message-time">
                      {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      {message.role === "user" && <span className="message-status">✓✓</span>}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form className="message-input-container" onSubmit={handleMessageSubmit}>
              <button type="button" className="attachment-button"></button>
              <div className="input-wrapper">
                <input
                  type="text"
                  placeholder="Type your message..."
                  value={input}
                  onChange={handleInputChange}
                  className="message-input"
                />
              </div>
              <button type="submit" className="send-button">
                <span className="send-icon"></span>
              </button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <div className="empty-state-icon"></div>
            <h2>Select a conversation</h2>
            <p>Choose a contact from the list to start messaging</p>
          </div>
        )}
      </div>
    </div>
  )
}

// Helper functions for visual variety
function getAvatarColor(id) {
  const colors = [
    "linear-gradient(135deg, #4F5D75, #2D3142)",
    "linear-gradient(135deg, #929FB5, #4F5D75)",
    "linear-gradient(135deg, #2D3142, #929FB5)",
    "linear-gradient(135deg, #4F5D75, #929FB5)",
  ]
  return colors[id % colors.length]
}

function getTimeString(id) {
  const times = ["Just now", "5m ago", "2h ago", "1d ago"]
  return times[id % times.length]
}
