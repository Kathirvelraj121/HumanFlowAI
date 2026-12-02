# User guide

HumanWrite AI provides locally powered Ollama text tools and Crossref-powered citation tools. Ollama must be running with the configured model pulled to use the Humanizer, Paraphraser, and Summarizer. Crossref search needs no separate API key.

## Getting around

- **Dashboard**: view document and word totals, favorites, recent activity, and a 14-day chart. Open any tool from Quick actions.
- **Jump to a page** with **⌘K** (Ctrl K on Windows/Linux).
- **Citation Generator**: search Crossref by title, author, or keywords, or look up a DOI. You can also enter source details manually.
- **Crossref References**: enter a topic, abstract, or paper excerpt, choose 10, 15, 20, 25, or 30 references, and select a citation style. Results include matching in-text citation guidance. Verify metadata against the linked sources.
- Writing results and saved citations appear in History when automatic history saving is enabled.

## Humanizer

Paste or type text, choose a tone and rewrite strength, then run Humanizer. It favors familiar wording over unnecessary jargon, while keeping technical terms when changing them could affect accuracy. It also aims to retain the writer's voice rather than making every sentence sound perfectly polished. Facts, names, dates, quotes, arguments, and citations are kept intact. The local pipeline rewrites the text with Ollama, checks grammar, and returns a naturalness score from 0 to 100 in the API response; the score is not displayed in the UI. To preserve a sentence exactly, select the complete sentence in the input and choose **Keep selection** before running. The selected sentence is passed through unchanged while the remaining text is rewritten. Turn on **Pass through unchanged** to skip processing for the entire input. If every sentence is marked to keep, no Ollama request is made.

## Paraphraser and Summarizer

Choose a paraphrasing mode or summary length and format, then run the tool. Review the result before using it. You can copy or export the result.

## Create a citation

1. Search for a source or enter its metadata manually.
2. Check the title, author list, dates, publication, and DOI/URL.
3. Choose APA 7, MLA 9, IEEE, Chicago, or Harvard.
4. Copy the citation or add it to your bibliography.

## History

Search saved documents, filter by tool or favorites, open a document to read the original and result, rename it, star it, download it, or delete it. History created by retired tools remains readable and searchable.

## Settings

- **Appearance**: light, dark, or system theme, text size, and reduced motion.
- **Citation defaults**: choose the preferred citation style.
- **Data**: toggle automatic history saving, clear browser data, or delete saved history.

## Profile

Set your name, avatar colour, role, and monthly word goal. Profile statistics reflect saved workspace documents.
