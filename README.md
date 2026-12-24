# Masar Academy Platform

A bilingual (Arabic / English) learning platform for Masar Academy, which teaches programming, robotics and Egyptian Baccalaureate programming to students aged 6 to 18.

> **Status: planning complete, development not started.** The product requirements are approved. The technology is chosen. The next step is designing the home page.

## What it will do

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
| Design | Home page design | Next |
| Stage 1 | Public website and Baccalaureate sessions for instructors | Planned |
| Stage 2 | Student and parent accounts, attendance, homework, dashboards | Planned |

## Planned technology

- **Interface:** React, TypeScript, Vite and React Router
- **3D and motion:** Three.js, Motion, and GSAP on the home page
- **Hosting and content files:** Cloudflare Workers and KV
- **Accounts and data:** Supabase (PostgreSQL)
- **Testing:** Vitest and Playwright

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

**منصة أكاديمية مسار:** موقع ومنصة تعليمية بالعربي والإنجليزي لكورسات البرمجة والروبوتكس وبرمجة البكالوريا المصرية. التخطيط خلص، والتطوير لسه ما بدأش.

</div>
