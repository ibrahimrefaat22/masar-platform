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
| 9 | Review | Independent security, accessibility and code review, findings fixed | Next |
| 10 | Release notes | Setup guide for the owner, README and status updated | |

## Rules while working

- Stage 1 only, with sample data. No real slides, homework, exams, answer keys, names, phone numbers or passwords in this repository.
- Each step is tested, committed and pushed before the next one starts.
- Lime is a small accent, never a large background. Motion is off for people who ask for reduced motion.

## Waiting for the owner

- Cloudflare and Supabase accounts, then the first deployment.
- Real prices, ages, session counts, course descriptions and the WhatsApp number.
- Age picker scene: balloons, cake or growing robot. All three stay until one is chosen.
- Design changes to the current look.

## Notes
- The 3D scenes use Three.js directly, not React Three Fiber as planned in the technology choice. The approved scenes were already written that way, and it is one library less to download. It can be added later.
- `npm run dev` serves the site with sample data on port 5180. Port 5173 is used by another project on the owner's computer.
- Compare the age picker scenes at `/?ideas`.
- Student work, parent reviews and instructors (P1-07) have no content yet, so nothing is shown.

## Review findings still to fix

Fixed: a sign-out without internet now finishes when the connection returns.

1. `offline.ts` `dropOld`: the clean-up can delete slides another lesson or tab is still downloading. Use one Web Lock per download and stop after an abort.
2. `offline.ts` `keepApp`: a tab left open across a release can save the new page beside old scripts. Save only when the page uses the running script.
3. `Content.tsx`: a new lesson with a number already in the term replaces its titles. Refuse it.
4. `CourseEditor.tsx`: a new course with a code already in use overwrites that course. Refuse it.
5. Worker `daily`: with an empty or wrong database the clean-up would remove every file. Stop when most files look unused.
6. `main.tsx`: the staff area is blank in a tab left open across a release. Reload once on `vite:preloadError`.
7. `LessonPage.tsx`: offline, offer the saved copy of the lesson.
8. `CoursePage.tsx`: the link to `/#courses` does not scroll to the courses.
9. Worker `owner/staff`: change the password before the details, so a failure changes nothing.

Not done yet: the second pass of the code review, the independent security review, the accessibility review.
