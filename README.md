# ConnecFriend - Social Networking UI (CS301 Assignment 1)
**Air University Islamabad Campus**  
**Course:** Full Stack Web Development (CS 301)  
**CLO-1 / GA-2**

---

## 📌 Project Overview
**ConnecFriend** is a distinct, modern user interface for a social networking platform developed using **HTML5, Bootstrap 5, Custom CSS, and Vanilla JavaScript**.

In strict accordance with the assignment guidelines:
1. **Zero UI Resemblance:** The UI has an original, clean royal indigo & violet aesthetic with card surfaces—completely distinct from Facebook, Twitter/X, Instagram, or Orkut.
2. **Framework Compliance:** Built using **Bootstrap 5** framework for grid, forms, navigation, buttons, badges, and modals.
3. **No Backend Required:** All state (users, posts, ratings, messages, ignore lists, login sessions) is simulated and synchronized persistently using browser `localStorage`.
4. **Error Handling & Code Quality:** Proper input validation, defensive checks, and clear alert messages for all scenarios (e.g., credentials, empty inputs, ignore list blocks).

---

## 📁 Directory Structure
```
THEORY ASSIG 1/
│
├── index.html        # Login Page (Sign In, credential validation, demo accounts)
├── home.html         # Home Feed Page (News stream, Friends sorted by login, Ratings, Sharing, Invitations)
├── profile.html      # Profile Page (Personal details, avatar, friends list, ratings, ignore list manager)
├── messages.html     # Private Messaging Page (Chat with friends & other platform members)
│
├── css/
│   └── style.css     # Custom theme styles, branding, and rating badges
│
├── js/
│   ├── data.js       # Mock database seed, localStorage manager, session helper & time utility
│   ├── home.js       # Home feed rendering, news sharing, rating, likes/dislikes, invitation logic
│   ├── profile.js    # User information display, friends rating management, ignore list controls
│   └── messages.js   # Two-way private messaging for friends and non-friend members
│
├── README.md         # Project documentation
└── VIVA_GUIDE.md      # Detailed viva prep with answers to common examiner questions
```

---

## 🚀 How to Run the Application
1. Double click on `index.html` to open it in Google Chrome, Microsoft Edge, or any modern web browser.
2. On the login page, you can use any of the pre-configured accounts:
   - **Username:** `roman` &nbsp;|&nbsp; **Password:** `password123` *(Primary account: Roman Fatima)*
   - **Username:** `wania` &nbsp;|&nbsp; **Password:** `password123` *(Friend: Wania Tariq)*
   - **Username:** `insha` &nbsp;|&nbsp; **Password:** `password123` *(Friend: Insha Rehman)*
   - **Username:** `aniqa` &nbsp;|&nbsp; **Password:** `password123` *(Friend: Aniqa Noor)*
   - **Username:** `sana` &nbsp;|&nbsp; **Password:** `password123` *(Friend: Sana Malik)*
   - **Username:** `hira` &nbsp;|&nbsp; **Password:** `password123` *(Has Roman on ignore list)*
   *(Or click any of the "Quick Demo Accounts" buttons on the login screen to auto-fill)*.
3. Click **"Sign In to ConnecFriend"** to enter the Home Feed.

---

## 🎯 Verification of All Assignment Requirements & Rubrics

| Requirement | Rubric | How It Is Implemented |
|---|:---:|---|
| **Login Page** | 5 Marks | `index.html` with form validation, error alerts on incorrect credentials, session persistence, and logout support. |
| **Profile Page** | 7 Marks | `profile.html` displaying user personal info, bio, email, location, cartoon profile picture, and all friends with their ratings. |
| **Home Page (Sorted Friends)** | 10 Marks | `home.html` displays friends in the order of their site login (`b.lastLogin - a.lastLogin`), with the most recently logged-in friend at the top. |
| **News Feed Requirements** | In Feed | Every post displays: friend's name, cartoon avatar, news text, and the friend's **time since last log in** (e.g. `Last log in: 4m ago`). |
| **Invitation & Ignore List** | 10 Marks | Members can be invited to connect. If the target member has the sender in their `ignoreList` (e.g., Hira has ignored Roman), the request is rejected with a clear error alert. If not ignored (e.g., Ayesha), they connect instantly! |
| **Friend Rating (Scale 1–3)** | 5 Marks | Scale 1 to 3 with custom icons: **1 = Stupid (🥴)**, **2 = Cool (😎)**, **3 = Trustworthy (🤝)**. Can be updated on both Home and Profile pages. |
| **News Sharing (All / Some)** | 10 Marks | Post creation box has option to share with **"All Friends"** or **"Some Friends"** (reveals individual friend checkboxes). Posts respect audience privacy. |
| **Likes & Dislikes with Count** | 10 Marks | Interactive Like / Dislike buttons on every post showing live counts that increment/decrement on toggle. |
| **Private Messaging** | 13 Marks | Dedicated messaging module in `messages.html` allowing communication with **both friends and non-friend members**. |
| **Code Quality & Error Handling** | 15 Marks | Clean modular JavaScript, escaped inputs, comprehensive alerts for invalid inputs, and defensive code. |
| **GUI & Originality** | 15 Marks | Modern Indigo & Violet theme with card elevations, responsive Bootstrap 5 layout, zero resemblance to FB/Twitter/Instagram. |
| **Total** | **100 Marks** | **All 10 rubrics fully covered.** |

---

## 📦 Submission Step
To submit for the assignment:
1. Select all the files (`index.html`, `home.html`, `profile.html`, `messages.html`, folders `css/` and `js/`).
2. Right click -> Send to -> Compressed (zipped) folder.
3. Rename the `.zip` file with your Air University roll number (e.g., `221234_Assignment1.zip`).
