# Masar Academy Platform

A bilingual (Arabic / English) learning platform for Masar Academy, which teaches programming, robotics and Egyptian Baccalaureate programming to students aged 6 to 18.

> **Status: stage 1 is built and tested locally. It is not online yet.** The first release waits for the hosting accounts and the real course details. Everything in the pictures is sample data. The real Baccalaureate lessons are already loaded in a private library on the owner's computer, never in this repository.

![Home page: the letters of the academy's name, with the robot sitting on them](docs/images/home.jpg)

| Choosing a lesson | Managing content |
|---|---|
| ![Lessons on a road](docs/images/lessons.jpg) | ![Table of lessons and their files](docs/images/content.jpg) |

| Signing in | The teacher's home page |
|---|---|
| ![Sign-in form over the public site, with a robot looking over it](docs/images/sign-in.jpg) | ![Home page that opens the next lesson](docs/images/staff-home.jpg) |

## Built in stage 1

- **Public website:** seven pages in Arabic and English. Home opens with the letters of the logo building the name, then a 3D road of courses in one screen, driven with buttons, keys or a swipe. The others: about the academy, courses by age with a small robot programming game, the Baccalaureate with real slides to turn by hand, parents, common questions, and a contact page that writes the WhatsApp message.
- **Home:** after signing in, a teacher continues from the exact slide where the last lesson stopped. The owner also sees which lessons still miss files.
- **Teaching:** any lesson within four choices, full screen, slides sharpened to the pixels of the screen (WebGL), keyboard and presenter remote. A lesson marked "ready" is taught to the end with the internet off.
- **Content:** upload, check, replace and restore slides, homework, exams and answers, limited to assigned courses. Every lesson shows what is ready and what is missing. A unit can have its own exam and review sheets, and an exam its Google Form.
- **Bulk upload:** one command sends a whole folder of lessons, and later only what changed.
- **Accounts:** the owner adds, stops and assigns people. Access ends on the next request.

## Try it

Needs Node 22 or later. No accounts or keys: the database and the hosting services run as local stand-ins with sample data.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5180 and sign in as `owner`, `supervisor` or `instructor`. The sample password is printed in the terminal.

With real content: `npm run library` keeps the data and files in a folder on this computer, and `npm run upload` fills it. See the [content guide](docs/CONTENT.md).

`npm run format` formats the code. `npm run check` runs the format and type checks, the unit, database and API tests, and the build. `npm run test:e2e` runs the browser tests, including teaching without internet and an accessibility scan of every page in both languages. They need Google Chrome.

How it works: [architecture](docs/ARCHITECTURE.md). Putting it online: [setup guide](docs/SETUP.md). Loading lessons: [content guide](docs/CONTENT.md). Work so far: [progress](docs/PROGRESS.md).

## The whole product

- **Public website:** a light, distinctive 3D entrance, course pages with an age and type filter, free previews, and enquiries through WhatsApp.
- **Teaching:** instructors open a session and present it full screen. Slides load in advance, so a lesson continues if the internet drops.
- **Follow-up:** attendance, homework, grades and progress for students and parents.
- **Administration:** groups, enrolment requests, content updates and certificates.

## Roles

Owner, Admin, Supervisor, Instructor, Student and Parent, each with their own permissions.

## Roadmap

| Stage | Scope | Status |
|---|---|---|
| Discovery | Requirements interview and approved product requirements | Done |
| Technical choices | Technology and hosting | Done |
| Design | First design of every stage 1 screen | Done, changes to come |
| Stage 1 | Public website and Baccalaureate sessions for instructors | Built, waiting for release |
| Stage 2 | Student and parent accounts, attendance, homework, dashboards | Planned |

## Technology

- **Interface:** React, TypeScript, Vite and React Router
- **3D and motion:** Three.js, and GSAP on the home page
- **Hosting and content files:** Cloudflare Workers and KV
- **Accounts and data:** Supabase (PostgreSQL)
- **Testing and code style:** Vitest, Playwright and Prettier

## Design principles

- **Privacy first:** most users are children. Accounts need recorded parental consent, and access rules apply to the data itself, not only to the interface.
- **Fast on ordinary phones:** visual effects never block the content.
- **Right-to-left from the start:** Arabic and English are equal first-class languages.
- **Room to grow:** more students and courses without a rebuild.

Read the [product overview](docs/PRODUCT_OVERVIEW.md) for the requirements behind this.

## About this repository

This repository holds the platform's code. Teaching content, answer keys and student data are never stored here.

No open-source license has been granted.

---

<div dir="rtl">

**منصة أكاديمية مسار:** موقع ومنصة تعليمية بالعربي والإنجليزي لكورسات البرمجة والروبوتكس وبرمجة البكالوريا المصرية. المرحلة الأولى اتبنت واتجربت على الجهاز، ولسه ما اتنشرتش.

</div>
