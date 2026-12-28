# Stage 1 progress

The working list. Update it with every commit. Resume from the first step that is not done.

| # | Step | Done when | State |
|---|---|---|---|
| 1 | Project setup | Type check, tests and build pass. Checks run on GitHub | Done |
| 2 | Database | Migrations and access rules tested for every role, including a stopped account | Done |
| 3 | Worker | Sign-in, sessions and protected files tested, including direct links without a session | Done |
| 4 | Public website | Home page (3D road, robot game, age picker, courses), course pages, both languages | Done |
| 5 | Instructor library | Any lesson in four choices. A missing file is shown and blocks nothing | Done |
| 6 | Presenting | Full screen, keyboard and remote, jump to a slide, a full lesson with the network off |  Done |
| 7 | Content management | Upload, replace, restore, limited to assigned courses |  Done |
| 8 | Accounts | Owner adds, stops and assigns. Stopping works on the next request |  Done |
| 9 | Review | Independent security, accessibility and code review, findings fixed | Done |
| 10 | Release notes | Setup guide for the owner, README and status updated | Done |
| 11 | Real content, on the owner's computer | Every lesson has its slides, and each ready homework, exam and review is in its place, checked file by file | Done 2026-12-26 |
| 12 | First design changes (DEC-93) | New sign-in page, a home page after sign-in, sharper slides on the whole screen, cross-fade between slides, movement between pages and on buttons | Done 2026-12-26 |
| 13 | Site and home linked (DEC-94) | Anyone signed in opens the public site and returns, without signing out | Done 2026-12-26 |
| 14 | Sign-in page (DEC-94) | The owner chose two of the three ideas together: the form opens over the public site, and the robot looks over it and hides from the password (DEC-95). The other ideas and the old page are removed | Done 2026-12-26 |
| 15 | Landing page in a new order (DEC-96) | Road with a course button at each station and a skip, courses, why Masar, the session, game, questions, three steps, full footer, phone menu, fixed WhatsApp button, privacy page, picture for shared links. Sections without real content stay hidden | Done 2026-12-26 |
| 16 | First screen about the academy (DEC-97, DEC-98) | The letters of the logo fly in and build the name on a light background, the robot pushes one of them and jumps on top, then the words come. One gesture or key goes on to the road. The owner chose it from several working ideas; the others are removed | Done 2026-12-26 |
| 17 | A lesson from inside, and a section for parents (DEC-98) | Free slides of each grade, turned by hand and enlarged. A parent's three questions, answered on a 3D phone beside the robot. Real pictures come later | Done 2026-12-26 |
| 18 | Lessons page for the instructor (DEC-100) | Each lesson is a sign beside the road with its first slide. The page opens on the unit being taught, the robot waits at the current lesson, and a sign starts the lesson or continues from the slide where the teacher stopped. Search, what is ready, and what is saved for offline | Done 2026-12-26 |
| 19 | Lesson page and teaching screen (DEC-100) | The lesson page shows any slide on a sign, starts or continues from it, puts homework and exams on sheets of paper with the answers behind them, and leads to the lessons beside it. While teaching: all the slides at once (G), a pointer (L), a finger moves the slides, a phone turns on its side, and the last slide has a finish button | Done 2026-12-26 |
| 20 | Content page (DEC-100) | Each lesson is a folder with its papers standing out and its gaps in words. Many PDFs or a whole folder can be dropped at once: each finds its place from its name, and is checked before it goes up. The online exam links of a unit are written together | Done 2026-12-26 |
| 21 | Courses page (DEC-100) | The courses are a street of shop windows in the order visitors see them, each with its 3D object. A switch shows or hides a course and the shutter comes down. Drag or use the arrows to change the order. A course is written on its own page, right where visitors read it: names, descriptions, ages, prices, steps in both languages and free slides. What is missing is said in words, and leaving with unsaved changes asks first | Done 2026-12-26 |
| 22 | Accounts page (DEC-100) | Each account is a badge on a rail with a robot for its role: the instructor holds a pointer, the supervisor a clipboard, the owner a key. A stopped account sleeps. Each role says in words what it may do. A password can be suggested, and the sign-in details are shown once, ready to copy and send | Done 2026-12-26 |
| 23 | The road in one screen (DEC-101) | Buttons, arrows, keys and a swipe move the robot, and the page scrolls past it. Each stop shows the ages and the price. A press before the 3D has arrived is kept | Done |
| 24 | Separate public pages and a new menu (DEC-101) | Home, About, Courses, Baccalaureate, Parents, Common questions and Contact, one shared frame (`src/site/Site.tsx`), the open page marked in the menu, instructor sign-in in the menu, a message written for the chosen course, a button back to the top, and Back returns to the same place, also while the page is still filling up. The home page is 6.5 screens on a computer instead of 16.3 | Done |
| 25 | Tidy code | All code formatted with Prettier and checked on GitHub. The three large CSS files are now one file for each screen, with its phone rules inside, and unused classes are gone. The look was compared element by element before and after: 288 screens on five widths, no difference. A press on the road is marked at once, also before the 3D is drawn | Done |
| 26 | Course page, and the robot game back on the home page | The price, sessions and age are in the first screen, also on a short phone. Then the subject of each unit on the road, the free slides turned by hand, the robot game for the youngest courses, questions, three other courses with their 3D objects, and a WhatsApp message that names the course. The game is on the home page again, after the lesson from inside | Done |
| 27 | Review of the whole website | Three independent reviews (server, instructor and admin pages, public pages), then the fixes. **Scrolling:** nothing holds the page any more, and 3D materials are prepared beside the page. The longest stop on a first visit went from 1.3 seconds to under 0.1 on the test computer. **Menu:** five links, and sign-in is an icon. **Teaching:** always the newest slides, and a reload keeps the slide. **Work in progress:** a press beside a form, an ended session or another tab no longer loses it. **Server:** order, visibility and account switches change only themselves, an empty lesson can be removed, sign-in limits also count the name. 84 browser tests and 72 others | Done 2026-12-28 |

## Rules while working

- Stage 1 only. No real slides, homework, exams, answer keys, names, phone numbers or passwords in this repository. Real content lives in the private library (`docs/CONTENT.md`).
- Each step is tested, committed and pushed before the next one starts.
- Lime is a small accent, never a large background. Motion is off for people who ask for reduced motion.

## Waiting for the owner

- Cloudflare and Supabase accounts, then the first deployment. Steps in `SETUP.md`. Nothing has run on the real services yet.
- A test on a real phone, a presenter remote and the academy's screen.
- The weekly encrypted backup (DEC-66), once the database exists.
- Homework, exams and Google Form links for first secondary. Second secondary is complete, its 30 online exam links included. The slides are complete.
- For the landing page: address, opening hours, social links, instructors, student projects and parent reviews (with consent). They go in `src/site/academy.ts`, and each section appears once it has content.
- Free slides of the courses other than the Baccalaureate, once those courses have material. They are chosen on the course page in management ("free preview"). The three slides of each Baccalaureate grade are approved (DEC-99).
- Review of the texts of the section for parents, the common questions and the privacy page.
- Real prices, ages, session counts, course descriptions and the WhatsApp number.
- Age picker scene: balloons, cake or growing robot. All three stay until one is chosen.
- Review of the design changes of step 12, and any further ones.
- Slides exported at 2560 or 3840 pixels wide, if the originals allow it.

## Known and left for later

- Two people who edit all fields of the same course or account at the same time: the last one saves over the other. The links window sends the titles it opened with.
- The type and size of an uploaded file are taken from the browser. Only signed-in staff can upload.
- An account whose creation stops in the middle must be deleted by hand in Supabase (`SETUP.md`).
- A missing file under `/assets/` is answered with the home page. To check on Cloudflare before release.
- With reduced motion on, 3D scenes still redraw a still picture.
- Not tested yet: Safari, Firefox, a real phone, a real screen reader.

## Notes
- Migration `0004_papers.sql` added unit exams, reviews, online exam answers and the form link. Four real lessons, two for each year, were taught to the end with the internet off.
- After a content change run `npm run upload`, then `npm run upload` again: it must say 0 to send.
- The 3D scenes use Three.js directly, not React Three Fiber as planned in the technology choice. The approved scenes were already written that way, and it is one library less to download. It can be added later.
- `npm run dev` serves the site with sample data on port 5180. Port 5173 is used by another project on the owner's computer.
- Compare the age picker scenes at `/?ideas`.
- Student work, parent reviews and instructors (P1-07) have no content yet, so nothing is shown (`src/site/academy.ts`).
- 3D scenes load when they are less than one screen away.
- The picture of a shared link needs the public address: build with `VITE_SITE` (`SETUP.md`).
- Security and code review findings are fixed, each important one with a test.
- Exams and answers open in the browser's own PDF viewer, which can save a copy. Only staff can open them.
- The Motion library is not installed: stage 1 needs no part of it. It can be added with stage 2.
