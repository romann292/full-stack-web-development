/**
 * ConnecFriend - Seed & State Management (data.js)
 * User: Roman Fatima
 * Friends: Wania, Insha, Aniqa, Sana
 * Avatars: Cartoon characters
 */

const STORAGE_KEY = 'connecfriend_db_v2';
const SESSION_KEY = 'connecfriend_active_user_v2';

// Initial pre-populated data with Roman Fatima and friends
const defaultData = {
  users: [
    {
      id: 'u1',
      username: 'roman',
      password: 'password123',
      name: 'Roman Fatima',
      email: 'roman.fatima@connecfriend.net',
      bio: 'Computer Science student at Air University Islamabad. Passionate about web development, UI design, and creative coding.',
      occupation: 'CS Student / Web Developer',
      location: 'Islamabad, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Roman&backgroundColor=ffd5dc',
      lastLogin: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      friends: ['u2', 'u3', 'u4', 'u5'],
      // Friends ratings given by Roman Fatima: (1: Stupid 🥴, 2: Cool 😎, 3: Trustworthy 🤝)
      ratings: {
        u2: 3, // Wania: Trustworthy
        u3: 2, // Insha: Cool
        u4: 3, // Aniqa: Trustworthy
        u5: 2  // Sana: Cool
      },
      ignoreList: []
    },
    {
      id: 'u2',
      username: 'wania',
      password: 'password123',
      name: 'Wania Tariq',
      email: 'wania.t@connecfriend.net',
      bio: 'UI/UX enthusiast who loves pastel themes, responsive layouts, and digital art.',
      occupation: 'UI Designer',
      location: 'Islamabad, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Wania&backgroundColor=b6e3f4',
      lastLogin: new Date(Date.now() - 4 * 60 * 1000).toISOString(), // 4 mins ago (Latest login)
      friends: ['u1', 'u3', 'u4'],
      ratings: { u1: 3, u3: 2 },
      ignoreList: []
    },
    {
      id: 'u3',
      username: 'insha',
      password: 'password123',
      name: 'Insha Rehman',
      email: 'insha.r@connecfriend.net',
      bio: 'Cybersecurity explorer and open-source contributor. Always testing web security protocols.',
      occupation: 'Cybersecurity Specialist',
      location: 'Rawalpindi, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Insha&backgroundColor=c0aede',
      lastLogin: new Date(Date.now() - 25 * 60 * 1000).toISOString(), // 25 mins ago
      friends: ['u1', 'u2', 'u5'],
      ratings: { u1: 3, u2: 2 },
      ignoreList: []
    },
    {
      id: 'u4',
      username: 'aniqa',
      password: 'password123',
      name: 'Aniqa Noor',
      email: 'aniqa.n@connecfriend.net',
      bio: 'AI researcher and data scientist experimenting with neural networks and computer vision.',
      occupation: 'Data Scientist',
      location: 'Islamabad, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aniqa&backgroundColor=d1d4f9',
      lastLogin: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45 mins ago
      friends: ['u1', 'u2'],
      ratings: { u1: 3, u2: 2 },
      ignoreList: []
    },
    {
      id: 'u5',
      username: 'sana',
      password: 'password123',
      name: 'Sana Malik',
      email: 'sana.m@connecfriend.net',
      bio: 'Mobile app developer and cloud computing enthusiast. Loving Kotlin and Flutter.',
      occupation: 'Mobile Developer',
      location: 'Lahore, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Sana&backgroundColor=ffdfbf',
      lastLogin: new Date(Date.now() - 90 * 60 * 1000).toISOString(), // 1.5 hours ago
      friends: ['u1', 'u3'],
      ratings: { u1: 2 },
      ignoreList: []
    },
    {
      id: 'u6',
      username: 'hira',
      password: 'password123',
      name: 'Hira Siddiqui',
      email: 'hira.s@connecfriend.net',
      bio: 'DevOps & Cloud architecture specialist. Managing high-scale clusters.',
      occupation: 'Cloud Engineer',
      location: 'Karachi, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Hira&backgroundColor=ffd5dc',
      lastLogin: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
      friends: [],
      ratings: {},
      // Hira has ignored Roman Fatima -> When Roman invites Hira, triggers ignore-list error!
      ignoreList: ['u1']
    },
    {
      id: 'u7',
      username: 'ayesha',
      password: 'password123',
      name: 'Ayesha Khan',
      email: 'ayesha.k@connecfriend.net',
      bio: 'Creative writer & content creator. Sharing inspiring thoughts.',
      occupation: 'Creative Director',
      location: 'Peshawar, Pakistan',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Ayesha&backgroundColor=b6e3f4',
      lastLogin: new Date(Date.now() - 400 * 60 * 1000).toISOString(),
      friends: [],
      ratings: {},
      ignoreList: [] // Has not ignored Roman -> Invite succeeds!
    }
  ],
  posts: [
    {
      id: 'p1',
      authorId: 'u2', // Wania Tariq
      content: 'Just deployed our new modern user experience interface for ConnecFriend! Loving the pastel cartoon avatars and clean responsive grid. What do you all think?',
      createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      visibility: 'all',
      sharedWith: [],
      likes: ['u1', 'u3', 'u4'],
      dislikes: []
    },
    {
      id: 'p2',
      authorId: 'u3', // Insha Rehman
      content: 'Important cybersecurity tip for Web Dev assignment: Always sanitize input fields and escape special characters to prevent XSS attacks! 🔐',
      createdAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      visibility: 'all',
      sharedWith: [],
      likes: ['u1', 'u5'],
      dislikes: []
    },
    {
      id: 'p3',
      authorId: 'u4', // Aniqa Noor
      content: 'Experimenting with cutting-edge multilingual transformers for natural language sentiment classification. The benchmark scores are astounding! 🤖💡',
      createdAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
      visibility: 'some',
      sharedWith: ['u1', 'u2'], // Shared with Roman Fatima & Wania
      likes: ['u1', 'u2'],
      dislikes: []
    },
    {
      id: 'p4',
      authorId: 'u5', // Sana Malik
      content: 'Finished setting up my latest mobile app build with cross-platform widgets. Ready for university testing! 🚀📱',
      createdAt: new Date(Date.now() - 160 * 60 * 1000).toISOString(),
      visibility: 'all',
      sharedWith: [],
      likes: ['u1', 'u3'],
      dislikes: []
    }
  ],
  messages: [
    {
      id: 'm1',
      senderId: 'u2', // Wania
      receiverId: 'u1', // Roman Fatima
      text: 'Hey Roman! Did you check out the new cartoon avatars and feed updates?',
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString()
    },
    {
      id: 'm2',
      senderId: 'u1', // Roman Fatima
      receiverId: 'u2', // Wania
      text: 'Yes Wania, they look super cute and very clean! Exactly what we wanted.',
      timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString()
    },
    {
      id: 'm3',
      senderId: 'u3', // Insha
      receiverId: 'u1', // Roman Fatima
      text: 'Hi Roman! Best of luck for our Web Development CS301 viva presentation! ✨',
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString()
    },
    {
      id: 'm4',
      senderId: 'u6', // Hira (Other member)
      receiverId: 'u1',
      text: 'Hello Roman, saw your profile on ConnecFriend! Good to connect with other CS students.',
      timestamp: new Date(Date.now() - 120 * 60 * 1000).toISOString()
    }
  ]
};

// Initialize DB in localStorage
function getDB() {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
    return defaultData;
  }
  try {
    return JSON.parse(existing);
  } catch (e) {
    console.error('Failed to parse database, resetting to default', e);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
    return defaultData;
  }
}

function saveDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

// Session Helpers
function getActiveUser() {
  const db = getDB();
  const userId = localStorage.getItem(SESSION_KEY);
  if (!userId) {
    // Default to Roman Fatima if not logged in
    return db.users.find(u => u.id === 'u1') || null;
  }
  return db.users.find(u => u.id === userId) || null;
}

function setActiveUser(userId) {
  localStorage.setItem(SESSION_KEY, userId);
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (user) {
    user.lastLogin = new Date().toISOString();
    saveDB(db);
  }
}

function clearActiveUser() {
  localStorage.removeItem(SESSION_KEY);
}

// Time elapsed utility helper
function timeAgo(dateString) {
  const now = new Date();
  const past = new Date(dateString);
  const diffInSeconds = Math.max(0, Math.floor((now - past) / 1000));

  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInSeconds / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
}
