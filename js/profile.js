/**
 * ConnecFriend - Profile Page Logic (js/profile.js)
 * Implements:
 * 1. View current user personal information and profile picture
 * 2. List of all friends with their information and current ratings
 * 3. Rating updates for friends (1: Stupid, 2: Cool, 3: Trustworthy)
 * 4. Ignore list management (for Viva demonstration of the invitation blocking feature)
 */

document.addEventListener('DOMContentLoaded', () => {
  const currentUser = getActiveUser();
  if (!currentUser) {
    window.location.href = 'index.html';
    return;
  }

  // DOM elements
  const profileAvatar = document.getElementById('profileAvatar');
  const profileName = document.getElementById('profileName');
  const profileUsername = document.getElementById('profileUsername');
  const profileBio = document.getElementById('profileBio');
  const profileEmail = document.getElementById('profileEmail');
  const profileOccupation = document.getElementById('profileOccupation');
  const profileLocation = document.getElementById('profileLocation');
  const profileLastLogin = document.getElementById('profileLastLogin');
  const friendsCountBadge = document.getElementById('friendsCountBadge');
  const friendsListContainer = document.getElementById('friendsListContainer');
  const ignoreListContainer = document.getElementById('ignoreListContainer');
  const logoutBtn = document.getElementById('logoutBtn');

  // Populate Personal Details
  profileAvatar.src = currentUser.avatar;
  profileName.textContent = currentUser.name;
  profileUsername.textContent = `@${currentUser.username}`;
  profileBio.textContent = currentUser.bio;
  profileEmail.textContent = currentUser.email;
  profileOccupation.textContent = currentUser.occupation || 'Member';
  profileLocation.textContent = currentUser.location || 'Not Specified';
  profileLastLogin.textContent = `${timeAgo(currentUser.lastLogin)} (${new Date(currentUser.lastLogin).toLocaleTimeString()})`;

  // Logout
  logoutBtn.addEventListener('click', () => {
    clearActiveUser();
    window.location.href = 'index.html';
  });

  // Toast utility
  function showToast(message) {
    const toastEl = document.getElementById('appToast');
    const toastMsg = document.getElementById('toastMsg');
    toastMsg.textContent = message;
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
  }

  // -------------------------------------------------------------
  // Render Friends List with Ratings
  // -------------------------------------------------------------
  function renderFriends() {
    const db = getDB();
    const user = getActiveUser();
    friendsListContainer.innerHTML = '';

    const friends = db.users.filter(u => user.friends.includes(u.id));
    friendsCountBadge.textContent = `${friends.length} Friends`;

    if (friends.length === 0) {
      friendsListContainer.innerHTML = `
        <div class="col-12">
          <div class="card cf-card p-5 text-center text-muted">
            <i class="bi bi-people fs-1 text-primary mb-2 opacity-50"></i>
            <h5>No friends in your list yet</h5>
            <p class="small">Head over to the <a href="home.html">Home Feed</a> to invite members to your circle.</p>
          </div>
        </div>
      `;
      return;
    }

    friends.forEach(friend => {
      const currentRating = user.ratings[friend.id] || 0;
      
      let ratingBadge = '<span class="text-muted small">Not rated</span>';
      if (currentRating === 1) {
        ratingBadge = '<span class="cf-rated-tag stupid">🥴 Stupid (1)</span>';
      } else if (currentRating === 2) {
        ratingBadge = '<span class="cf-rated-tag cool">😎 Cool (2)</span>';
      } else if (currentRating === 3) {
        ratingBadge = '<span class="cf-rated-tag trustworthy">🤝 Trustworthy (3)</span>';
      }

      const col = document.createElement('div');
      col.className = 'col-12 col-md-6';
      col.innerHTML = `
        <div class="card cf-card p-3 h-100">
          <div class="d-flex align-items-center gap-3 mb-2">
            <img src="${friend.avatar}" class="cf-avatar-md" alt="${friend.name}">
            <div class="flex-grow-1 overflow-hidden">
              <h6 class="fw-bold mb-0 text-truncate">${friend.name}</h6>
              <small class="text-muted d-block text-truncate">${friend.occupation || friend.email}</small>
              <div class="cf-login-badge mt-1">
                <span class="cf-status-dot"></span>
                <span>Active: ${timeAgo(friend.lastLogin)}</span>
              </div>
            </div>
          </div>

          <div class="d-flex justify-content-between align-items-center my-2 p-2 bg-light rounded">
            <span class="small text-muted fw-semibold">Current Rating:</span>
            <div>${ratingBadge}</div>
          </div>

          <!-- Interactive Rating Control -->
          <div class="d-flex justify-content-between align-items-center pt-2 border-top">
            <span class="text-muted small">Update rating:</span>
            <div class="cf-rating-group">
              <button type="button" class="cf-rating-btn prof-rate-btn ${currentRating === 1 ? 'active-stupid' : ''}" data-fid="${friend.id}" data-rating="1" title="1 - Stupid">
                🥴 <span>1</span>
              </button>
              <button type="button" class="cf-rating-btn prof-rate-btn ${currentRating === 2 ? 'active-cool' : ''}" data-fid="${friend.id}" data-rating="2" title="2 - Cool">
                😎 <span>2</span>
              </button>
              <button type="button" class="cf-rating-btn prof-rate-btn ${currentRating === 3 ? 'active-trustworthy' : ''}" data-fid="${friend.id}" data-rating="3" title="3 - Trustworthy">
                🤝 <span>3</span>
              </button>
            </div>
          </div>

          <div class="mt-3 d-flex gap-2">
            <a href="messages.html?user=${friend.id}" class="btn btn-sm btn-outline-primary flex-fill rounded-pill">
              <i class="bi bi-chat-text me-1"></i> Send Message
            </a>
          </div>
        </div>
      `;

      friendsListContainer.appendChild(col);
    });

    // Rating event listeners
    friendsListContainer.querySelectorAll('.prof-rate-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const friendId = btn.dataset.fid;
        const ratingVal = parseInt(btn.dataset.rating, 10);
        handleRateFriend(friendId, ratingVal);
      });
    });
  }

  function handleRateFriend(friendId, ratingVal) {
    const db = getDB();
    const user = getActiveUser();

    if (user.ratings[friendId] === ratingVal) {
      delete user.ratings[friendId];
      showToast('Rating cleared.');
    } else {
      user.ratings[friendId] = ratingVal;
      const labels = { 1: 'Stupid 🥴', 2: 'Cool 😎', 3: 'Trustworthy 🤝' };
      showToast(`Updated rating to ${labels[ratingVal]}`);
    }

    const dbUser = db.users.find(u => u.id === user.id);
    if (dbUser) {
      dbUser.ratings = user.ratings;
      saveDB(db);
    }

    renderFriends();
  }

  // -------------------------------------------------------------
  // Ignore List Visualizer & Manager (For Viva Demonstrations)
  // -------------------------------------------------------------
  function renderIgnoreList() {
    const db = getDB();
    const user = getActiveUser();
    ignoreListContainer.innerHTML = '';

    if (!user.ignoreList || user.ignoreList.length === 0) {
      ignoreListContainer.innerHTML = `
        <div class="text-muted small p-2 bg-light rounded text-center">
          No users ignored.
        </div>
      `;
    } else {
      user.ignoreList.forEach(ignoredId => {
        const ignoredUser = db.users.find(u => u.id === ignoredId);
        if (!ignoredUser) return;

        const row = document.createElement('div');
        row.className = 'd-flex align-items-center justify-content-between p-2 bg-light rounded border';
        row.innerHTML = `
          <div class="d-flex align-items-center gap-2">
            <img src="${ignoredUser.avatar}" class="cf-avatar-sm" alt="${ignoredUser.name}">
            <span class="small fw-semibold">${ignoredUser.name}</span>
          </div>
          <button type="button" class="btn btn-sm btn-link text-danger p-0 unignore-btn" data-uid="${ignoredUser.id}">
            Unignore
          </button>
        `;
        ignoreListContainer.appendChild(row);
      });

      ignoreListContainer.querySelectorAll('.unignore-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.uid;
          const dbCurrentUser = db.users.find(u => u.id === user.id);
          dbCurrentUser.ignoreList = dbCurrentUser.ignoreList.filter(id => id !== targetId);
          saveDB(db);
          showToast('User removed from ignore list.');
          renderIgnoreList();
        });
      });
    }

    // Add un-ignored user dropdown to test easily
    const candidateMembers = db.users.filter(u => u.id !== user.id && !user.ignoreList.includes(u.id));
    if (candidateMembers.length > 0) {
      const selectWrapper = document.createElement('div');
      selectWrapper.className = 'mt-2 pt-2 border-top';
      selectWrapper.innerHTML = `
        <div class="input-group input-group-sm">
          <select id="addIgnoreSelect" class="form-select form-select-sm">
            <option value="">+ Ignore a user (Test)</option>
            ${candidateMembers.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}
          </select>
          <button class="btn btn-outline-danger btn-sm" id="btnAddToIgnore" type="button">Add</button>
        </div>
      `;
      ignoreListContainer.appendChild(selectWrapper);

      document.getElementById('btnAddToIgnore').addEventListener('click', () => {
        const selVal = document.getElementById('addIgnoreSelect').value;
        if (!selVal) return;
        const dbCurrentUser = db.users.find(u => u.id === user.id);
        if (!dbCurrentUser.ignoreList) dbCurrentUser.ignoreList = [];
        dbCurrentUser.ignoreList.push(selVal);
        saveDB(db);
        showToast('Added user to ignore list.');
        renderIgnoreList();
      });
    }
  }

  // Initial render
  renderFriends();
  renderIgnoreList();
});
