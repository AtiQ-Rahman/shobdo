# Shobdo (Chrome extension)

Read English PDFs and webpages with Bangla help.

![Shobdo: double-click a word, see its family, translate a sentence, open it in Google Translate or ask AI](media/shobdo-demo.gif)

▶ **[Watch the 2-minute demo](media/shobdo-demo.mp4)**

- **Double-click a word** to see its Bangla meaning, English definitions, pronunciation, how common it is,
  its base form (running → run) and the sentence it's in. You can translate that sentence with one click.
- **Words inside the meaning box work too**: double-click any word in it (a meaning, a definition, the sentence) to
  look that one up; the ← button goes back. The 🔍 button searches Google for the word's Bangla meaning with a
  mnemonic, in a small window beside the page (not a new tab).
- **Put the meaning box where you like**: drag it by its top line and it stays there for the next words too (the pin
  button brings it back beside the word). Drag its bottom-right corner to resize it, and the compact button shows
  only the meaning. Shobdo remembers all three.
- **Word family**: the meaning box lists the word's other parts of speech with their Bangla meaning
  (decide → *n.* decision, *adj.* decisive). Click one to look it up.
- **Select text** and click **Translate** to translate a phrase or paragraph. The icons under the translation open
  it in Google Translate, or **ask an AI** (ChatGPT, Claude, Gemini, Grok, DeepSeek, Perplexity) to explain it in
  simple Bangla, in the same small window, with the question already typed. The sentence in a word's meaning
  box has the same icons. Pick which AIs show in Library → Settings → Ask AI. The question is also copied, so if
  a chat site doesn't pick it up, paste it with Ctrl+V.
- **Bangla words work too**: double-click a Bangla word to get its English meaning.
- **Save words** with the bookmark button. You can see them in Library → My words and download them as
  .txt, .md or PDF (meanings, sentences, then a list for active recall) or as CSV for Anki.
- **Words you've looked up** get a dotted underline in PDFs.
- **Save webpages to read later**: toolbar menu → *Save this page to read later*, the “my words” panel on a page,
  or right-click → *Save page to Shobdo* (or *Save selected text to Shobdo* for just a part). You can give it a short
  name while saving; long titles lose the site name automatically. Shobdo keeps the article's text (pictures stay
  links to the website), so it opens even if the page changes or goes away. In the saved copy you can highlight in
  4 colors, add notes, see your words, and export notes as Markdown. Find them in Library → Saved pages.
- **Revise by page**: Revise → *From one page or PDF* practises only the words from that page or PDF (the reader's
  Words tab and Library → Saved pages have a *Revise* button too). *The sentence with the word missing* turns the
  sentence you met the word in into a fill-in-the-blank card.
- **Vocab 500** (Library → Vocab 500): 500 exam words with Bangla meaning, a Bangla memory trick, examples and close
  words side by side (allay / alleviate…). *Today* brings a few new words a day plus spaced reviews, and Day 7 of each
  week revises that week; *Learn* and *Quiz* by week and day. When you double-click one of these words anywhere, the
  meaning box shows *Vocab 500 · #n*, which opens its card.
- **In the PDF reader and saved pages:** highlight in 4 colors, add notes to highlights, write notes about the whole PDF,
  and export your notes as Markdown (side panel → Export).
- **Your words, everywhere**: the PDF reader's **Words** tab lists your saved and looked-up words that appear
  in the PDF (with pages; click to jump), in page order (the button switches first page first / last page first),
  with the word you just looked up highlighted. **Download** (.txt, .md or PDF) saves the list: each word's Bangla
  and English meaning, the sentence it's in and its pages, then a shuffled list of the words for active recall. The × on a word crosses it out of
  that PDF's list (and its underline there); *Crossed out* at the bottom puts it back. Saved words get a solid underline and looked-up words a dotted one.
  On websites, a small 📖 *N* button in the corner opens the list of your words on that page. Drag the button (or
  the list's title) to move it, and drag the list's top-left corner to resize it.
- **Download full PDF with highlights** (Notes tab): writes your highlights and notes into a copy of the PDF as
  standard annotations, so Adobe Reader, Chrome, Edge and Preview show them.
  **Download only the highlights** makes a short PDF with just the highlighted text and your notes, page by page.
- **Backup / restore** (Library → Backup): one JSON file with everything. You can merge it with your current data or replace it.
- **Reading time**: a timer counts the time you spend reading each PDF. It pauses when you switch tabs or
  stop scrolling, clicking or typing for 2 minutes. You can see it per PDF, per day and over the last 14 days in the Library.
- **History**: the toolbar menu and Library → PDFs list the PDFs you've opened. Clicking one opens it
  on the page where you stopped.

Works offline for single words (built-in dictionary). Translating sentences, plus pronunciation audio, needs internet.

## Install
1. Download `shobdo-vX.Y.Z.zip` from the [latest release](https://github.com/AtiQ-Rahman/shobdo/releases/latest)
   and unzip it (or clone this repo: `git clone https://github.com/AtiQ-Rahman/shobdo.git`).
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder.
4. For local PDFs (`file://`), open the extension's **Details** and turn on **Allow access to file URLs**.

To update, replace the folder with the new release and click the reload button on `chrome://extensions`.
Your words, highlights and notes are kept. Still, it's good to take a backup first (Library → Backup).

## How it works
- Chrome's built-in PDF viewer doesn't let extensions read its text, so links ending in `.pdf`
  are redirected to the bundled pdf.js reader (`viewer.html`). You can turn this off in the toolbar menu.
- Lookups: offline dictionary first (instant), then Google Translate (falls back to MyMemory) and
  dictionaryapi.dev for pronunciation.
- Saving a page runs Readability (the code behind Firefox's Reader View) on it, then keeps only plain text tags:
  scripts, styles, forms, frames and event handlers are removed before it is stored and again before it is shown.
- Everything you save (words, saved pages, highlights, notes, reading time, history) stays in `chrome.storage.local` on your computer.
- `vocab/` is a copy of the separate Vocab 500 app (`../vocab-500`, made by its `tools/export_to_shobdo.sh`; edit it
  there, not here). It runs in the Library tab as its own page and keeps its progress in the extension's `localStorage`.
- Highlights and notes belong to the PDF itself (matched by its fingerprint), not to its URL. So when you
  open the same file again, even from somewhere else, your highlights and notes come back.

## Data and licenses
`data/` is generated by `tools/build_dict.py`:
- WordNet 3.1 — Princeton WordNet license (English definitions, synonyms, base forms, word families)
- MinhasKamal/BengaliDictionary — **GPL-3.0** (English ↔ Bangla). Because this is bundled, if you
  publish the extension it must be distributed under GPL-3.0.
- hermitdave/FrequencyWords en_50k — CC-BY-SA 4.0 (how common a word is)
- pdf.js (legacy build) — Apache-2.0, in `lib/`
- Readability.js 0.5.0 (Mozilla) — Apache-2.0, in `lib/`
- pdf-lib 1.17.1 — MIT, in `lib/`

## License
GPL-3.0 — see [LICENSE](LICENSE). Bundled third-party code and data keep their own licenses (listed above).
