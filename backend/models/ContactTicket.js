const mongoose = require('mongoose');

const ContactTicketSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phoneOrEmail: { type: String, required: true, trim: true },
    roleType: {
      type: String,
      enum: ['client', 'laborer', 'general'],
      default: 'general'
    },
    category: { type: String, default: 'General Help' },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ContactTicket', ContactTicketSchema);
