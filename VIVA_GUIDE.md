# 🎓 Viva Preparation Guide - ConnecFriend (CS301)

This guide helps you answer any question your instructor asks during the viva evaluation for this assignment.

---

### ❓ Question 1: How did you design the application without a backend server?
**Answer:**
> *"The assignment instructions explicitly state that there should be no server calls and we only need to design the UI. To make all interactive features work realistically (log in, posting news, rating friends, invitations, likes/dislikes, and messaging), I created a mock client-side database in `js/data.js` using the browser's `localStorage`. When the app loads for the first time, it seeds default user accounts, posts, and message records. Any user interaction modifies this state in `localStorage`, so when navigating between pages or refreshing, the state remains intact."*

---

### ❓ Question 2: How does the "Friends ordered by login time" requirement work?
**Answer:**
> *"In `js/home.js`, the function `renderFriendsActivity()` retrieves the logged-in user's friends list and sorts them by their `lastLogin` ISO timestamp in descending order using:*
> ```javascript
> friends.sort((a, b) => new Date(b.lastLogin) - new Date(a.lastLogin));
> ```
> *The friend who logged in most recently appears right at the top of the list, along with their formatted time elapsed (e.g. 'Logged in: 5m ago'). When another user logs in, their `lastLogin` timestamp is updated in `setActiveUser()` in `data.js`."*

---

### ❓ Question 3: How does the News Feed display the "time since last log in" for each friend?
**Answer:**
> *"In `renderFeed()` in `js/home.js`, when rendering each post card, we look up the author of that post from the users list. We then call the `timeAgo(author.lastLogin)` helper function. This displays a prominent status badge on the card showing the exact time elapsed since the author's last login, strictly fulfilling the assignment requirement."*

---

### ❓ Question 4: How does the invitation system handle the ignore list?
**Answer:**
> *"Each user object in `localStorage` has an `ignoreList` array containing the user IDs they have blocked. When user A clicks 'Invite' on user B:
> 1. In `handleInvite()`, the system checks:
>    ```javascript
>    if (targetUser.ignoreList.includes(currentUser.id)) {
>      // Show Error alert: Request cannot be delivered
>      return;
>    }
>    ```
> 2. If user B has added user A to their ignore list (for example, demo user **Hira** has **Roman** on her ignore list), an error alert appears immediately explaining that the invitation cannot be sent.
> 3. If user B has NOT ignored user A (such as **Ayesha**), the request succeeds and they are added as friends.
> 4. Users can also manage and test their own ignore list in `profile.html`."*

---

### ❓ Question 5: How are friend ratings (1 to 3: Stupid, Cool, Trustworthy) implemented?
**Answer:**
> *"Each user maintains a `ratings` dictionary where the keys are friend user IDs and the values are 1, 2, or 3:
> - **1 = Stupid** represented by the 🥴 icon
> - **2 = Cool** represented by the 😎 icon
> - **3 = Trustworthy** represented by the 🤝 icon
> 
> A user can click any of these 3 icons on either the Home feed or the Profile page. The rating updates instantly in `localStorage`, reflecting both in the friend list and on the friend's post cards with distinct colored badges."*

---

### ❓ Question 6: How does sharing news with 'all friends' vs 'some friends' work?
**Answer:**
> *"In the post creation card on `home.html`, there are two radio buttons:
> 1. **All Friends:** Sets `visibility = 'all'`.
> 2. **Some Friends:** Dynamically displays a checklist of the user's current friends. The user selects specific checkboxes. The post is then saved with `visibility = 'some'` and `sharedWith = [friendId1, friendId2, ...]`.
> 
> In `renderFeed()`, posts are filtered so that only eligible recipients can see them:
> ```javascript
> if (p.visibility === 'all') return true;
> if (p.authorId === user.id) return true;
> if (p.sharedWith.includes(user.id)) return true;
> return false;
> ```"*

---

### ❓ Question 7: How are Likes and Dislikes with counts managed?
**Answer:**
> *"Every post object in the database has two arrays: `likes` and `dislikes` storing user IDs who reacted.
> In `handleReaction()` in `js/home.js`:
> - If a user clicks Like, their ID is pushed to `likes` and removed from `dislikes` if present (or toggled off if clicked again).
> - The badge count shows `post.likes.length` and `post.dislikes.length` in real-time."*

---

### ❓ Question 8: Can users send private messages to non-friends as well?
**Answer:**
> *"Yes, the assignment asks that members can send private messages to not only friends but with other members as well.
> On `messages.html`, the left sidebar displays all registered members with filter buttons: **'All'**, **'Friends'**, and **'Other Members'**. Each contact card has a badge indicating their relationship ('Friend' vs 'Other Member'). Clicking any contact opens the chat history and allows sending private messages in real-time."*

---

### ❓ Question 9: Why doesn't the UI look like Facebook, Twitter, or Instagram?
**Answer:**
> *"The instructions penalized UI resemblance to existing platforms. I used:
> - A distinct **Royal Indigo and Electric Violet** color palette instead of Facebook blue, Twitter light-blue/black, or Instagram pink/orange gradients.
> - A clean modular card layout with activity badges and custom rating chips.
> - Bootstrap 5 components customized with `css/style.css` for a unique identity."*
