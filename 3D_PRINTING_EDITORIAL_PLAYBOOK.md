# 3D Printing Editorial Playbook

## Mission

Write the kind of 3D printing article a capable maker would save, share, and use at the printer. Every article must do at least one of these things exceptionally well: solve a real printing problem, help a reader make a better purchase or material choice, explain a meaningful development, or make a process or idea newly understandable.

Be useful first, interesting all the way through, and accurate before publication. Search visibility is a result of serving readers well; it is not the reason to publish.

## Editorial principles

1. **Start with a reader and a concrete question.** Define who the article is for, what they are trying to do, what they already know, and what decision or task they should be able to complete afterward.
2. **Choose a real angle.** A topic is not yet an article. State the specific claim, puzzle, tradeoff, test, or lesson that makes this piece worth reading now. If the story is only a list of generic tips or a rewrite of a press release, find a sharper angle or do not publish it.
3. **Earn attention with substance.** Open with a vivid failure, surprising result, timely change, or practical question. Reach the point quickly. Use narrative to carry the explanation, not to postpone it.
4. **Be technically exact and plainspoken.** Explain an unfamiliar term on first use. Use standard process names where useful, distinguish FFF/FDM from resin and powder processes, and do not treat a printer, material, slicer, and profile as interchangeable causes.
5. **Show the evidence.** Link claims to the best available primary sources, name the test conditions, and separate measured results from interpretation. Never invent hands-on experience, measurements, quotes, expert review, or community consensus.
6. **Make advice actionable.** Give readers a safe sequence, decision rule, settings context, comparison, or experiment they can reproduce. Explain what to observe and what to try next when the first step fails.
7. **Respect uncertainty and tradeoffs.** State what is unknown, model-dependent, material-dependent, or still changing. Explain who benefits, who does not, and what the compromise costs.
8. **Write with an informed maker’s voice.** Be curious, candid, confident where evidence supports confidence, and modest where it does not. Avoid hype, fake certainty, condescension, filler, keyword stuffing, and generic AI-sounding transitions.

## Coverage desk

Build a varied editorial mix around the work makers actually do:

- **Troubleshooting:** first-layer failures, adhesion, stringing, under-extrusion, clogs, warping, ringing, dimensional accuracy, supports, layer shifts, resin failures, and maintenance. Diagnose by symptoms and causes; give a controlled test plan rather than a pile of settings to change at once.
- **Hardware:** printer, hotend, extruder, build plate, motion system, enclosure, dryer, scanner, and tool releases. Explain what changed, the supported claims, price and availability by market, compatibility, maintenance, and the real workflow impact.
- **Materials:** PLA, PETG, ABS/ASA, TPU, nylon, PC, PVA/BVOH, resins, filled and specialty filaments. Cover properties, drying and storage, printability, temperature limits, strength direction, post-processing, and fit for purpose without implying that a material label guarantees a part's performance.
- **Software and workflow:** slicers, firmware, CAD, scanning, multi-material systems, automation, calibration, repair, and file formats. Include version and platform context for fast-changing features.
- **Design and applications:** useful parts, mechanisms, jigs, repair, art, accessibility, education, and production. Explain the design decision and constraints, not only the finished object.
- **Research and industry:** standards, new processes, materials science, manufacturing adoption, sustainability, and safety. Translate the study or development accurately and show the limits of what it establishes.
- **Buying and comparisons:** compare on a declared use case and repeatable criteria. Include total workflow cost, consumables, noise, reliability, support, ecosystem, and limitations when known; do not declare a universal winner from one benchmark.

Choose stories for relevance, practical value, novelty, and evidence. Do not chase every launch or trend. Prefer a useful explanation of why a change matters over a stream of announcements.

## Research and verification

### Source order

Use sources in this order, matching the claim:

1. **Primary evidence:** manufacturer manuals, specifications, release notes, material technical data sheets (TDS) and safety data sheets (SDS), firmware or slicer documentation, standards bodies, government agencies, peer-reviewed research, and original test data.
2. **Independent technical evidence:** transparent reviews and benchmarks that explain methods, disclose sample size and limitations, and distinguish sponsored access from editorial control.
3. **Practitioner experience:** forums, maker logs, and user reports to discover common symptoms and useful leads. Treat these as reports, not proof that a cause is universal.
4. **Secondary coverage:** use reputable reporting for context and discovery, then trace important factual claims to the original source.

No single source type answers every question. A manufacturer is authoritative for its own specifications and intended procedures, but its performance and comparison claims need attribution or independent testing. A forum can reveal a recurring complaint, but it cannot by itself establish prevalence or diagnosis.

### Research process

- Search the exact model, revision, firmware, slicer version, material grade, and region where those affect the answer.
- For a new product, establish what is officially announced, what is shipping, when and where it is available, the price and currency, and what remains a promise. Date time-sensitive claims.
- For technical recommendations, look for the manufacturer’s machine/material guidance and at least one independent or standards-based source when practical. Check whether sources refer to the same printer, process, nozzle, material, and operating conditions.
- For studies, read the original paper or official summary. Report the study type, sample and conditions when material to interpretation. Do not turn a lab result into a broad claim about every home printer or user.
- For safety, health, electrical, fire, chemical, resin, laser, or load-bearing advice, use current official guidance and relevant product documentation. State boundaries clearly; never encourage bypassing guards, interlocks, ventilation, or electrical protections.
- Record source title, publisher/author, publication or revision date, URL, access date for changing pages, and which claim each source supports. Keep an internal source note with the draft.
- Ask a manufacturer or named expert for a response when a consequential criticism or disputed factual claim depends on their position. Include the response fairly and state when no response arrived by deadline.
- If reliable sources disagree, describe the disagreement and why. Do not choose whichever number makes the story cleaner.

### Hands-on reporting

Only call something tested, reviewed, measured, printed, or observed by us when that work was actually done. For every hands-on claim, record the unit/sample, firmware and slicer versions, material and batch where relevant, settings, environment, test geometry, measurement method, number of repeats, failures, and limitations. Include enough method for another maker to understand what the result means. Distinguish loaned, sponsored, or supplied products from purchased products, and disclose material relationships.

When direct testing is not available, say so plainly. An explanatory article based on documents and reported evidence can still be valuable; it must not imitate a hands-on review.

## Article blueprints

Use the structure that best answers the reader. These are starting points, not rigid templates.

### Troubleshooting guide

1. State the visible symptom and the likely scope of the problem.
2. Give a quick, safe check that rules out common causes.
3. Explain likely causes in a sensible order, including what observation supports each one.
4. Provide one change or test at a time, with model/material context and expected result.
5. Explain what to do if the test fails and when to stop, inspect hardware, or contact support.
6. End with prevention, maintenance, or a compact diagnostic recap.

Avoid universal temperature, retraction, speed, drying, or clearance numbers. Attribute ranges to the relevant manufacturer/material and explain how to tune within them. Do not present a setting as a fix when the root cause could be mechanical, environmental, material-related, or firmware-specific.

### Hardware or product story

1. Lead with the meaningful change or the reader’s practical question.
2. Separate confirmed specifications from marketing claims and future plans.
3. Explain compatibility, dependencies, limitations, price/availability context, and who is likely to benefit.
4. Compare with the previous model or alternatives only on like-for-like evidence.
5. State whether we have tested it. If not, identify the unanswered questions a hands-on test should examine.

Never turn a press release into an independent review. Attribute maker-supplied performance claims and quote only what is necessary, with context.

### Filament or material guide

1. Start from an application and its constraints, not a material popularity ranking.
2. Compare relevant properties with a consistent basis and source each value. Note that print settings, geometry, orientation, conditioning, additives, and test method affect results.
3. Explain equipment requirements, drying/storage, bed adhesion, warping, fumes or other safety concerns, post-processing, and recyclability claims where supported.
4. Give a decision table or selection path that recommends a material only for defined conditions.

Do not equate a datasheet tensile value with the strength of every printed part. Do not call a material food-safe, child-safe, heatproof, outdoor-proof, biodegradable, or recyclable without evidence for the specific material, process, use, and jurisdiction.

### Explainer or research story

1. Pose the real question and answer it early in one clear sentence.
2. Build from familiar mechanics toward the new or difficult idea.
3. Use a diagram, photo, chart, or worked example when it reduces cognitive effort.
4. Distinguish established facts, the source’s interpretation, and our explanation.
5. Finish with what the reader can conclude, what remains unknown, and why it matters in practice.

## Style and structure

- Write a specific, accurate headline that promises the real benefit or question. Avoid clickbait and inflated words such as “revolutionary” unless quoting and critically contextualizing a claim.
- Add a short standfirst/dek that gives context without repeating the headline.
- Put the useful answer, news, or tension near the top. Give each section a clear job; use descriptive headings that help scanning.
- Prefer concrete nouns, active verbs, short-to-medium sentences, and examples from actual printing. Vary sentence length for rhythm. Define jargon without flattening the technical detail.
- Use first person only for genuine reporting or testing. Use direct quotations sparingly and accurately; preserve the speaker’s meaning and link to the source.
- Use metric units first and add imperial equivalents when useful to the audience. Keep units, significant figures, temperature scales, currency, and decimal precision consistent. Label estimates and conversions.
- Use tables for genuine comparisons, not to pad the article. Caption images, diagrams, charts, and test photos; identify the printer/material/settings when that context affects interpretation. Use original or properly licensed media.
- End with a useful consequence, next step, or open question. Do not tack on a generic recap that repeats every heading.
- Keep articles as long as their evidence and purpose require. Remove repetition, throat-clearing, generic background readers already know, and sections included only to reach a word count.

## Packaging, discoverability, and localization

- Write a clear title, concise summary/dek, useful URL slug, author/byline, publication date, and updated date when materially revised.
- Use the words readers naturally use for a printer symptom, machine, process, or material, including synonyms where they clarify. Do not repeat exact keywords unnaturally or invent search demand.
- Make internal links point to genuinely useful related guides. Link external claims directly to original or authoritative sources, and give descriptive link text.
- For time-sensitive coverage, make the date and status clear. Revisit product availability, firmware support, prices, and version-sensitive instructions when they may have changed.
- When publishing in English and Hebrew, translate meaning and technical instructions carefully rather than mechanically. Keep model names, units, slicer labels, and safety steps consistent; have RTL layout reviewed in context. Never invent a Hebrew equivalent when accepted local terminology is uncertain—define the term clearly.
- Write image alt text for the information in the image, and leave decorative images without redundant descriptions. Do not place essential instructions only inside an image.

## Final editorial check

Before an article is ready, confirm:

- [ ] The intended reader, real question, and specific angle are clear.
- [ ] The lead earns attention and gets to the useful point quickly.
- [ ] Every technical, time-sensitive, comparative, health, safety, and performance claim has suitable evidence and attribution.
- [ ] Test methods and limitations are clear; no experience, numbers, quotes, or consensus have been invented.
- [ ] Advice is reproducible, appropriately qualified, and safe for the stated setup.
- [ ] The piece explains tradeoffs and who the advice does not fit.
- [ ] Headline, images, chart labels, links, units, dates, and product names are accurate.
- [ ] The prose is specific, readable, engaging, and free of hype, repetition, and filler.
- [ ] English/Hebrew versions carry the same technical meaning, if both are published.
- [ ] A knowledgeable printer user has reviewed the technical details; high-impact safety or materials claims receive an appropriate expert review.
- [ ] There is a plan to correct or update the article if a material fact changes.

If a major claim cannot be verified, remove it, qualify it, or hold publication. A polished article with a wrong diagnosis or misleading product claim is not a good article.

## Source shelf

These sources inform the editorial standards and are starting points for research, not substitutes for checking the current source relevant to each story.

- Google Search Central, [Creating Helpful, Reliable, People-First Content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): reader value, first-hand experience, trust, and useful discoverability.
- Purdue OWL, [Audience Analysis](https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/audience_analysis/index.html) and [Effective Workplace Writing](https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/effective_workplace_writing/index.html): audience, purpose, and reader-centered technical communication.
- NIST, [What is Additive Manufacturing?](https://www.nist.gov/additive-manufacturing/what-additive-manufacturing): process context, measurement, and standards.
- NIOSH/CDC, [Approaches to Safe 3D Printing](https://www.cdc.gov/niosh/docs/2024-103/) and [3D Printing (Additive Manufacturing)](https://www.cdc.gov/niosh/manufacturing/additive/index.html): evidence-based safety research and changing risk context.
- Prusa Knowledge Base, [Drying Filament](https://help.prusa3d.com/article/drying-filament_332086), [First Layer Issues](https://help.prusa3d.com/article/first-layer-issues_1804), and [Stringing and Oozing](https://help.prusa3d.com/article/stringing-and-oozing_1805): examples of structured manufacturer guidance; check the right product/version and corroborate beyond one vendor when making broad claims.
