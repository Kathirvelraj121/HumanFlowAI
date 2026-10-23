# User guide

HumanWrite AI is a single workspace: open it and start writing. Everything you run is saved to **History**
(you can turn that off in **Settings → Data**).

## Getting around

- **Dashboard**: paste a draft into *What are you working on?* and pick a tool. The text opens in that tool.
  Below it are your stats, a 14-day chart, the tools you use most, recent documents and activity.
- **Jump to anything** with **⌘K** (Ctrl K on Windows/Linux).
- **Run the current tool** with **⌘↵** (Ctrl Enter).
- Every editor can **import** .txt, .md, .docx and .pdf files, **paste** from the clipboard, and **clear**. Unsent text is kept as a draft per tool.
- Results can be **copied**, **downloaded** (Word, PDF, Markdown, plain text), or sent on to another tool.
- The badge next to a result says whether it came from the **AI model** or the **lite engine** and how long it took.

## Humanizer

Rewrites AI-sounding text so it reads naturally.

1. Pick a **tone**: Standard, Academic, Casual, Formal, Creative or Simple.
2. Pick how much to **rewrite**: *Light* changes only robotic phrases, *Balanced* improves flow, *Strong* restructures freely.
3. List terms to **keep exactly** (product names, technical terms), separated by commas.
4. Select **Humanize**. The human score shows before and after. Use the highlighter to see what changed, edit the
   result directly, or select **Check for AI** to scan it.

The humanizer keeps facts, numbers and names. Always read the result before you use it.

## Paraphraser

Choose a **mode** (Standard, Fluency, Formal, Creative, Shorten, Expand), up to **3 versions**, and how many **word changes**
you want. Changed words are highlighted. Turn the highlighter off to edit the text.

## Grammar Checker

Select **Check text** to get a score out of 100 and a list of suggestions by category: spelling, grammar, punctuation,
style and clarity. Click a green suggestion to apply it, ✕ to ignore it, or **Accept all**. *In context* shows each issue
underlined in your text, and *Corrected text* shows the result with every suggestion applied. If you edit the text afterwards,
select **Check again**.

## AI Detector

Paste at least a paragraph. You get a human score, a verdict (likely AI, mixed, likely human), a confidence level, and every sentence
shaded by how AI-like it reads. Hover a sentence to see its exact score. Detection is probabilistic: short texts and
heavily edited writing are hard to classify, so don't treat a score as proof of who wrote something.

## Summarizer

Choose **Short**, **Medium** or **Long**, and show the result as a **Paragraph** or **Key points**. You can switch the format after the summary is made. Key terms
from the original appear above the summary, and the footer shows how much shorter it is.

## Translator

Pick the languages and select **Translate**. Use ⇄ to swap the languages and translate the result back. The list shows 42 common
languages; the underlying NLLB-200 model supports 200. Translation needs the AI model to be running on the server.

## Citation Generator

1. **Find a source**: search by title, author or keywords, or paste a DOI. Pick a result to fill in the form.
2. **Check the details**, or enter them by hand for sources that aren't in Crossref (websites, reports).
3. Pick a **style** (APA 7, MLA 9, IEEE, Chicago, Harvard). The citation and its in-text form update as you type.
4. **Add to bibliography** to build a reference list, sorted A–Z. You can copy or download it.

## History

Search titles and text, filter by tool or favorites, and open any document to read the original and the result,
rename it, star it, download it, or **Open in** its tool to keep working on it.

## Settings

- **Appearance**: light, dark or system theme, editor text size, reduced motion, text statistics.
- **Defaults**: the starting tone, mode, citation style and target language for each tool.
- **Data**: auto-save to history, clear browser drafts, delete all history.
- **AI models**: what the server is running, with a retry button for any model that failed to load.

## Profile

Set your name, avatar colour, role and a **monthly word goal**. Progress shows in the sidebar.
