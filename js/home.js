/**
 * ConnecFriend - Home Page Logic (js/home.js)
 * Implements:
 * 1. Feed from friends with: friend's name, profile pic, time since friend's last login, and news content
 * 2. Friends list sorted by latest login timestamp
 * 3. Rating system (1: Stupid, 2: Cool, 3: Trustworthy) with visual icons
 * 4. News sharing with "all friends" or "some friends" selection
 * 5. Like and Dislike toggle with dynamic count
 * 6. Invitation system with ignore-list check and error handling
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Session check
  const currentUser = getActiveUser();
  if (!currentUser) {
    window.location.href = 'index.html';
    return;
  }

  // DOM Elements
  const navUserAvatar = document.getElementById('navUserAvatar');
  const navUserName = document.getElementById('navUserName');
  const logoutBtn = document.getElementById('logoutBtn');
  const sideUserAvatar = document.getElementById('sideUserAvatar');
  const sideUserName = document.getElementById('sideUserName');
  const sideUserBio = document.getElementById('sideUserBio');
  const sideFriendCount = document.getElementById('sideFriendCount');
  const sidePostCount = document.getElementById('sidePostCount');
  const postCreatorAvatar = document.getElementById('postCreatorAvatar');
  const friendsActivityList = document.getElementById('friendsActivityList');
  const feedStream = document.getElementById('feedStream');
  const feedCountBadge = document.getElementById('feedCountBadge');
  const inviteMembersList = document.getElementById('inviteMembersList');
  const inviteAlertContainer = document.getElementById('inviteAlertContainer');

  // Post Creator DOM
  const createPostForm = document.getElementById('createPostForm');
  const postContentInput = document.getElementById('postContentInput');
  const audienceAllRadio = document.getElementById('audienceAll');
  const audienceSomeRadio = document.getElementById('audienceSome');
  const someFriendsContainer = document.getElementById('someFriendsContainer');
  const someFriendsChecklist = document.getElementById('someFriendsChecklist');
  const postAlert = document.getElementById('postAlert');

  // Setup current user details
  navUserAvatar.src = currentUser.avatar;
  navUserName.textContent = currentUser.name;
  sideUserAvatar.src = currentUser.avatar;
  sideUserName.textContent = currentUser.name;
  sideUserBio.textContent = currentUser.bio;
  postCreatorAvatar.src = currentUser.avatar;

  // Logout handler
  logoutBtn.addEventListener('click', () => {
    clearActiveUser();
    window.location.href = 'index.html';
  });

  // Audience selector radio change
  audienceAllRadio.addEventListener('change', () => {
    someFriendsContainer.classList.add('d-none');
  });

  audienceSomeRadio.addEventListener('change', () => {
    someFriendsContainer.classList.remove('d-none');
    renderSomeFriendsChecklist();
  });

  function renderSomeFriendsChecklist() {
    const db = getDB();
    const user = getActiveUser();
    someFriendsChecklist.innerHTML = '';
    const friends = db.users.filter(u => user.friends.includes(u.id));

    if (friends.length === 0) {
      someFriendsChecklist.innerHTML = '<span class="text-muted small">No friends connected yet to select.</span>';
      return;
    }

    friends.forEach(f => {
      const wrapper = document.createElement('div');
      wrapper.className = 'form-check form-check-inline';
      wrapper.innerHTML = `
        <input class="form-check-input specific-friend-cb" type="checkbox" id="cb_${f.id}" value="${f.id}">
        <label class="form-check-label small" for="cb_${f.id}">${f.name}</label>
      `;
      someFriendsChecklist.appendChild(wrapper);
    });
  }

  // Toast utility
  function showToast(message) {
    const toastEl = document.getElementById('appToast');
    const toastMsg = document.getElementById('toastMsg');
    toastMsg.textContent = message;
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
  }

  // -------------------------------------------------------------
  // Requirement 3: Friends List Ordered by Login Time (Latest First)
  // Requirement 6: Rating on scale 1 to 3 (Stupid, Cool, Trustworthy)
  // -------------------------------------------------------------
  function renderFriendsActivity() {
    const db = getDB();
    const user = getActiveUser();
    friendsActivityList.innerHTML = '';

    const friends = db.users.filter(u => user.friends.includes(u.id));

    // Update mini stats
    sideFriendCount.textContent = friends.length;
    const myPosts = db.posts.filter(p => p.authorId === user.id);
    sidePostCount.textContent = myPosts.length;

    if (friends.length === 0) {
      friendsActivityList.innerHTML = `
        <div class="text-center p-3 text-muted small bg-light rounded">
          <i class="bi bi-people mb-2 fs-4 d-block"></i>
          No friends added yet.<br>Invite members below!
        </div>
      `;
      return;
    }

    // Sort friends by last login time descending (Latest first)
    friends.sort((a, b) => new Date(b.lastLogin) - new Date(a.lastLogin));

    friends.forEach(friend => {
      const currentRating = user.ratings[friend.id] || 0;
      
      const item = document.createElement('div');
      item.className = 'p-2 rounded border bg-light';

      item.innerHTML = `
        <div class="d-flex align-items-center gap-2 mb-2">
          <img src="${friend.avatar}" class="cf-avatar-sm" alt="${friend.name}">
          <div class="flex-grow-1 overflow-hidden">
            <h6 class="mb-0 fw-semibold text-truncate small">${friend.name}</h6>
            <div class="cf-login-badge mt-1" title="Last logged in: ${new Date(friend.lastLogin).toLocaleTimeString()}">
              <span class="cf-status-dot"></span>
              <span>Logged in: <strong>${timeAgo(friend.lastLogin)}</strong></span>
            </div>
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center pt-1 border-top">
          <span class="text-muted" style="font-size: 0.72rem;">Rate friend:</span>
          <div class="cf-rating-group">
            <button type="button" class="cf-rating-btn rate-action ${currentRating === 1 ? 'active-stupid' : ''}" data-fid="${friend.id}" data-rating="1" title="1 - Stupid">
              🥴 <span>1</span>
            </button>
            <button type="button" class="cf-rating-btn rate-action ${currentRating === 2 ? 'active-cool' : ''}" data-fid="${friend.id}" data-rating="2" title="2 - Cool">
              😎 <span>2</span>
            </button>
            <button type="button" class="cf-rating-btn rate-action ${currentRating === 3 ? 'active-trustworthy' : ''}" data-fid="${friend.id}" data-rating="3" title="3 - Trustworthy">
              🤝 <span>3</span>
            </button>
          </div>
        </div>
      `;

      friendsActivityList.appendChild(item);
    });

    // Attach event listeners for rating buttons
    friendsActivityList.querySelectorAll('.rate-action').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const friendId = btn.dataset.fid;
        const ratingVal = parseInt(btn.dataset.rating, 10);
        handleRateFriend(friendId, ratingVal);
      });
    });
  }

  // Handle rating a friend (1: Stupid, 2: Cool, 3: Trustworthy)
  function handleRateFriend(friendId, ratingValue) {
    const db = getDB();
    const user = getActiveUser();

    // Toggle or set rating
    if (user.ratings[friendId] === ratingValue) {
      delete user.ratings[friendId]; // Remove rating if clicked again
      showToast('Rating removed.');
    } else {
      user.ratings[friendId] = ratingValue;
      const ratingLabels = { 1: 'Stupid 🥴', 2: 'Cool 😎', 3: 'Trustworthy 🤝' };
      showToast(`Rated friend as ${ratingLabels[ratingValue]}`);
    }

    // Update in database
    const dbUser = db.users.find(u => u.id === user.id);
    if (dbUser) {
      dbUser.ratings = user.ratings;
      saveDB(db);
    }

    renderFriendsActivity();
    renderFeed();
  }

  // -------------------------------------------------------------
  // Requirement 4: News Feed Stream
  // Requirements: Friend name, Profile Pic, News content, and Time since last login
  // Requirement 8: Like & Dislike with count
  // -------------------------------------------------------------
  function renderFeed() {
    const db = getDB();
    const user = getActiveUser();
    feedStream.innerHTML = '';

    // Eligible authors: user's friends and the user themselves
    const eligibleAuthors = [user.id, ...user.friends];

    // Filter posts: author in friends list or self, and audience match
    const visiblePosts = db.posts.filter(p => {
      if (!eligibleAuthors.includes(p.authorId)) return false;

      // Visibility filter
      if (p.visibility === 'all') return true;
      if (p.authorId === user.id) return true; // Author can always see their post
      if (Array.isArray(p.sharedWith) && p.sharedWith.includes(user.id)) return true;
      return false;
    });

    // Sort posts newest first
    visiblePosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    feedCountBadge.textContent = `${visiblePosts.length} Updates`;

    if (visiblePosts.length === 0) {
      feedStream.innerHTML = `
        <div class="card cf-card p-5 text-center text-muted">
          <i class="bi bi-chat-square-text fs-1 mb-2 text-primary opacity-50"></i>
          <h5>No news updates yet</h5>
          <p class="small">Share your first news update above or invite friends to see their posts!</p>
        </div>
      `;
      return;
    }

    visiblePosts.forEach(post => {
      const author = db.users.find(u => u.id === post.authorId);
      if (!author) return;

      const isSelf = author.id === user.id;
      const authorRating = user.ratings[author.id];
      let ratingBadge = '';
      if (authorRating === 1) {
        ratingBadge = '<span class="cf-rated-tag stupid"><span class="me-1">🥴</span>Stupid</span>';
      } else if (authorRating === 2) {
        ratingBadge = '<span class="cf-rated-tag cool"><span class="me-1">😎</span>Cool</span>';
      } else if (authorRating === 3) {
        ratingBadge = '<span class="cf-rated-tag trustworthy"><span class="me-1">🤝</span>Trustworthy</span>';
      }

      // Likes / Dislikes state
      const hasLiked = post.likes && post.likes.includes(user.id);
      const hasDisliked = post.dislikes && post.dislikes.includes(user.id);
      const likeCount = post.likes ? post.likes.length : 0;
      const dislikeCount = post.dislikes ? post.dislikes.length : 0;

      // Audience label
      const audienceBadge = post.visibility === 'some'
        ? `<span class="badge bg-light text-secondary border small"><i class="bi bi-people-fill me-1"></i>Selected Friends</span>`
        : `<span class="badge bg-light text-secondary border small"><i class="bi bi-globe2 me-1"></i>All Friends</span>`;

      const card = document.createElement('article');
      card.className = 'card cf-card cf-feed-card p-3 mb-3';
      card.innerHTML = `
        <div class="d-flex justify-content-between align-items-start mb-2">
          <div class="d-flex align-items-center gap-3">
            <img src="${author.avatar}" alt="${author.name}" class="cf-avatar-md">
            <div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <span class="fw-bold text-dark">${author.name}</span>
                ${isSelf ? '<span class="badge bg-primary-subtle text-primary small">You</span>' : ''}
                ${ratingBadge}
              </div>
              <div class="d-flex align-items-center gap-2 mt-1 flex-wrap">
                <!-- Explicit Assignment Requirement: Time since last log in of the author -->
                <span class="cf-login-badge" title="Author last login time">
                  <span class="cf-status-dot"></span>
                  Last log in: <strong>${timeAgo(author.lastLogin)}</strong>
                </span>
                <span class="text-muted" style="font-size: 0.75rem;">• Posted ${timeAgo(post.createdAt)}</span>
              </div>
            </div>
          </div>
          <div>${audienceBadge}</div>
        </div>

        <div class="py-2 text-dark" style="white-space: pre-wrap; font-size: 0.95rem; line-height: 1.55;">
          ${escapeHtml(post.content)}
        </div>

        <!-- Like / Dislike reaction bar with counts -->
        <div class="d-flex align-items-center justify-content-between pt-2 border-top mt-2">
          <div class="d-flex gap-2">
            <button type="button" class="cf-action-btn like-btn ${hasLiked ? 'active-like' : ''}" data-pid="${post.id}">
              <i class="bi ${hasLiked ? 'bi-hand-thumbs-up-fill' : 'bi-hand-thumbs-up'}"></i>
              <span>Like (${likeCount})</span>
            </button>
            <button type="button" class="cf-action-btn dislike-btn ${hasDisliked ? 'active-dislike' : ''}" data-pid="${post.id}">
              <i class="bi ${hasDisliked ? 'bi-hand-thumbs-down-fill' : 'bi-hand-thumbs-down'}"></i>
              <span>Dislike (${dislikeCount})</span>
            </button>
          </div>

          <a href="messages.html?user=${author.id}" class="btn btn-sm btn-light border rounded-pill px-3 text-secondary" title="Send Private Message">
            <i class="bi bi-chat-text me-1 text-primary"></i> Message
          </a>
        </div>
      `;

      feedStream.appendChild(card);
    });

    // Attach reaction listeners
    feedStream.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', () => handleReaction(btn.dataset.pid, 'like'));
    });
    feedStream.querySelectorAll('.dislike-btn').forEach(btn => {
      btn.addEventListener('click', () => handleReaction(btn.dataset.pid, 'dislike'));
    });
  }

  // Like / Dislike logic
  function handleReaction(postId, type) {
    const db = getDB();
    const user = getActiveUser();
    const post = db.posts.find(p => p.id === postId);
    if (!post) return;

    if (!post.likes) post.likes = [];
    if (!post.dislikes) post.dislikes = [];

    const likeIndex = post.likes.indexOf(user.id);
    const dislikeIndex = post.dislikes.indexOf(user.id);

    if (type === 'like') {
      if (likeIndex > -1) {
        // Toggle off
        post.likes.splice(likeIndex, 1);
      } else {
        // Add like, remove dislike if present
        post.likes.push(user.id);
        if (dislikeIndex > -1) post.dislikes.splice(dislikeIndex, 1);
      }
    } else if (type === 'dislike') {
      if (dislikeIndex > -1) {
        // Toggle off
        post.dislikes.splice(dislikeIndex, 1);
      } else {
        // Add dislike, remove like if present
        post.dislikes.push(user.id);
        if (likeIndex > -1) post.likes.splice(likeIndex, 1);
      }
    }

    saveDB(db);
    renderFeed();
  }

  // -------------------------------------------------------------
  // Requirement 7: News Sharing (All friends or Some friends)
  // -------------------------------------------------------------
  createPostForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const content = postContentInput.value.trim();

    // Error handling
    if (!content) {
      postAlert.textContent = 'Please type your news or update before sharing!';
      postAlert.classList.remove('d-none');
      return;
    }

    const audience = document.querySelector('input[name="shareAudience"]:checked').value;
    let selectedFriends = [];

    if (audience === 'some') {
      const checkedBoxes = document.querySelectorAll('.specific-friend-cb:checked');
      if (checkedBoxes.length === 0) {
        postAlert.textContent = 'Please choose at least one friend to share this update with!';
        postAlert.classList.remove('d-none');
        return;
      }
      selectedFriends = Array.from(checkedBoxes).map(cb => cb.value);
    }

    postAlert.classList.add('d-none');

    const db = getDB();
    const user = getActiveUser();

    const newPost = {
      id: 'p_' + Date.now(),
      authorId: user.id,
      content: content,
      createdAt: new Date().toISOString(),
      visibility: audience,
      sharedWith: selectedFriends,
      likes: [],
      dislikes: []
    };

    db.posts.unshift(newPost);
    saveDB(db);

    // Reset Form
    postContentInput.value = '';
    audienceAllRadio.checked = true;
    someFriendsContainer.classList.add('d-none');
    showToast('News update shared successfully!');

    renderFeed();
  });

  // -------------------------------------------------------------
  // Requirement 5: Invitation with Ignore List check and Error Handling
  // -------------------------------------------------------------
  function renderInviteList() {
    const db = getDB();
    const user = getActiveUser();
    inviteMembersList.innerHTML = '';

    // Non-friends (excluding current user)
    const nonFriends = db.users.filter(u => u.id !== user.id && !user.friends.includes(u.id));

    if (nonFriends.length === 0) {
      inviteMembersList.innerHTML = '<span class="text-muted small">You are connected with all members!</span>';
      return;
    }

    nonFriends.forEach(member => {
      const isIgnored = member.ignoreList && member.ignoreList.includes(user.id);

      const item = document.createElement('div');
      item.className = 'd-flex align-items-center justify-content-between p-2 rounded bg-light border';

      item.innerHTML = `
        <div class="d-flex align-items-center gap-2 overflow-hidden">
          <img src="${member.avatar}" class="cf-avatar-sm" alt="${member.name}">
          <div class="overflow-hidden">
            <h6 class="mb-0 small fw-semibold text-truncate">${member.name}</h6>
            <small class="text-muted" style="font-size: 0.72rem;">${member.occupation || 'Member'}</small>
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill invite-btn px-2 py-1" data-mid="${member.id}" style="font-size: 0.78rem;">
          <i class="bi bi-person-plus"></i> Invite
        </button>
      `;

      inviteMembersList.appendChild(item);
    });

    // Attach invite button listeners
    inviteMembersList.querySelectorAll('.invite-btn').forEach(btn => {
      btn.addEventListener('click', () => handleInvite(btn.dataset.mid));
    });
  }

  function handleInvite(targetUserId) {
    const db = getDB();
    const user = getActiveUser();
    const targetUser = db.users.find(u => u.id === targetUserId);

    if (!targetUser) return;

    inviteAlertContainer.innerHTML = '';

    // Critical Requirement: If target user marked sender in ignore list -> CANNOT SEND
    if (targetUser.ignoreList && targetUser.ignoreList.includes(user.id)) {
      inviteAlertContainer.innerHTML = `
        <div class="alert alert-danger py-2 px-3 small alert-dismissible fade show" role="alert">
          <i class="bi bi-slash-circle-fill me-1"></i>
          <strong>Request Failed!</strong> ${targetUser.name} has placed you on their ignore list. Friend invitation cannot be delivered.
          <button type="button" class="btn-close btn-close-white p-2" data-bs-dismiss="alert"></button>
        </div>
      `;
      return;
    }

    // Success: Connect as friends mutual or add to user's friends list
    const dbCurrentUser = db.users.find(u => u.id === user.id);
    if (!dbCurrentUser.friends.includes(targetUserId)) {
      dbCurrentUser.friends.push(targetUserId);
    }
    if (!targetUser.friends.includes(user.id)) {
      targetUser.friends.push(user.id);
    }

    saveDB(db);

    inviteAlertContainer.innerHTML = `
      <div class="alert alert-success py-2 px-3 small alert-dismissible fade show" role="alert">
        <i class="bi bi-check-circle-fill me-1"></i>
        <strong>Connected!</strong> Friend invitation accepted. You and ${targetUser.name} are now friends!
        <button type="button" class="btn-close p-2" data-bs-dismiss="alert"></button>
      </div>
    `;

    // Refresh UI
    renderFriendsActivity();
    renderFeed();
    renderInviteList();
    renderSomeFriendsChecklist();
  }

  // HTML escape helper
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Initial UI Render
  renderFriendsActivity();
  renderFeed();
  renderInviteList();
});
