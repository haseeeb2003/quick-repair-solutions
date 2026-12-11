import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));
const Conversation = require(path.join(root, 'backend', 'models', 'Conversation'));
const Message = require(path.join(root, 'backend', 'models', 'Message'));
const Notification = require(path.join(root, 'backend', 'models', 'Notification'));

await mongoose.connect(process.env.MONGO_URI);

const ali = await User.findOne({ email: 'ali.client@qrs.pk' });
const sana = await User.findOne({ email: 'sana.client@qrs.pk' });
const ahmed = await User.findOne({ phoneNumber: '03001110004' });
const jabbar = await User.findOne({ phoneNumber: '03001110005' });

if (!ali || !ahmed || !jabbar) {
  throw new Error('Required seeded users (Ali, Ahmed Khan, Abdul Jabbar) not found');
}

const booking1041 = await Booking.findOne({ bookingCode: 'QR-1041' });
const booking1039 = await Booking.findOne({ bookingCode: 'QR-1039' });
const booking1042 = await Booking.findOne({ bookingCode: 'QR-1042' });

// Refresh booking1041 ETA timestamp so countdown is fresh
const etaTarget = new Date(Date.now() + 20 * 60 * 1000);
if (booking1041) {
  booking1041.status = 'en_route';
  booking1041.etaMinutes = 20;
  booking1041.expectedArrivalAt = etaTarget;
  await booking1041.save();
}

await Message.deleteMany({});
await Conversation.deleteMany({});
await Notification.deleteMany({});

const minAgo = (m) => new Date(Date.now() - m * 60 * 1000);

// 1. Thread: Ali Raza <-> Ahmed Khan (Linked to QR-1041, active 20m ETA)
const convAliAhmed = await Conversation.create({
  participants: [ali._id, ahmed._id],
  linkedBooking: booking1041 ? booking1041._id : null,
  lastMessageText: 'Service provider arriving in ~20 mins',
  lastMessageType: 'eta_update',
  lastMessageAt: minAgo(2),
  unreadCounts: {
    [String(ali._id)]: 1,
    [String(ahmed._id)]: 0
  },
  activeEta: {
    minutes: 20,
    expectedArrivalAt: etaTarget,
    statusText: 'Service provider arriving in ~20 mins',
    updatedAt: minAgo(2),
    updatedBy: ahmed._id
  }
});

await Message.insertMany([
  {
    conversation: convAliAhmed._id,
    sender: ali._id,
    messageType: 'text',
    text: 'Assalam-o-Alaikum Ahmed sahib, our main distribution board breaker keeps tripping when kitchen appliances run.',
    readBy: [ali._id, ahmed._id],
    createdAt: minAgo(28),
    updatedAt: minAgo(28)
  },
  {
    conversation: convAliAhmed._id,
    sender: ahmed._id,
    messageType: 'text',
    text: 'Wa-Alaikum-Assalam! I have packed my digital clamp meter and genuine 32A breakers. Please drop your doorstep location pin here on QuickRepair.',
    readBy: [ali._id, ahmed._id],
    createdAt: minAgo(22),
    updatedAt: minAgo(22)
  },
  {
    conversation: convAliAhmed._id,
    sender: ali._id,
    messageType: 'location',
    text: 'Exact house entrance pin shared',
    locationPin: {
      lat: 24.9212,
      lng: 67.0931,
      addressLabel: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal, Karachi',
      landmark: 'Near Practical Center, second street on right'
    },
    readBy: [ali._id, ahmed._id],
    createdAt: minAgo(16),
    updatedAt: minAgo(16)
  },
  {
    conversation: convAliAhmed._id,
    sender: ahmed._id,
    messageType: 'call_log',
    text: 'Platform Voice Call · 1m 42s',
    callLog: {
      status: 'completed',
      durationSec: 102,
      initiatedBy: ahmed._id
    },
    readBy: [ali._id, ahmed._id],
    createdAt: minAgo(9),
    updatedAt: minAgo(9)
  },
  {
    conversation: convAliAhmed._id,
    sender: ahmed._id,
    messageType: 'eta_update',
    text: 'Service provider arriving in ~20 mins',
    etaUpdate: {
      minutes: 20,
      expectedArrivalAt: etaTarget,
      statusLabel: 'Service provider arriving in ~20 mins'
    },
    readBy: [ahmed._id],
    createdAt: minAgo(2),
    updatedAt: minAgo(2)
  }
]);

// 2. Thread: Ali Raza <-> Abdul Jabbar (Linked to QR-1039)
const convAliJabbar = await Conversation.create({
  participants: [ali._id, jabbar._id],
  linkedBooking: booking1039 ? booking1039._id : null,
  lastMessageText: 'Confirmed! I will bring PPRC fittings and automatic float switch tomorrow evening.',
  lastMessageType: 'text',
  lastMessageAt: minAgo(45),
  unreadCounts: {
    [String(ali._id)]: 0,
    [String(jabbar._id)]: 0
  }
});

await Message.insertMany([
  {
    conversation: convAliJabbar._id,
    sender: ali._id,
    messageType: 'text',
    text: 'Hello Abdul Jabbar sahib, scheduled tomorrow evening for the overhead tank float valve and kitchen mixer tap.',
    readBy: [ali._id, jabbar._id],
    createdAt: minAgo(60),
    updatedAt: minAgo(60)
  },
  {
    conversation: convAliJabbar._id,
    sender: jabbar._id,
    messageType: 'text',
    text: 'Confirmed! I will bring PPRC fittings and automatic float switch tomorrow evening.',
    readBy: [ali._id, jabbar._id],
    createdAt: minAgo(45),
    updatedAt: minAgo(45)
  }
]);

// 3. Thread: Sana Tariq <-> Ahmed Khan (Linked to QR-1042)
if (sana) {
  const convSanaAhmed = await Conversation.create({
    participants: [sana._id, ahmed._id],
    linkedBooking: booking1042 ? booking1042._id : null,
    lastMessageText: 'Hi Ahmed, please confirm if tomorrow morning works for our solar inverter changeover check.',
    lastMessageType: 'text',
    lastMessageAt: minAgo(14),
    unreadCounts: {
      [String(sana._id)]: 0,
      [String(ahmed._id)]: 1
    }
  });

  await Message.create({
    conversation: convSanaAhmed._id,
    sender: sana._id,
    messageType: 'text',
    text: 'Hi Ahmed, please confirm if tomorrow morning works for our solar inverter changeover check.',
    readBy: [sana._id],
    createdAt: minAgo(14),
    updatedAt: minAgo(14)
  });

  await Notification.create({
    recipient: ahmed._id,
    actor: sana._id,
    type: 'new_message',
    title: 'New message from Sana Tariq',
    body: 'Hi Ahmed, please confirm if tomorrow morning works for our solar inverter changeover check.',
    linkUrl: `/messages/${convSanaAhmed._id}`,
    isRead: false,
    createdAt: minAgo(14)
  });
}

// Notifications for Ali Raza & Ahmed Khan
await Notification.insertMany([
  {
    recipient: ali._id,
    actor: ahmed._id,
    type: 'eta_updated',
    title: 'Live ETA update from Ahmed Khan',
    body: 'Service provider arriving in ~20 mins · Booking #QR-1041',
    linkUrl: `/messages/${convAliAhmed._id}`,
    isRead: false,
    createdAt: minAgo(2)
  },
  {
    recipient: ali._id,
    actor: jabbar._id,
    type: 'booking_status',
    title: 'Booking #QR-1039 confirmed by Abdul Jabbar',
    body: 'Visit & Fault Diagnosis · Evening (4 PM – 8 PM)',
    linkUrl: '/dashboard',
    isRead: false,
    createdAt: minAgo(44)
  },
  {
    recipient: ahmed._id,
    actor: ali._id,
    type: 'new_message',
    title: 'Ali Raza shared a location pin',
    body: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal, Karachi',
    linkUrl: `/messages/${convAliAhmed._id}`,
    isRead: false,
    createdAt: minAgo(16)
  }
]);

console.log('Seeded Phase 3 protected conversations, location pin, call log, live ETA & notifications!');
await mongoose.disconnect();
