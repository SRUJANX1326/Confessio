<div align="center">

# Confessio

### Speak freely from the shadows. No names. No faces. Just your voice.

An anonymous confession platform where people can share thoughts, stories, and images, then connect through anonymous replies. Confessio pairs a terminal-inspired green-on-black interface with account verification and moderation controls.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Create React App](https://img.shields.io/badge/Build-react--scripts-09D3AC)
![Status](https://img.shields.io/badge/Project-Open%20Source-brightgreen)

</div>

---

## The idea

Sometimes it is easier to speak when your real-world identity is not attached to every word.

Confessio gives registered users an anonymous number and uses that number on the public feed instead of displaying their username. Users can publish text or image-based confessions, read what others have shared, and reply without turning the conversation into a profile-driven social network.

The visual language is intentionally terminal-like: deep black-green surfaces, luminous green accents, monospace typography, subtle scanlines, and compact system-style labels.

<p align="center">
  <img src="docs/images/confessio-feed.svg" alt="Custom green terminal-themed Confessio feed interface with anonymous confession cards" width="100%" />
</p>

## Features

| Feature | Description |
|---|---|
| **Anonymous public identity** | Each account receives an anonymous number; public posts and replies use that number rather than the account username. |
| **Text confessions** | Publish a text confession with a 1,200-character limit. |
| **Image attachments** | Attach up to 7 images to a confession. JPEG, PNG, GIF, and WebP are accepted, up to 5 MB per image. |
| **Community feed** | Browse confessions, expand conversations, and see reply counts and relative timestamps. |
| **Anonymous replies** | Respond to a confession using the reply flow and anonymous number. |
| **Email confirmation** | Registration uses Supabase Auth email confirmation before the first login. |
| **Personal settings** | View your account number and membership details, and change your password. |
| **Admin console** | Review users and confessions, search accounts, and inspect a user's posts. |
| **Content moderation** | Hide or unhide confessions, and delete posts when necessary. |
| **Account controls** | Freeze or unfreeze accounts and apply or clear posting cooldowns. |
| **Owner visibility** | A post hidden from the public feed remains visible to its owner and administrators. |
| **Terminal-inspired UI** | Green-on-black palette, monospace typography, scanline overlay, and responsive React views. |

## How Confessio works

<p align="center">
  <img src="docs/images/confession-flow.svg" alt="Confessio user journey: register, receive anonymous number, publish a confession, reply, and community moderation" width="100%" />
</p>

1. **Register** with a username, email, phone number, and password.
2. **Verify your email** using the confirmation message sent through Supabase Auth.
3. **Receive an anonymous number** associated with your account.
4. **Write a confession** with optional image attachments.
5. **Join conversations** by replying to posts in the feed.
6. **Moderation keeps order** through administrator controls for posts, accounts, and cooldowns.

## Moderation console

The admin view provides tools for managing community activity:

- Browse registered users and search by username or email.
- Expand a user to inspect their confession history.
- Browse all confessions and identify hidden posts.
- Hide or restore a confession from the public feed.
- Delete a confession and its replies.
- Freeze or unfreeze an account.
- Apply a posting cooldown in minutes or clear an existing cooldown.

<p align="center">
  <img src="docs/images/moderation-console.svg" alt="Custom green terminal-themed Confessio moderation dashboard illustration showing content review, account status, and cooldown controls" width="100%" />
</p>

> The moderation illustration is a documentation visual, not a screenshot containing live user data.

---

## Technology stack

| Layer | Technology | Role |
|---|---|---|
| Frontend | React 18 | Component-based application and view state |
| Build and development | Create React App / react-scripts 5 | Local development server and production build |
| Backend client | Supabase JavaScript SDK | Database, authentication, and object storage access |
| Database | Supabase PostgreSQL | Users, confessions, replies, and moderation state |
| Authentication | Supabase Auth | Email/password sign-up, sign-in, and email confirmation |
| Image storage | Supabase Storage | Confession image uploads in the `confession-images` bucket |
| Styling | JavaScript style system + CSS | Shared green terminal theme and UI effects |

## Repository structure

```text
Confessio/
├── docs/
│   └── images/
│       ├── confessio-feed.svg
│       ├── confession-flow.svg
│       └── moderation-console.svg
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Header.jsx
│   │   └── SetupModal.jsx
│   ├── views/
│   │   ├── AdminView.jsx
│   │   ├── AuthView.jsx
│   │   ├── ConfessView.jsx
│   │   ├── FeedView.jsx
│   │   └── SettingsView.jsx
│   ├── App.jsx
│   ├── index.js
│   ├── schema.sql
│   ├── styles.js
│   ├── supabaseClient.js
│   └── utils.js
├── package.json
├── package-lock.json
├── SetUp.txt
└── README.md
```

### Important modules

- **`src/App.jsx`** — top-level view selection, user state, setup prompt, and admin-view gating.
- **`src/views/AuthView.jsx`** — registration, login, email verification flow, and credential checks.
- **`src/views/FeedView.jsx`** — public feed, confession cards, replies, and personal-post visibility.
- **`src/views/ConfessView.jsx`** — confession composition, image validation, uploads, and posting cooldown checks.
- **`src/views/AdminView.jsx`** — user management, content moderation, account freezing, and cooldown controls.
- **`src/views/SettingsView.jsx`** — account details and password-change interface.
- **`src/supabaseClient.js`** — Supabase client configuration.
- **`src/styles.js`** — shared color tokens, typography, terminal effects, and component styles.
- **`src/utils.js`** — password hashing helper, relative timestamps, and compact ID formatting.
- **`src/schema.sql`** — database tables, reply-count function, and current Storage setup.

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/SRUJANX1326/Confessio.git
cd Confessio
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create a Supabase project

Create a project at [Supabase](https://supabase.com/), then open its **SQL Editor**.

Run the SQL from [`src/schema.sql`](src/schema.sql) to create the current application tables and helper function:

- `users`
- `posts`
- `replies`
- `increment_reply_count(post_id)`

The schema also creates the `confession-images` Storage bucket and its current upload/read policies.

### 4. Configure Supabase credentials

Open `src/supabaseClient.js` and replace the placeholder values:

```js
const SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_PUBLIC_KEY';
```

Find these values in **Supabase Dashboard → Project Settings → API**.

The current repository reads these values directly from `src/supabaseClient.js`; it does not currently use Vite-style `VITE_*` environment variables.

**Never place a Supabase service-role key in frontend code or commit it to the repository.**

### 5. Configure email authentication

In the Supabase dashboard:

1. Open **Authentication → Providers → Email**.
2. Ensure email/password authentication is enabled.
3. Configure the site URL and allowed redirect URLs for your local and deployed app.
4. Keep email confirmation enabled when testing the intended registration flow.
5. Use a configured email provider for reliable confirmation delivery.

### 6. Start the development server

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

### 7. Create a production build

```bash
npm run build
```

The optimized static build is generated in the `build/` directory and can be deployed to a static hosting provider after the backend security configuration has been corrected.

---

## Database overview

The current SQL schema defines the following data model:

| Table / function | Purpose |
|---|---|
| `users` | Account profile, username, email, phone, anonymous number, verification state, frozen state, and posting cooldown |
| `posts` | Confession content, image URL data, owner reference, anonymous number, reply count, visibility state, and creation time |
| `replies` | Replies associated with a post and account, with anonymous number and optional image URL |
| `increment_reply_count(post_id)` | SQL helper that increments the reply count for a post |

Image uploads use the `confession-images` Storage bucket. The application supports multiple image URLs serialized into the post's `image_url` field.

See [`src/schema.sql`](src/schema.sql) for the exact current schema.

## Security and deployment considerations

<details>
<summary><strong>Important: review these issues before deploying for real users</strong></summary>

The repository's current schema and client implementation are suitable for understanding and experimenting with the project, but they are **not a production-ready security model**.

### 1. Row Level Security is disabled

The current `src/schema.sql` explicitly disables Row Level Security on the `users`, `posts`, and `replies` tables. The Storage policies also allow public reads and uploads to the confession image bucket.

Before a public launch:

- Enable RLS on all application tables.
- Replace permissive policies with policies based on verified user identity and ownership.
- Restrict updates and deletes to authorized owners or trusted server-side moderation logic.
- Review Storage policies, file size/type restrictions, and upload ownership.
- Do not rely on frontend-only checks for authorization.

### 2. Admin access is not securely enforced

The React application currently identifies the admin view using the username `admin`. A frontend username check is not a secure authorization boundary. Move privileged actions behind trusted server-side logic and verify an admin role that ordinary users cannot assign to themselves.

### 3. Password handling needs redesign

The client utility currently hashes passwords with plain SHA-256 before storing a value in the application `users` table. A fast general-purpose hash is not an appropriate password-storage scheme. Use Supabase Auth as the sole password authority; remove the parallel password-hash design and migrate existing accounts carefully.

### 4. Anonymous does not mean untraceable

Confessio hides usernames on the public interface, but the service still stores account information such as email and phone number. Administrators and database operators may have access to identifying information. Avoid promising complete anonymity or confidentiality.

### 5. Add abuse-prevention safeguards

Before opening registration publicly, consider rate limits, spam protection, reporting flows, content review procedures, image moderation, audit logs, and clear community guidelines.

</details>

## Roadmap

Potential next improvements:

- Database-enforced roles and secure server-side admin actions.
- Row Level Security policies for every table and Storage operation.
- User reporting and moderation queues.
- Pagination or infinite scrolling for large feeds.
- Better account recovery and password lifecycle.
- Automated tests for authentication, posting, replies, and moderation.
- Accessibility improvements and additional responsive UI testing.

## Contributing

Suggestions, bug reports, and pull requests are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make a focused change.
4. Test the application locally.
5. Open a pull request describing the change.

## Author

**Srujan** · [@SRUJANX1326](https://github.com/SRUJANX1326)

---

<div align="center">

**CONFESSIO**

*No names. No faces. Only a number to mark your presence.*

Built with React and Supabase.

</div>
