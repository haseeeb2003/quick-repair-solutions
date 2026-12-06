export interface Job {
    id: number;
    customer: string;
    service: string;
    status: 'upcoming' | 'in-progress' | 'completed' | 'cancelled';
    time: string;
    amount?: number;
    address?: string;
    phone?: string;
    email?: string;
    description?: string;
    notes?: string[];
  }
  
  export interface Message {
    id: number;
    sender: string;
    preview: string;
    unread: boolean;
    timestamp: string;
    avatar?: string;
    messages?: ChatMessage[];
  }
  
  export interface ChatMessage {
    id: number;
    content: string;
    timestamp: string;
    isProvider: boolean;
  }
  
  export interface Booking {
    id: number;
    customer: string;
    service: string;
    date: string;
    timeSlot: string;
    status: 'confirmed' | 'pending' | 'cancelled';
  }