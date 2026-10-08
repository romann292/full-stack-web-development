/**
 * ConnecFriend - Private Messaging Logic (js/messages.js)
 * Implements:
 * 1. Directory of all members (both friends and non-friend members)
 * 2. Filtering by All, Friends, and Other Members
 * 3. Two-way message exchange stored in localStorage
 * 4. Automatic response simulation for interactive demonstration during viva
 */

document.addEventListener('DOMContentLoaded', () => {
  const currentUser = getActiveUser();
  if (!currentUser) {
    window.location.href = 'index.html';
    return;
  }

  // DOM Elements
  const logoutBtn = document.getElementById('logoutBtn');
  const contactsList = document.getElementById('contactsList');
  const memberSearchInput = document.getElementById('memberSearchInput');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const chatPartnerAvatar = document.getElementById('chatPartnerAvatar');
  const chatPartnerName = document.getElementById('chatPartnerName');
  const chatPartnerBadge = document.getElementById('chatPartnerBadge');
  const chatPartnerStatus = document.getElementById('chatPartnerStatus');
  const chatMessagesStream = document.getElementById('chatMessagesStream');
  const sendMessageForm = document.getElementById('sendMessageForm');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');

  let activeChatPartnerId = null;
  let activeFilter = 'all';

  // Logout
  logoutBtn.addEventListener('click', () => {
    clearActiveUser();
    window.location.href = 'index.html';
  });

  // Filter Buttons
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderContacts();
    });
  });

  // Search input
  memberSearchInput.addEventListener('input', () => {
    renderContacts();
  });

  // Check URL query parameters for preselected user
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedUserId = urlParams.get('user');

  // -------------------------------------------------------------
  // Render Contacts Directory
  // -------------------------------------------------------------
  function renderContacts() {
    const db = getDB();
    const user = getActiveUser();
    contactsList.innerHTML = '';

    const searchQuery = memberSearchInput.value.toLowerCase().trim();

    // All users except current user
    let members = db.users.filter(u => u.id !== user.id);

    // Apply Filter (All, Friends, Other Members)
    if (activeFilter === 'friends') {
      members = members.filter(u => user.friends.includes(u.id));
    } else if (activeFilter === 'others') {
      members = members.filter(u => !user.friends.includes(u.id));
    }

    // Apply Search
    if (searchQuery) {
      members = members.filter(u =>
        u.name.toLowerCase().includes(searchQuery) ||
        u.username.toLowerCase().includes(searchQuery)
      );
    }

    if (members.length === 0) {
      contactsList.innerHTML = `
        <div class="text-center text-muted small p-4">
          No members found matching criteria.
        </div>
      `;
      return;
    }

    members.forEach(member => {
      const isFriend = user.friends.includes(member.id);
      const isActive = member.id === activeChatPartnerId;

      // Find last message between these two
      const conversationMsgs = db.messages.filter(m =>
        (m.senderId === user.id && m.receiverId === member.id) ||
        (m.senderId === member.id && m.receiverId === user.id)
      );
      const lastMsg = conversationMsgs.length > 0 ? conversationMsgs[conversationMsgs.length - 1] : null;

      const item = document.createElement('div');
      item.className = `cf-member-item d-flex align-items-center gap-2 mb-1 ${isActive ? 'active' : ''}`;
      item.dataset.uid = member.id;

      item.innerHTML = `
        <div class="position-relative">
          <img src="${member.avatar}" class="cf-avatar-sm" alt="${member.name}">
        </div>
        <div class="flex-grow-1 overflow-hidden">
          <div class="d-flex justify-content-between align-items-center">
            <h6 class="mb-0 small fw-bold text-truncate">${member.name}</h6>
            ${isFriend
              ? '<span class="badge bg-success-subtle text-success" style="font-size: 0.65rem;">Friend</span>'
              : '<span class="badge bg-secondary-subtle text-secondary" style="font-size: 0.65rem;">Other Member</span>'
            }
          </div>
          <small class="text-muted d-block text-truncate" style="font-size: 0.75rem;">
            ${lastMsg ? (lastMsg.senderId === user.id ? 'You: ' : '') + lastMsg.text : 'No messages yet'}
          </small>
        </div>
      `;

      item.addEventListener('click', () => {
        selectChatPartner(member.id);
      });

      contactsList.appendChild(item);
    });
  }

  // -------------------------------------------------------------
  // Select Contact & Load Chat History
  // -------------------------------------------------------------
  function selectChatPartner(partnerId) {
    activeChatPartnerId = partnerId;
    const db = getDB();
    const user = getActiveUser();
    const partner = db.users.find(u => u.id === partnerId);
    if (!partner) return;

    const isFriend = user.friends.includes(partner.id);

    // Update Header
    chatPartnerAvatar.src = partner.avatar;
    chatPartnerName.textContent = partner.name;
    chatPartnerBadge.textContent = isFriend ? 'Friend' : 'Other Member';
    chatPartnerBadge.className = isFriend
      ? 'badge bg-success-subtle text-success small'
      : 'badge bg-secondary-subtle text-secondary small';
    chatPartnerStatus.textContent = `Last seen: ${timeAgo(partner.lastLogin)}`;

    // Enable inputs
    messageInput.disabled = false;
    sendBtn.disabled = false;
    messageInput.focus();

    renderContacts();
    renderChatMessages();
  }

  // Render chat messages
  function renderChatMessages() {
    if (!activeChatPartnerId) return;

    const db = getDB();
    const user = getActiveUser();
    chatMessagesStream.innerHTML = '';

    // Filter messages for current pair
    const conversation = db.messages.filter(m =>
      (m.senderId === user.id && m.receiverId === activeChatPartnerId) ||
      (m.senderId === activeChatPartnerId && m.receiverId === user.id)
    );

    if (conversation.length === 0) {
      chatMessagesStream.innerHTML = `
        <div class="text-center text-muted my-auto">
          <i class="bi bi-chat-heart text-primary fs-2 mb-2 d-block"></i>
          <p class="small mb-0">No message history yet.<br>Say hello to start the conversation!</p>
        </div>
      `;
      return;
    }

    conversation.forEach(msg => {
      const isOutgoing = msg.senderId === user.id;
      const bubble = document.createElement('div');
      bubble.className = `cf-msg-bubble ${isOutgoing ? 'cf-msg-outgoing' : 'cf-msg-incoming'}`;

      bubble.innerHTML = `
        <div>${escapeHtml(msg.text)}</div>
        <span class="cf-msg-time">${timeAgo(msg.timestamp)}</span>
      `;

      chatMessagesStream.appendChild(bubble);
    });

    // Scroll to bottom
    chatMessagesStream.scrollTop = chatMessagesStream.scrollHeight;
  }

  // -------------------------------------------------------------
  // Send Message
  // -------------------------------------------------------------
  sendMessageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !activeChatPartnerId) return;

    const db = getDB();
    const user = getActiveUser();

    const newMsg = {
      id: 'm_' + Date.now(),
      senderId: user.id,
      receiverId: activeChatPartnerId,
      text: text,
      timestamp: new Date().toISOString()
    };

    db.messages.push(newMsg);
    saveDB(db);

    messageInput.value = '';
    renderChatMessages();
    renderContacts();

    // Simulated interactive reply for viva demonstration
    simulateReply(activeChatPartnerId, text);
  });

  function simulateReply(partnerId, sentText) {
    const db = getDB();
    const partner = db.users.find(u => u.id === partnerId);
    if (!partner) return;

    // Small delay to simulate real network response
    setTimeout(() => {
      // Check if user is still on same conversation
      if (activeChatPartnerId !== partnerId) return;

      const responses = [
        `Thanks for your message! Got it: "${sentText}".`,
        `Hey, glad to hear from you! How is your Web Development assignment going?`,
        `That sounds great! ConnecFriend makes it super easy to chat.`,
        `Nice talking with you! Let's stay in touch.`
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];

      const freshDb = getDB();
      const replyMsg = {
        id: 'm_reply_' + Date.now(),
        senderId: partnerId,
        receiverId: currentUser.id,
        text: randomResponse,
        timestamp: new Date().toISOString()
      };

      freshDb.messages.push(replyMsg);
      saveDB(freshDb);

      renderChatMessages();
      renderContacts();
    }, 1200);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Initial render
  renderContacts();

  // If preselected user from URL exists, select them
  if (preselectedUserId) {
    selectChatPartner(preselectedUserId);
  } else {
    // Select first contact by default if available
    const db = getDB();
    const firstOther = db.users.find(u => u.id !== currentUser.id);
    if (firstOther) {
      selectChatPartner(firstOther.id);
    }
  }
});
