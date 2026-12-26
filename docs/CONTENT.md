# Content guide

How real lessons get onto the platform. The content itself is never stored in this repository.

## On this computer

```bash
npm run build
```

```bash
npm run library
```

Open http://localhost:5180. Data and files stay in `../masar-library/`, outside this repository. Only one program can use the library at a time. In a second terminal:

```bash
npm run upload
```

It reads the content folder, shows what it found, and sends only new and changed files. Run it again after every change. Add `-- --check` to see what it would send without sending.

## To the real site

The password is read from the terminal and is not saved. Type it when asked:

```bash
read -s MASAR_PASSWORD && export MASAR_PASSWORD
```

```bash
npm run upload -- --to https://SITE-ADDRESS --login OWNER-LOGIN
```

## From the Content page

Drop many PDFs, or a whole folder, on the page. The names below decide where each goes, and the page shows it before anything is sent. Slides are uploaded inside their lesson.

## How a file finds its place

A catalogue (JSON, kept privately) lists every lesson with its term, unit, number, titles in both languages, slide ZIP, first picture and picture count. Pictures are ordered by file name. PDFs are found by name, inside a `term N` folder:

| File name | Goes to |
|---|---|
| `Masar_2-1_*_Student_Homework.pdf`, `*_Teacher_Answer_Key.pdf` | Homework and its answers |
| `SecN_T1_U2_L2-1_Offline_Exam_Student.pdf`, `*_Offline_Exam_Teacher_Key.pdf`, `*_Online_Exam_Teacher_Key.pdf` | Lesson exam and both answer keys |
| `SecN_T1_U2_Full_Unit_*.pdf` (or `Full_Chapter`) | Exam for the whole unit |
| `Masar_Chapter_6_*_Lessons_1_to_6_Questions.pdf`, `*_Answers.pdf` | Chapter review |

A file with another name is listed and not sent. Two files for one place are reported and neither is sent. A name that disagrees with its folder is not sent. Google Form links are added on the Content page, under the lesson or the unit exam.

Slides are sent as WebP at 95% quality and keep their size up to 3840 pixels wide. The current ones are 1920 wide: exporting them at 2560 or 3840 makes them sharper on large screens. After a change of the picture settings in `src/staff/pictures.ts`, change `PICTURES` in `tools/upload.ts` so that every slide is sent again.

Titles are filled in once: a title changed on the site is kept. A replaced file becomes a new version, and the last three versions stay available.
