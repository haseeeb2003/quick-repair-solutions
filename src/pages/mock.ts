import { Job, Message, Booking } from './types';

export const jobs: Job[] = [
  {
    id: 1,
    customer: "Rahul S.",
    service: "AC Repair",
    status: "in-progress",
    time: "Today, 2-4 PM",
    amount: 120,
    address: "123 Main St, Apt 4B, New York, NY 10001",
    phone: "+1 (555) 123-4567",
    email: "rahul.s@email.com",
    description: "AC not cooling properly, making unusual noise",
    notes: [
      "Customer reported issue started 2 days ago",
      "Previous maintenance was 6 months ago",
      "Unit is 3 years old"
    ]
  },
  {
    id: 2,
    customer: "Sarah M.",
    service: "Electrical Wiring",
    status: "upcoming",
    time: "Tomorrow, 10-12 AM",
    amount: 85,
    address: "456 Park Ave, Suite 7, New York, NY 10002",
    phone: "+1 (555) 234-5678",
    email: "sarah.m@email.com",
    description: "Need to install new outlets in home office",
    notes: [
      "Requires 4 new outlets",
      "Customer working from home - flexible timing",
      "Has all necessary permits"
    ]
  },
  {
    id: 3,
    customer: "John D.",
    service: "Plumbing",
    status: "completed",
    time: "Yesterday, 3-5 PM",
    amount: 150,
    address: "789 Broadway, New York, NY 10003",
    phone: "+1 (555) 345-6789",
    email: "john.d@email.com",
    description: "Kitchen sink leaking, low water pressure",
    notes: [
      "Fixed pipe under sink",
      "Replaced old faucet",
      "Recommended water filter installation"
    ]
  }
];

export const messages: Message[] = [
  {
    id: 1,
    sender: "Neha M.",
    preview: "Can we reschedule the appointment to next week?",
    unread: true,
    timestamp: "10:30 AM",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces",
    messages: [
      {
        id: 1,
        content: "Hi! I need to reschedule my appointment for next week if possible.",
        timestamp: "10:28 AM",
        isProvider: false
      },
      {
        id: 2,
        content: "The current timing doesn't work for me anymore.",
        timestamp: "10:29 AM",
        isProvider: false
      },
      {
        id: 3,
        content: "Can we reschedule the appointment to next week?",
        timestamp: "10:30 AM",
        isProvider: false
      }
    ]
  },
  {
    id: 2,
    sender: "Alex K.",
    preview: "Thanks for the quick service!",
    unread: false,
    timestamp: "Yesterday",
    avatar: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&h=100&fit=crop&crop=faces",
    messages: [
      {
        id: 1,
        content: "Thank you for coming over to fix the electrical issue.",
        timestamp: "Yesterday, 2:30 PM",
        isProvider: false
      },
      {
        id: 2,
        content: "Everything is working perfectly now!",
        timestamp: "Yesterday, 2:31 PM",
        isProvider: false
      },
      {
        id: 3,
        content: "You're welcome! Don't hesitate to reach out if you need any further assistance.",
        timestamp: "Yesterday, 2:45 PM",
        isProvider: true
      },
      {
        id: 4,
        content: "Thanks for the quick service!",
        timestamp: "Yesterday, 2:50 PM",
        isProvider: false
      }
    ]
  },
  {
    id: 3,
    sender: "Maria R.",
    preview: "Is it possible to get an earlier slot?",
    unread: true,
    timestamp: "Yesterday",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop&crop=faces",
    messages: [
      {
        id: 1,
        content: "Hello! I was wondering if there's any possibility to get an earlier appointment slot?",
        timestamp: "Yesterday, 4:15 PM",
        isProvider: false
      },
      {
        id: 2,
        content: "The current booking is for next week, but I have an urgent situation.",
        timestamp: "Yesterday, 4:16 PM",
        isProvider: false
      }
    ]
  }
];

export const bookings: Booking[] = [
  {
    id: 1,
    customer: "Mike R.",
    service: "Electrical Inspection",
    date: "2024-03-20",
    timeSlot: "09:00-11:00",
    status: "confirmed"
  },
  {
    id: 2,
    customer: "Lisa P.",
    service: "AC Maintenance",
    date: "2024-03-21",
    timeSlot: "14:00-16:00",
    status: "pending"
  }
];

export const earningsData = [
  { month: 'Jan', amount: 3200 },
  { month: 'Feb', amount: 4100 },
  { month: 'Mar', amount: 3800 },
  { month: 'Apr', amount: 4500 },
  { month: 'May', amount: 5200 },
  { month: 'Jun', amount: 4800 }
];

export const initialMessages = [
  { id: 1, text: "Hello, is this service available?", sender: "User" },
];