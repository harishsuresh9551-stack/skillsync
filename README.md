
# SkillSync

SkillSync is a browser-based resume checker with 68 explainable checks, a searchable extraction preview, and weighted job-skill comparison. It runs as a static React application with no account, API key, database, or external model.

[Open SkillSync on GitHub Pages](https://harishsuresh9551-stack.github.io/skillsync/)

![SkillSync landing page](docs/screenshots/landing.png)

## Run locally

Use Node.js 22.12+ on the Node 22 line, or Node.js 24+. CI uses Node.js 24.

~~~sh
npm ci
npm run dev
~~~

Open the URL Vite prints. Use **Try sample resume** to explore the report immediately, or choose a PDF, DOCX, or TXT file up to 10 MB. The **Job match** view accepts a posting and links matches to evidence from both documents. **Download report** creates a standalone HTML file that you can open or print to PDF.

On Windows PowerShell, use npm.cmd if the execution policy blocks npm.ps1.

Keep personal resumes, job descriptions, and exported reports outside the repository. Use the synthetic sample and test fixtures when reporting an issue.

## Architecture

~~~mermaid
flowchart LR
    File["Local PDF, DOCX, or TXT"] --> Extract["PDF.js worker / Mammoth worker / TextDecoder"]
    Extract --> Resume["Extracted text and layout signals"]
    Resume --> Diagnostics["68 weighted checks"]
    Resume --> Skills["Canonical skills and evidence"]
    Posting["Pasted job description"] --> Job["Skill extraction and requirement cues"]
    Skills --> Match["Weighted skill coverage"]
    Job --> Match
    Resume --> Preview["Searchable preview"]
    Diagnostics --> Dashboard["React analysis workspace"]
    Match --> Dashboard
    Preview --> Dashboard
    Dashboard --> Report["Local HTML report"]
~~~

- **Quality score** divides applicable diagnostic points passed by applicable points possible. Each rule has a weight from 1 to 5 and shows its evidence. Format-specific checks are skipped when their signals are unavailable.
- **ATS readability** checks extractable text, contact fields, unusual characters, possible column breaks, and parser warnings. SkillSync has no ATS certification and gives no prediction about hiring outcomes.
- **Skills** use an English canonical vocabulary and common aliases. Context rules handle some ambiguous and negated mentions, distinguish required from preferred skills, and favor action-oriented evidence.
- **Job coverage** uses three points for a required skill, two for a mention, and one for a preferred skill. Matches can be based on a mention alone. The results also show how many matches appeared in action statements.
- **Privacy** keeps files, postings, and derived results in session memory. Fonts and parser assets are served from the same origin. Clearing a resume restores the synthetic sample. Downloaded reports may contain personal excerpts.

## Accuracy and limitations

The benchmark uses labeled synthetic English examples with development and held-out splits. It reports micro-averaged precision, recall and F1 for canonical skill labels and nine selected diagnostic flags. Run **npm run benchmark** to reproduce the results and inspect disagreements.

| Split | Task | Examples | Precision | Recall | F1 |
| --- | --- | ---: | ---: | ---: | ---: |
| Development | Canonical skill labels | 10 | 100.00% | 100.00% | 100.00% |
| Development | Diagnostic flags | 8 | 100.00% | 93.75% | 96.77% |
| Held-out | Canonical skill labels | 20 | 86.54% | 97.83% | 91.84% |
| Held-out | Diagnostic flags | 16 | 85.71% | 94.74% | 90.00% |

English grammar checks cover a curated set of patterns. Specialized, emerging, and implied skill terms may be missed. Coverage reflects recognized terms and can miss nuanced phrasing, job seniority, and actual proficiency. The benchmark does not establish performance on real resumes, validate all 68 rules, or measure ATS compatibility.

Image-only PDFs need OCR before upload. Unlocked, text-based PDFs are limited to 30 pages. The preview shows extracted text, so complex columns, PDF font encodings, rotated text, and DOCX reading order can affect results. DOCX headers, text boxes, and numbering may not appear in raw extraction. TXT accepts UTF-8 and UTF-16 with a byte-order mark for UTF-16.

## Verify

~~~sh
npm test
npm run benchmark
npm run build
npx playwright install chromium
npm run test:e2e
~~~

Playwright tests the production build, three document formats, invalid-file recovery, drag-and-drop, search, job comparison, download, and mobile navigation. It checks that a synthetic TXT resume can be scored, compared, and exported offline after the site loads. Set **SKILLSYNC_TEST_URL** to the full deployed URL, including its project path, to run the same suite there. Set **SKILLSYNC_CHROMIUM** to an installed Chromium executable if necessary. For screenshots, start **npm run preview -- --host 127.0.0.1 --port 4173** and run **node scripts/screenshots.mjs**.

## GitHub Pages

GitHub Actions builds and tests the static app under **/skillsync/** before publishing the **dist/** artifact from **main**. The Pages build applies a Content Security Policy in its HTML. Resume parsing and analysis run in the browser without a backend.

## Screenshots

![SkillSync sample analysis workspace](docs/screenshots/dashboard.png)

<img src="docs/screenshots/mobile.png" alt="SkillSync landing page on a mobile viewport" width="390">

## License

MIT. See [LICENSE](LICENSE).
