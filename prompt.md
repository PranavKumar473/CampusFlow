# CODEX EXECUTION PROMPT
## Edit "Envi2_Report_FINAL.docx" into a report for YOUR project — sourced from your local `src/` and `screenshot/` folders

Copy everything below this line into Codex. Run it from the directory that contains `Envi2_Report_FINAL.docx`, your `src/` folder, and your `screenshot/` folder (see Step 0 if they live somewhere else).

---

## ROLE & OBJECTIVE

You are editing an academic project report — `Envi2_Report_FINAL.docx`, a Mobile Application Development (MCA221IA) "SEE Project Based Laboratory" report currently about a fictional IoT environmental-monitoring project called "Envi2." It is **already a native, directly editable `.docx` file** — edit it in place, don't regenerate it from a blank template.

You are also given two local folders:
- **`src/`** — the real source code for the actual project this report should describe.
- **`screenshot/`** — real screenshots/photos of the actual project's UI, hardware, or output.

**Your job:** rewrite every content section of the report so it accurately and specifically describes the project found in `src/` and `screenshot/`, while preserving the original document's structure, heading hierarchy, section order, table styles, and formatting. Two author-related edits are also required (Section 2 below). The current Envi2/IoT content must not remain anywhere in the final document — every fact, file name, library name, screen name, and figure caption must come from your own analysis of `src/` and `screenshot/`, not from the original Envi2 text.

**Use the native document-edit feature for `.docx` files to do this work** — open `Envi2_Report_FINAL.docx` directly and edit it in place (text rewrites, table cell edits, image swaps). If that's not available in your environment, fall back to the docx skill's unpack → edit XML → repack workflow rather than rebuilding from scratch — this preserves the original's styles and embedded image positioning far more reliably.

Save the result back to **`Envi2_Report_FINAL.docx`** (same filename, only the content changes).

---

## STEP 0 — LOCATE AND ANALYZE YOUR SOURCE MATERIAL FIRST

Before writing anything, do this analysis pass:

**Finding the folders:** Look for `src/` and `screenshot/` in the current working directory first. If not found there, check one level up, and check alongside `Envi2_Report_FINAL.docx`. If you genuinely can't find either folder after checking those locations, **stop and ask the user for the correct path** rather than inventing project content — a fabricated topic would make the rest of this prompt produce a wrong report.

**Analyzing `src/`** — read enough of the codebase to answer all of these before writing Section 3/4/6 of the report:
- What does this project actually do (one paragraph, in plain terms — what problem it solves and for whom)?
- What is the overall architecture? Identify each distinct layer/component (e.g., frontend, backend, database, hardware/firmware, mobile app, external APIs) — don't assume an IoT layering like the original; derive the real layers from what's actually in `src/`. If there's no hardware component, don't invent one.
- For each layer: what language/framework is it written in, what are the key files/modules/classes, and what do they do? Name real file names and function/class names — the original report cites specifics like `MainActivity.java`, `server.py`, `sw.js`; do the same with your own files.
- What are the actual features a user/operator can exercise? List them concretely (this becomes Section 2).
- What APIs/endpoints, database tables/schemas, or data formats exist, if any (grep for route definitions, schema files, model classes)?
- What are the real runtime dependencies/libraries (check `package.json`, `requirements.txt`, `build.gradle`, `pom.xml`, `Cargo.toml`, etc. — whatever's present)?
- Is there a README, setup script, or CI config describing how to install/run/test it? Use it as the factual basis for the Demonstration section's setup steps — don't invent steps that don't match the actual repo.

**Analyzing `screenshot/`** — catalog every image file:
- List every file in `screenshot/` in a stable order (e.g., alphabetical or by filename timestamp if present).
- View each image and write one factual sentence describing exactly what's visible in it (UI screen name if identifiable, key on-screen values, state shown — e.g. "loading state," "error state," "populated dashboard"). Don't guess at functionality the image doesn't show.
- **Important — match figure *count* to what you actually have, don't pad it.** The original report cites 14 figure captions (Figures 1–14 across Sections 5.3 and 7.3) but only has **8–9 truly unique source images** — it reuses the same screenshots a second time with different captions to pad out the Demonstration section. Don't copy that padding pattern by default: if your `screenshot/` folder has, say, 10 unique images, use 10 distinct figures, spread sensibly across Section 5 (UI mockups) and Section 7 (Demonstration), and only reuse an image a second time if it's genuinely relevant to both a UI-overview point and a demonstration step (e.g., a single "before" screenshot legitimately illustrating both "what the screen looks like" and "step 1 of the demo").

---

## 1. ORIGINAL REPORT STRUCTURE (template to preserve)

| # | Section | Orig. pages | What it currently contains | What replaces it |
|---|---|---|---|---|
| — | Cover page | unnumbered | Course/lab title, project title, 4 authors + USN, guide name, dept, year | New project title (derived from `src/`), **2 authors** (Section 2), same guide/dept/year fields unchanged |
| — | Certificate page | unnumbered | Certification paragraph naming project + all 4 authors, HOD/Internal Guide signature blocks, External Viva Examination table | New project title, **2 authors**, signature blocks/table structure unchanged |
| — | Table of Contents | unnumbered | 8 entries with page numbers + sub-bullets | Same 8 entries (retitle only if a section heading needs to change to fit your project, e.g. swap "Hardware Components" for something that fits a non-hardware project — see Section 3 below); recompute page numbers after the body is final |
| 1 | Introduction | 1 | 1.1 Overview of Problem Domain, 1.2 System Architecture (5-layer IoT breakdown) | 1.1 = your project's real problem/motivation; 1.2 = your project's real architecture/layers (however many layers actually exist) |
| 2 | Key Features and Analysis | 3 | Feature list (Live Dashboard, BLE Discovery, etc.) each tagged by platform | Your project's real feature list, same "Feature Name (Platform/Module)" + one-paragraph description format |
| 3 | Technology Stack | 5 | 3.1 Hardware, 3.2 Firmware, 3.3 Backend, 3.4 Android App, 3.5 PWA | Re-derive subsections to match your real architecture (e.g. 3.1 Frontend Stack, 3.2 Backend Stack, 3.3 Database, 3.4 Deployment/Infra — whatever actually applies). **Don't keep a Hardware/Firmware subsection if your project has no hardware.** |
| 4 | Requirements and Specifications | 7 | 4.1 Functional Requirements (FR-01…FR-08, priority-tagged), 4.2 Non-Functional Requirements (NFR-01…NFR-05), 4.3 Android Permissions | Same FR-xx/NFR-xx ID + priority-tag format, derived from your real implemented features (see Section 4 below). Replace 4.3 "Android Permissions" with whatever the real equivalent is (OS permissions, API scopes/keys, env vars) — drop it entirely if not applicable |
| 5 | UI Mockups/Wireframes | 9 | 5.1 Android Screen Overview, 5.2 PWA Screen Overview, 5.3 Navigation Flow + Figures 1–7 | Per-screen/page overview of your real UI (adapt subsection split to your platforms), navigation flow description, your own figures from `screenshot/` |
| 6 | Implementation Details | 12 | 6.1–6.5 module-by-module code walkthroughs citing real file/function names | Module-by-module walkthrough of your real `src/` files, same level of specificity (name actual files/functions/classes) |
| 7 | Demonstration | 15 | 7.1 Setup Steps, 7.2 Test Scenarios, 7.3 Live Demo Summary + Figures 8–14 | Real setup steps (from README/scripts), real test scenarios matching your actual features, your own demo figures |
| 8 | Conclusion | 17 | 8.1 Summary of Contributions, 8.2 Learning Outcomes, 8.3 Future Enhancements | Real contributions/tech stack recap, learning outcomes tied to the actual MCA221IA course concepts your project demonstrates, plausible real future enhancements for *your* project |

---

## 2. AUTHOR REPLACEMENT (apply everywhere — this reduces the team from 4 people to 2)

The original lists **four** authors. Replace the entire group with **two** authors everywhere it appears:

| Remove (all 4) | Replace with (only these 2) |
|---|---|
| `ROOPASHREE K H` / `1RV25MC083` | — |
| `SUHAS G S` / `1RV25MC100` | — |
| `SUJAL S RAIKAR` / `1RV25MC101` | — |
| `VISHNU CHARAN` / `1RV25MC117` | — |
| *(all four removed)* | `PANKAJ RAIKAR` — `1RV25MC065`, and `PRANAV KUMAR` — `1RV25MC071` |

**Exact locations to edit:**

1. **Cover page** "submitted by" block — currently 4 lines:
   ```
   ROOPASHREE K H    1RV25MC083
   SUHAS G S                 1RV25MC100
   SUJAL S RAIKAR       1RV25MC101
   VISHNU CHARAN       1RV25MC117
   ```
   Replace with exactly 2 lines, same column/tab alignment style:
   ```
   PANKAJ RAIKAR    1RV25MC065
   PRANAV KUMAR     1RV25MC071
   ```

2. **Certificate page** paragraph — currently:
   > "Certified that the project entitled '[Project Title]' on Mobile Application Development – MCA221IA has been carried out ROOPASHREE K H (1RV25MC083), SUHAS G S (1RV25MC100) SUJAL S RAIKAR (1RV25MC101), VISHNU CHARAN (1RV25MC117) has successfully completed the project for the final SEE Lab Examination…"

   Replace the name list with: `PANKAJ RAIKAR (1RV25MC065) and PRANAV KUMAR (1RV25MC071)`. While you're in this sentence, fix the verb agreement from singular to plural/dual to read grammatically (e.g., "…has been carried out by Pankaj Raikar (1RV25MC065) and Pranav Kumar (1RV25MC071), who have successfully completed the project…") — this is a minor grammar correction made necessary by the team-size change, not a content rewrite.

3. **Search the rest of the document** for any other occurrence of "Roopashree," "Suhas," "Sujal," or "Vishnu" (the body sections don't appear to name individual authors elsewhere, but verify — don't assume my earlier read caught every instance).

Keep unchanged: guide name (**Prof. Chandrani Chakraborthy**), **Dr. Jasmine K S** (HOD line), department/college name, course code **MCA221IA**, and the "External Viva Examination" examiner-signature table (it's blank in the original — leave it blank).

---

## 3. CONTENT REWRITE METHODOLOGY (per section)

For every section, write in the **same register and specificity as the original** — formal academic tone, concrete technical nouns (real file names, real function names, real protocol/library names), not generic filler. The original's strength is that it never says "the system uses a database" — it says "SQLite … schema: id (INTEGER PRIMARY KEY AUTOINCREMENT), device (TEXT)…". Match that precision using facts pulled from `src/`.

- **1.1 Overview of Problem Domain:** 1 paragraph on the real-world problem, 1 paragraph on what the project delivers, ending in a bullet list of what a user can do with it (mirror the original's 5-bullet capability list).
- **1.2 System Architecture:** Name each real layer, what technology each uses, and how data/control flows between them. If your project is, say, a 3-tier web app, this might be 3 layers, not 5 — don't force the original's exact layer count.
- **Section 2 (Features):** One bolded feature name + platform tag + 1–2 sentence description, per real feature, same format as the original's feature cards.
- **Section 3 (Tech Stack):** One subsection per real architectural layer (rename/reorder/drop subsections to fit — see the table in Section 1). Inside each, name the actual key libraries/frameworks and what specific role each plays, the way the original cites `WiFi.h`, `PubSubClient.h`, `paho-mqtt`, etc.
- **Section 4 (Requirements):** Write FR-01...FR-0N (functional) and NFR-01...NFR-0N (non-functional) statements, each tagged [High]/[Medium]/[Low], derived by asking "what requirement does this real, observed feature satisfy?" — every FR should map to something you actually found in `src/`, not an aspirational feature that isn't implemented.
- **Section 5 (UI Mockups):** Per-screen/page summaries (name, purpose, key elements) for each distinct screen/page you can identify from the code's routes/activities/views AND from the screenshots. Then the figure captions, one per screenshot used (see Step 0's figure-count guidance).
- **Section 6 (Implementation):** One subsection per major module/file group, walking through the real logic — setup/init flow, main loop or request-handling flow, key algorithms or calculations, data persistence — citing real file and function/class names throughout.
- **Section 7 (Demonstration):** Real numbered setup steps (from README/scripts if present), then a handful of test scenarios that exercise the real features (mirror the original's "describe the action → describe the expected/observed result" format), then a short live-demo narrative referencing your demo figures.
- **Section 8 (Conclusion):** 8.1 recap of what was actually built (by technical domain, e.g. "Backend Development," "Frontend Development" — whatever domains are real), 8.2 learning outcomes phrased as "applied the following concepts from the MCA221IA course" tied to real techniques used (only claim a concept if the code actually demonstrates it), 8.3 a short, plausible list of future enhancements that make sense as a next step for *this* codebase (not generic boilerplate like "add more sensors" if there are no sensors).

---

## 4. VISUAL / IMAGE REPLACEMENT INSTRUCTIONS

- The original has **9 unique embedded images** (`word/media/image1.png`…`image9.jpg`) placed across **16 image slots** in the document — the cover/certificate logo (`image1.png`, used once) plus 8 images used in Section 5.3 as Figures 1–7, with most of those same 8 images **reused a second time** in Section 7.3 as Figures 8–14 under new captions. This is the padding pattern described in Step 0 — replace it with your own, non-padded set wherever you have enough unique screenshots.
- Keep the cover/certificate logo image (`image1.png`) and its 1 placement untouched — it's the RV College seal, not project content.
- For every other image slot: swap the embedded file in `word/media/` for one of your real screenshots, keeping the existing `<w:drawing>` sizing/position in `word/document.xml` (replace the picture, don't delete-and-reinsert the drawing element — far less likely to corrupt the file).
- If you have **fewer** than 14 candidate images after Step 0's analysis, **reduce the figure count to match** and renumber captions sequentially (e.g., Figures 1–10) — do not duplicate images just to hit 14.
- If you have **more** than 14 candidate images, choose the most illustrative one per screen/step and don't force every screenshot in — quality and relevance over quantity, matching the original's curated feel.
- Each new caption should describe only what's visible in that specific image (per your Step 0 catalog) — same caption format as the original: *"Figure N — [short description]"* followed by 1–2 sentences of detail.

---

## 5. FORMATTING & LAYOUT PRESERVATION REQUIREMENTS

- Preserve heading hierarchy (numbered sections 1–8, decimal subsections like 3.1/3.2, bold styling) and the existing paragraph/body styles — only change text content and image content, not styles.
- Preserve the Table of Contents mechanism: if it's a live Word TOC field, just refresh it after all edits; if it's typed text, manually recompute page numbers once the body is final.
- Preserve all table structures exactly (the External Viva Examination signature table, any in-body tables) — edit cell content only where this prompt calls for it.
- Preserve the cover/certificate page layout, fonts, and the RV College branding exactly — only the project title, author list, and certificate sentence change.
- Word will reflow pages as text length changes — that's expected; just keep each section's relative density similar to the original (don't let one section balloon to 3x the original length while another shrinks to a stub).

---

## 6. FINAL QUALITY-CHECK CHECKLIST

- [ ] Zero remaining mentions of "Envi2," "ESP32," "DHT11," "MQ-2," "MQTT," "Mosquitto," or any other original-project-specific term anywhere in the document
- [ ] Zero remaining mentions of "Roopashree," "Suhas," "Sujal," or "Vishnu" anywhere in the document
- [ ] Cover page and certificate page both list exactly **Pankaj Raikar (1RV25MC065)** and **Pranav Kumar (1RV25MC071)** — no more, no fewer
- [ ] Certificate sentence reads grammatically with the 2-author list
- [ ] Every technical claim in Sections 1, 3, 4, and 6 traces back to something actually present in `src/` — no invented files, libraries, or features
- [ ] Every figure caption matches what's actually visible in the corresponding image from `screenshot/`
- [ ] Figure count matches the number of genuinely distinct, relevant screenshots available — not artificially padded to 14
- [ ] Section 3 and Section 4.3 subsection headings have been adapted to your real architecture (no leftover "Hardware Components" or "Android Permissions" subsection if those don't apply to your project)
- [ ] Table of Contents page numbers match the final document
- [ ] Document opens cleanly as a single `.docx` in Word/LibreOffice with no corruption warnings
- [ ] Guide name (Prof. Chandrani Chakraborthy), HOD (Dr. Jasmine K S), department, and course code (MCA221IA) are unchanged
