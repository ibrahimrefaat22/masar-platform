# Architecture, stage 1

Covers the public website, instructor teaching and content management. Student accounts belong to stage 2.

## Shape

```
Browser (React app + service worker)
   │  same origin
Cloudflare Worker ── static files of the app
   ├─ /api/*    checks the session, then calls a database function
   ├─ /media/*  checks the session and the account, then streams a protected file
   ├─ KV        slide pictures, homework, exams, answer keys
   └─ Supabase  sign-in and PostgreSQL
```

| Folder | Holds |
|---|---|
| `src/` | The React app |
| `src/styles/` | One CSS file for each screen, in three folders: `shared`, `site` and `staff`. `index.css` sets their order |
| `worker/` | The Cloudflare Worker |
| `shared/` | Types and rules used by both |
| `supabase/migrations/` | Tables, row level security and functions |
| `dev/` | Local stand-in for Supabase, sample data, private library on disk. Never deployed |
| `tools/` | Bulk upload of a content folder through the site's API |
| `tests/` | Unit, database, API and browser tests |

## Decisions

| Topic | Decision | Why |
|---|---|---|
| Database access | Only through SQL functions, called as the signed-in user | One small contract. Rules live in the database, so hiding a button is never the protection |
| Session | Tokens in `HttpOnly`, `Secure`, `SameSite=Strict` cookies set by the Worker | Page scripts can never read them |
| Sign-in name | Mobile number or username, mapped to an internal address | No SMS provider, so no cost |
| Stopping an account | The Worker asks the database on every protected request, with no cache | It takes effect on the next request |
| Protected files | Random ids, no public address, `private, no-store` | A copied link does not open without a session |
| Slides | Pictures only, with no download action | Matches the approved content |
| Slide quality | Stored as WebP at 95%, up to 4K wide. While presenting, WebGL enlarges the slide to the exact pixels of the screen with AMD FSR 1.0. Without WebGL the browser enlarges it | The original slides are 1920 pixels wide and most screens are wider, so plain stretching looks soft |
| Changing slides | Slides are stacked and cross-fade. The slides beside the current one are drawn in advance | A change starts at once |
| Home after sign-in | The last slide of each lesson is remembered on the device only, and removed on sign-out | The teacher continues in one click, with nothing new stored on the server |
| Buttons on the public pages | A mark on the device says that someone is signed in, and only changes the button to "My page" | Visitors cause no extra request, and protected pages still ask the server |
| Movement | CSS and the browser's View Transitions. No library added. Off when the person asks for reduced motion | Light, and the site still works in a browser without it |
| Homework | The student homework file is the only download for instructors | Approved rule |
| Answer keys | Opened from the lesson page. The presenting screen never receives their ids | Nothing to leak onto the projector |
| Newest slides | While online, presenting first asks for the current version. Without an answer in 2.5 seconds it uses the slides on the device | Never old slides by mistake, and never a long wait |
| Offline teaching | All slides of a lesson are stored in the browser before the "ready" mark, and removed on sign-out or when access ends | A lesson continues without internet |
| Lesson display | `lessons.display` is `images` today. Another type can be added for one lesson | Animated lessons later, without touching the rest |
| Unit exams and reviews | Rows of `app.lessons` with a `sort` of `exam` or `review`. A trigger accepts only the file kinds that suit each sort | They reuse versions, access rules and screens. Reviews are placed by their first lesson |
| Online exam | A Google Form link on the lesson or the unit exam. Only Google Form addresses are accepted | The approved way for online students, with no exam engine to build |
| Previous versions | Replacing a file adds a version. The last 3 are kept | Restore is possible, storage stays in the free limit |
| 3D without stopping the page | A scene is drawn first when its materials are ready on the graphics card, and its shadows are prepared one kind in each frame (`src/scenes/kit.js`) | Drawing at once stopped scrolling for up to a second on a first visit |
| Small changes by the owner | Order, visibility and account switches have their own routes and send only that value | An old tab cannot save old text over new |
| Session that ends while working | An unsaved course waits in the tab's own storage, and signing in returns to the same page | Nothing typed is lost |
| Local work | The same migrations run in PGlite, behind the same HTTP calls as Supabase | Access rules are tested without an account |

## Roles in stage 1

| | Owner | Supervisor | Instructor | Visitor |
|---|---|---|---|---|
| Open all lessons and answer keys | Yes | Yes | Yes | No |
| Download student homework | Yes | Yes | Yes | No |
| Upload, replace, restore | Yes | Assigned courses | No | No |
| Add or stop accounts, assign courses | Yes | No | No | No |
| Edit public course pages | Yes | No | No | No |
| Read published courses and preview slides | Yes | Yes | Yes | Yes |

## Known limits

- Slides already stored in a browser stay readable there until it is next online.
- Taking a photo of the screen cannot be prevented.
