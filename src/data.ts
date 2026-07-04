import { FamilyMember } from './types';

// App data containing initial demo lists for tabs and fallback styling
export const IMAGES = {
  amma: '',
  distinguishedMan: '',
  suresh: '',
  priya: '',
  vikram: '',
  patriarch: '',
  calendarElder: '',
  galleryElders: '',
  weddingDress: '',
};

// Initial family announcements / feed
export const INITIAL_FEED: any[] = [];

// Initial family chat room messages
export const INITIAL_MESSAGES: any[] = [];

export const DEFAULT_CHAT_THREADS = {
  general: [
    { id: 'gen-1', author: 'Suresh Nimmagadda', text: 'Good morning everyone! Hope everyone in Hyderabad and San Jose is doing well.', date: '08:30 AM' },
    { id: 'gen-2', author: 'Priya Nimmagadda', text: 'Morning Uncle! Just finished a long work sprint here. It is late evening in California.', date: '08:32 AM' },
    { id: 'gen-3', author: 'Vijay Nimmagadda', text: 'Hey Priya, Suresh! I just pushed updates to our Family Tree tab. Let me know if the mother/father nodes show up correctly.', date: '08:35 AM' },
    { id: 'gen-4', author: 'Amma (Sita Nimmagadda)', text: 'Hello children! Vijay, the tree looks wonderful. So easy to see how Suresh and I are connected to grandfather.', date: '08:42 AM' }
  ],
  amma: [
    { id: 'amm-1', author: 'Amma (Sita Nimmagadda)', text: 'Hello beta! Have you had lunch yet? I completed the weeding in our mango grove today.', date: 'Yesterday' },
    { id: 'amm-2', author: 'Vijay Nimmagadda', text: 'Yes Amma, ate some curd rice. Garden is looking wonderful!', date: 'Yesterday' }
  ],
  priya: [
    { id: 'pri-1', author: 'Priya Nimmagadda', text: 'Vijay, can you double check grandfather’s birth year on the tree? I think it was 1928, not 1930.', date: '2 days ago' },
    { id: 'pri-2', author: 'Vijay Nimmagadda', text: 'Sure Priya! I will research it in Savitri grandmother’s diary.', date: '2 days ago' }
  ],
  suresh: [
    { id: 'sur-1', author: 'Suresh Nimmagadda', text: 'Vijay, our next family chess game is pending! Get ready to defend your knight.', date: '3 days ago' }
  ],
  vikram: [
    { id: 'vik-1', author: 'Vikram Nimmagadda', text: 'Bro! London is brilliant! Visited the British Library today. Found some early 20th-century maps of Andhra spice trades.', date: '4 days ago' }
  ]
};

// Initial Shared Photo Gallery
export const INITIAL_GALLERY: any[] = [];

// Shared Family Calendar Events
export const INITIAL_EVENTS: any[] = [];

export const DEFAULT_MEMBERS: FamilyMember[] = [
  { id: 'mem-1', name: 'Vijay Nimmagadda', relation: 'Self', avatar: '', birthYear: 1982, isAlive: true, email: 'vijay.nimmagadda@gmail.com', phone: '+91 98480 22338', location: 'Hyderabad, India', bio: 'Keeper of the family archives.', motherId: 'mem-2' },
  { id: 'mem-2', name: 'Amma (Sita Nimmagadda)', relation: 'Mother', avatar: '', birthYear: 1958, isAlive: true, email: 'sita.nimmagadda@family.com', location: 'Visakhapatnam, India', bio: 'Avid organic gardener.' },
  { id: 'mem-3', name: 'Suresh Nimmagadda', relation: 'Uncle', avatar: '', birthYear: 1961, isAlive: true, phone: '+91 99890 44552', location: 'Bangalore, India', bio: 'Senior chess mentor.' },
  { id: 'mem-4', name: 'Priya Nimmagadda', relation: 'Sister', avatar: '', birthYear: 1985, isAlive: true, email: 'priya.nimmagadda@gmail.com', location: 'San Jose, CA', bio: 'Software architect.', motherId: 'mem-2' },
  { id: 'mem-5', name: 'Vikram Nimmagadda', relation: 'Brother', avatar: '', birthYear: 1990, isAlive: true, location: 'London, UK', bio: 'History buff.', motherId: 'mem-2' }
];


