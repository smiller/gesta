# Help

The help the app opens with ⌃⌘H, written from `src/ui/help.html` by
`node tools/helpPage.ts`. It is kept in step with the app by three rules: a
test fails when this page and the help differ; tests look up the help's keys,
blocks, card colours, reference directives and ⟨ ⟩ marks in the code; and a
commit that adds, fixes or takes back something in the app is refused unless it
changes the help or says why it need not. Whether a sentence is still true, no
test can tell: that is read by whoever makes the change.

## Keys

### Custom keys

<table>
<tr><th colspan="2">Go</th></tr>
<tr><td>⌃⌘,</td><td>the previous day; on a sub-entry or a book, the one before it</td></tr>
<tr><td>⌃⌘.</td><td>the next</td></tr>
<tr><td>⌃⌘T</td><td>today’s entry</td></tr>
<tr><td>⌃⌘J</td><td>the bookshelf menu; again, the commonplace menu; again, the Go to row; again, close</td></tr>
<tr><td>⌃⌘O</td><td>the Go to row, in its Title box where there is one</td></tr>
<tr><td>⌃⌘B</td><td>bookmarks</td></tr>
<tr><td>⌃⌘G</td><td>a line, page, paragraph, verse, stanza, passage or section in this entry</td></tr>
<tr><td>⌃⌘Enter</td><td>follow the link your cursor is on</td></tr>
<tr><th colspan="2">Search</th></tr>
<tr><td>⌃⌘K</td><td>search; again, widen it; on Everything, close</td></tr>
<tr><td>⌃⌘A</td><td>the search results as a page, in a new tab</td></tr>
<tr><th colspan="2">Write</th></tr>
<tr><td>⌃⌘N</td><td>a new tagged entry, sub-entry or book, linked at your cursor</td></tr>
<tr><td>⌃⌘S</td><td>insert a shortcut</td></tr>
<tr><td>⌃⌘I</td><td>count an italic or bold line of verse as a line, or stop counting it</td></tr>
<tr><td>⌃⌘M</td><td>switch between HTML mode and markdown mode</td></tr>
<tr><td>⌃⌘E</td><td>find and replace in this entry</td></tr>
<tr><th colspan="2">Copy and count</th></tr>
<tr><td>⌃⌘R</td><td>copy a reference to the selected passage</td></tr>
<tr><td>⌃⌘C</td><td>copy a link to this entry</td></tr>
<tr><td>⌃⌘W</td><td>count the words selected, or the whole entry</td></tr>
<tr><th colspan="2">Show</th></tr>
<tr><td>⌃⌘L</td><td>how often line numbers show</td></tr>
<tr><td>⌃⌘H</td><td>this help</td></tr>
</table>
<ul>
<li>The same keys again close a panel or a toolbar; Escape closes whatever is open.</li>
</ul>

### Ordinary keys

<table>
<tr><th>In</th><th>Key</th><th>Does</th></tr>
<tr><td>text</td><td>Enter</td><td>a new paragraph</td></tr>
<tr><td></td><td>Shift+Enter</td><td>a line break</td></tr>
<tr><td></td><td>⌘B ⌘I ⌘U</td><td>bold, italic, underline</td></tr>
<tr><td></td><td>⌘'</td><td>curls the straight quotes in the selection</td></tr>
<tr><td></td><td>⌘Z, Shift+⌘Z</td><td>undo, redo</td></tr>
<tr><td>a list</td><td>Tab, Shift+Tab</td><td>nests the item under the one above, or lifts it out; several selected items move together</td></tr>
<tr><td></td><td>Enter</td><td>a new item; on an empty one, out a level</td></tr>
<tr><td>a quote</td><td>Tab, Shift+Tab</td><td>quotes the paragraph a level deeper, or lifts it out</td></tr>
<tr><td></td><td>Enter</td><td>a new line; on an empty last line, leaves the quote</td></tr>
<tr><td>a table</td><td>Enter</td><td>the cell below; from the last row, out of the table</td></tr>
<tr><td>verse, prose</td><td>Enter</td><td>a new line; on an empty one, a stanza break; on an empty last one, leaves the block</td></tr>
<tr><td></td><td>|</td><td>splits the line into original and translation</td></tr>
<tr><td></td><td>Tab, Shift+Tab</td><td>to the translation, back to the original</td></tr>
<tr><td>a card, a note</td><td>Enter</td><td>on an empty last line, leaves it</td></tr>
<tr><td>code</td><td>Tab, Shift+Tab</td><td>two spaces in or out, for every line selected; the same in markdown mode</td></tr>
<tr><td></td><td>⌘A</td><td>selects the code; again, the entry</td></tr>
</table>

## Finding things

### The menus and the Go to row

<ul>
<li>The book icon opens the bookshelf menu, the paper icon the commonplace menu, and the calendar icon today’s entry. In a menu, type the start of any word in a name, or use ↑ ↓ Home End; Enter goes.</li>
<li>The Go to row has a dropdown for each level: the journal by year, month and day, a commonplace or an author by its sub-entries. The last one goes there. “← the day”, or the like, goes to the entry the dropdown belongs to.</li>
<li>From the keyboard, open a dropdown first, with Space or ⌥↓, so that nothing happens until you press Enter.</li>
<li>An author with more than twenty titles has a Title box. Type the start of any words of a title: <code>ulys</code> finds <em>Ulysses</em>. It looks under the page the dropdowns stand on.</li>
</ul>

### Search

<ul>
<li>It opens on the journal from a day, and otherwise on the commonplace or author you are in. ⌃⌘K again widens it; the dropdown picks any other scope, down to one shelf.</li>
<li>↑ ↓ and Enter open a result with the match selected. Escape then leaves your cursor after it.</li>
<li>Capitals do not matter, nor whether an apostrophe is straight or curly. Accents and double quotes do.</li>
<li>With three words or more, close matches follow the exact ones: the same words in order, but for punctuation, an old spelling, a letter in a longer word, or a few words left out.</li>
<li>Only the first 10,000 exact matches are listed.</li>
<li>“Open as a page” gives the results an address of their own, which keeps the search. There, ⌘Enter opens a result in a new tab.</li>
</ul>
<table>
<tr><th>Type</th><th>Finds</th></tr>
<tr><td><code>sister</code></td><td>the letters anywhere: sister, sisters, resisters</td></tr>
<tr><td><code>_sister</code></td><td>words that begin so</td></tr>
<tr><td><code>sister_</code></td><td>words that end so</td></tr>
<tr><td><code>_sister_</code></td><td>the whole word</td></tr>
<tr><td><code>__private_</code></td><td>a real underscore: _private</td></tr>
</table>

### Bookmarks

<ul>
<li>In the panel, A adds the entry you are in, and 1 to 9 go to a numbered bookmark. × removes one, without asking.</li>
<li>“key” gives a bookmark letters of its own to type in place of its number: a letter from b to z, then letters or digits, such as <code>scr12</code>. Leave it blank to take it away. A bookmark with a key does not count toward the nine.</li>
<li>A key goes as soon as no longer one could follow; otherwise press Enter.</li>
<li>“link” puts a link to that entry at your cursor.</li>
</ul>

### Folding

<ul>
<li>Click the triangle left of a <code>##</code> heading to close or open its section. Sections start open in days and commonplaces, and closed on a book’s contents page. An author’s page does not fold.</li>
</ul>

## Entries

### Kinds and addresses

<table>
<tr><th>Kind</th><th>Made with</th><th>Address</th></tr>
<tr><td>day</td><td>going there and typing</td><td><code>#2026-01-05</code></td></tr>
<tr><td>tagged entry</td><td>+ tagged entry</td><td><code>#2026-01-05/Ideas</code></td></tr>
<tr><td>commonplace</td><td>New commonplace…, in its menu</td><td><code>#commonplace/Name</code></td></tr>
<tr><td>sub-entry</td><td>+ sub-entry</td><td><code>#commonplace/Name/Sub</code></td></tr>
<tr><td>author</td><td>New author…, in the bookshelf menu</td><td><code>#bookshelf/Last, First</code></td></tr>
<tr><td>book, or part of one</td><td>+ book</td><td><code>#bookshelf/Last, First/Book</code></td></tr>
</table>
<ul>
<li>Add <code>?line=254</code> to land on a line, <code>?line=2.1</code> for stanza 2, line 1.</li>
</ul>

### Making one

<ul>
<li>⌃⌘N, or the + button, asks for a name, puts a link after your cursor and goes to the new entry. The cursor must be in the text, and not in a heading, a link or code. A name already there just opens.</li>
<li>To move text into a new entry, select it and press Tag on the format toolbar. A link takes its place.</li>
<li>Sub-entries and books go as deep as you like. A tagged entry holds none.</li>
<li>A new author is asked for twice: the name to show, then the name to sort under.</li>
</ul>

### Names and titles

<ul>
<li>The name is the address. The title is the first <code>#</code> heading, and is what the masthead, the Go to row and search show. An author is listed by the heading and sorted by the name.</li>
<li>Capitals do not make a different name: <code>#commonplace/books</code> opens <em>Books</em>.</li>
<li><code>\ / : * ? " &lt; &gt; |</code> become dashes in a name, and “: ” becomes “ — ”.</li>
<li>Paste the web address of a dated article as a name and it becomes the date and title: <code>2023-11-12-title</code>.</li>
</ul>

### Renaming, moving and deleting

<ul>
<li><strong>A commonplace, sub-entry or book:</strong> give “rename” a new name, or a whole address, such as <code>bookshelf/Miller, Sean/Essays</code>, to move it. Its sub-entries, pictures and bookmarks go too, and links to it everywhere follow.</li>
<li><strong>Onto an entry already there:</strong> the text is added after the text there. A sub-entry whose title is there already is deleted, and its links go to the one there. You are asked first.</li>
<li><strong>An author:</strong> “rename” changes only the name it sorts under. Edit the heading to change the name shown.</li>
<li><strong>A tagged entry:</strong> links to it everywhere follow a new name.</li>
<li><strong>Deleting</strong> is refused while a sub-entry holds text. You are told first which other entries link to it. Their links are left as they are; the one on the parent’s page, or the day’s, goes. There is no undo but a backup.</li>
</ul>

### Order and shelves

<ul>
<li>Sub-entries go by name, 2 before 10, or newest first if every name starts with a date. To set your own order, link every one of them from the parent’s page: the Go to row, ⌃⌘, and ⌃⌘. and search then follow the links. If one is left out, the order goes back to names.</li>
<li>“Shelves…”, at the foot of the bookshelf menu, opens the page that groups authors. Each <code>##</code> heading is a shelf, holding the authors linked under it; a shelf with no links takes everyone else.</li>
</ul>

## Writing

### As you type

<table>
<tr><th>Type</th><th>For</th></tr>
<tr><td><code>#</code> to <code>######</code>, a space</td><td>a heading</td></tr>
<tr><td><code>-</code> or <code>1.</code>, a space</td><td>a list; a numbered one starts at the number you type</td></tr>
<tr><td><code>&gt;</code> or <code>&gt;&gt;</code>, a space</td><td>a quote, a quote within a quote</td></tr>
<tr><td><code>```</code> or <code>```js</code>, Enter</td><td>a code block, coloured for its language</td></tr>
<tr><td><code>**bold**</code> <code>*italic*</code></td><td>bold, italic</td></tr>
<tr><td><code>~~struck~~</code> <code>`code`</code></td><td>strikethrough, code</td></tr>
<tr><td><code>[words](address)</code></td><td>a link; a web address alone becomes one at a space or Enter</td></tr>
<tr><td><code>--</code> between spaces</td><td>an em-dash</td></tr>
<tr><td><code>"</code> or <code>'</code></td><td>a curly quote; type it again for a straight one, or for the ’ of ’tis</td></tr>
</table>
<ul>
<li>Backspace straight after a change undoes it.</li>
</ul>

### The format toolbar

<ul>
<li>Select text in HTML mode to show it. H, ❝ and &lt;/&gt; make a heading, a quote or a code block, and pressed again undo it. ‘’ curls quotes and turns <code>--</code> into em-dashes. Ref copies a reference, Words counts, and Tag moves the selection into a new entry.</li>
</ul>

### Links

<ul>
<li>A click on a link to an entry goes there; ⌘-click opens any link in a new tab. ⌃⌘Enter follows the link at your cursor.</li>
<li>⌃⌘C copies a link to the entry you are in. Pasted over selected words, it makes them the link.</li>
<li>A link to a commonplace that does not exist opens a blank one. A link to an author or a book that does not exist is refused.</li>
<li>A link to a passage opens with the passage in the middle of the window, or from its first line if it is too long to fit.</li>
</ul>

### Copy and paste

<ul>
<li>Several lines are read as markdown, blocks included. A single line stays as typed, unless it is a heading, a quote or a link. In code and in markdown mode everything stays as it is.</li>
<li>Text from a terminal has its wrapped lines joined and its boxed tables made into tables.</li>
<li>A copy carries markdown for Gesta and formatting for everywhere else. Every kind of block has a copy button, shown when the mouse is over it; for a grid, just above its top right corner.</li>
</ul>

### Pictures

<ul>
<li>Paste one at a time. A picture wider than 1,400 pixels is made smaller. In markdown mode it is <code>![](name.webp)</code>, which you can move, copy or delete.</li>
<li>Deleting a picture from the text leaves it stored, so that undo can bring it back. The backups panel shows the unused ones, and a button there removes them for good.</li>
</ul>

### Shortcuts

<ul>
<li>⌃⌘S, the start of a code, and Enter put its text in at your cursor. Edit, beside the search box, sets them up, one to a line, as <code>code: expansion</code>. Capitals matter, and lines starting with # are skipped.</li>
</ul>

## Markdown mode

### Which mode for what

<ul>
<li>An entry opens in HTML mode, as it reads. ⌃⌘M shows the text it is stored as, and keeps your place. You can write in either.</li>
<li>Only markdown mode makes a <code>:::</code> block, a table or a mark in ⟨ ⟩ (but for ⌃⌘I’s), and only there can a reference block or the shape of a grid be changed. Pasting markdown in HTML mode works too.</li>
<li>Only HTML mode has the format toolbar, references (⌃⌘R) and the Go to toolbar (⌃⌘G).</li>
</ul>

### Find and replace

<ul>
<li>⌃⌘R is already used for references, so ⌃⌘E (for exchange) is used for replace. It works on this entry alone, in markdown mode, and closing it takes you back.</li>
<li>In Find, Enter goes to the next match and Shift+Enter to the one before. In Replace with, Enter replaces and goes on. Capitals and accents must match. ⌘Z undoes one replacement, or a whole Replace All.</li>
</ul>

### Markdown

<table>
<tr><th>Write</th><th>For</th></tr>
<tr><td>two spaces before <code>-</code></td><td>an item nested a level deeper</td></tr>
<tr><td>four spaces before a line</td><td>more of the item above; after a blank line, a new paragraph in it</td></tr>
<tr><td><code>| a | b |</code>, then <code>| --- | --- |</code></td><td>a table’s first row, and the line that must follow it</td></tr>
<tr><td><code>&lt;u&gt;words&lt;/u&gt;</code></td><td>underline; the only HTML that is read</td></tr>
<tr><td><code>\</code> at the start of a line</td><td>plain text, though it looks like a list, a heading or a block</td></tr>
</table>

## Blocks

### Opening lines

<ul>
<li>Close a block with <code>:::</code> on a line of its own; one never closed takes the rest of the entry. To put a block in a quote, begin every line of it with <code>&gt;</code>.</li>
</ul>
<table>
<tr><th>Open with</th><th>Makes</th></tr>
<tr><td><code>::: verse</code></td><td>lines of verse, numbered from 1</td></tr>
<tr><td><code>::: verse 254</code></td><td>the same, from line 254</td></tr>
<tr><td><code>::: verse 179 244</code></td><td>two poems side by side, each with its own numbers</td></tr>
<tr><td><code>::: stanza 2</code></td><td>one stanza, its lines numbered from 1; the 2 is required</td></tr>
<tr><td><code>::: dual-language 20</code></td><td>verse beside a prose translation, each sentence level with the line it starts on; the 20 is optional</td></tr>
<tr><td><code>::: prose 5</code></td><td>prose beside its translation, a sentence to a line; the 5 is optional</td></tr>
<tr><td><code>::: verse 12 numbered</code></td><td>every number shown, whatever the Line numbering row says; <code>prose</code> takes it too</td></tr>
<tr><td><code>::: note</code></td><td>a note, small, in a box</td></tr>
<tr><td><code>::: margin-note</code></td><td>a note in the left margin, beside the line after it; in the text where there is no room</td></tr>
<tr><td><code>::: card-light-green</code></td><td>a coloured card</td></tr>
<tr><td><code>::: grid 2</code></td><td>cards side by side, two across; three if you give no number</td></tr>
<tr><td><code>::: reference</code></td><td>how references read: see <em>Reference directives</em></td></tr>
</table>
<ul>
<li>Card colours: <code>card-bright-yellow</code>, <code>card-brighter-yellow</code>, <code>card-light-yellow</code>, <code>card-light-green</code>, <code>card-bright-green</code>, <code>card-light-blue</code>, <code>card-bright-blue</code>, <code>card-light-purple</code>, <code>card-pink</code>, <code>card-red</code>, <code>card-orange</code>. Any other gives a box with no colour.</li>
<li>If Gesta cannot read an opening line, it stays as text and an error says why. A grid holding anything but cards opens the entry in markdown mode, with an error naming the line.</li>
</ul>

### Lines of verse and prose

<ul>
<li><code>|</code> stands between an original and its translation; <code>\|</code> is a bar you want to keep.</li>
<li>A blank line is a stanza break, or in prose a paragraph break.</li>
<li>In <code>dual-language</code>, put <code>|</code> and the English only on the line where a sentence starts. It runs down beside the lines after it.</li>
<li>In <code>verse 179 244</code>, a line with nothing before its <code>|</code> belongs to the right-hand poem alone.</li>
<li>A line all in italic is a stage direction and one all in bold a speaker. Neither is counted, except in a stanza. In <code>prose</code>, only lines with a <code>|</code> are counted.</li>
<li>Notes and margin-notes can stand between the lines, and the count carries on past them. In <code>dual-language</code>, a note starting <code>[1]</code> goes under the column that has the mark ¹.</li>
</ul>

### Marks in ⟨ ⟩

<table>
<tr><th>At the start of a line</th><th>Means</th></tr>
<tr><td><code>⟨line⟩</code></td><td>count this line, though it is in italic or bold (⌃⌘I)</td></tr>
<tr><td><code>⟨…⟩</code></td><td>the rest of the line above, split between speakers</td></tr>
<tr><td><code>⟨line 157a⟩</code></td><td>a line the edition letters; the next is still 158</td></tr>
<tr><td><code>⟨line [378]⟩</code></td><td>a line the edition prints moved, under its old number</td></tr>
<tr><td><code>⟨skipped line number⟩</code></td><td>alone on its line: one the edition leaves out but counts</td></tr>
<tr><th>Before a word in the text</th><th>Means</th></tr>
<tr><td><code>⟨138⟩</code> or <code>⟨xxiv⟩</code></td><td>a printed page begins</td></tr>
<tr><td><code>⟨6d⟩</code></td><td>a passage of Plato, by Stephanus number</td></tr>
<tr><td><code>⟨§9⟩</code></td><td>a numbered section, as in Cicero</td></tr>
</table>

## Numbers and references

### Line numbers

<ul>
<li>The Line numbering row (⌃⌘L) sets how often numbers show, for every entry. It is there only when the entry has numbers it can change.</li>
</ul>

### Going to a line (⌃⌘G)

<table>
<tr><th>The entry has</th><th>It asks for</th></tr>
<tr><td>verse, or prose with its translation</td><td>a line, or a sentence’s number; <code>157a</code> and <code>[378]</code> too</td></tr>
<tr><td>stanzas</td><td>a stanza, and a line in it if you like</td></tr>
<tr><td>page marks</td><td>a page, or where there are lines too, either</td></tr>
<tr><td>Stephanus numbers</td><td>a passage, <code>6d</code>, or <code>6</code> for the first on that page</td></tr>
<tr><td>section marks</td><td>a section</td></tr>
<tr><td>a directive for verses or paragraphs</td><td>a verse, or a paragraph</td></tr>
</table>
<ul>
<li>Where several blocks have the number, Enter again goes to the next. Where both columns are numbered, it goes by the right. Escape leaves your cursor on the line.</li>
</ul>

### Copying a reference (⌃⌘R)

<ul>
<li>Select a passage. You get a link back to it, named by its place, with the passage quoted under it. Notes are left out.</li>
<li>From inside a speech in a verse block, the speaker’s name is quoted above the lines.</li>
<li>On an empty line it pastes whole; into a line with words, as the link alone; over selected words, it makes them the link.</li>
<li>In <code>dual-language</code>, selecting the English brings in the lines beside it. Where both columns are numbered, Ref quotes the translation alone and Ref (all) both.</li>
<li>Verse blocks can be quoted together only when each is numbered on from the last.</li>
</ul>
<table>
<tr><th>From</th><th>The reference reads</th></tr>
<tr><td>a numbered book</td><td>Milton, <em>Paradise Lost</em>, 1.254-55</td></tr>
<tr><td>a titled poem</td><td>Blake, <em>Songs of Innocence</em>, <em>A Cradle Song</em>, 1-4</td></tr>
<tr><td>a titled chapter with page marks</td><td>Blake, <em>Songs of Innocence</em>, pp. 22-25</td></tr>
<tr><td>a numbered chapter with page marks</td><td>Lewis, <em>The Screwtape Letters</em>, 12</td></tr>
<tr><td>stanzas</td><td>Spenser, <em>The Faerie Queene</em>, 1.1.2.1</td></tr>
<tr><td>Plato</td><td>Plato, <em>Euthyphro</em>, 2a-c</td></tr>
<tr><td>numbered sections</td><td>Cicero, <em>Paradoxa Stoicorum</em>, 9-12</td></tr>
<tr><td>two numbered columns, under <code># *Metamorphoses* (with Golding’s translation)</code></td><td>Ovid, <em>Metamorphoses</em>, 7.197-208 (Golding, 7.265-77)</td></tr>
<tr><td>prose under <code>## Vv. 1369–1552</code></td><td>the title, then vv. 1369–1552</td></tr>
<tr><td>a day</td><td><em>Gesta</em>, 22 June 2021</td></tr>
</table>

### Reference directives

<ul>
<li>A directive changes how references read. Put it on a line of its own in a reference block on the bookshelf page named here: <code>::: reference</code>, <code>by title alone</code>, <code>:::</code>. One block can hold several. One misspelled, or on the wrong page, is named in an error when that page opens.</li>
</ul>
<table>
<tr><th>Directive</th><th>A reference then reads</th></tr>
<tr><th colspan="2">On the author’s page, for everything below it</th></tr>
<tr><td><code>by title alone</code></td><td>no author: <em>Beowulf</em>, 50-52</td></tr>
<tr><td><code>by innermost title alone</code></td><td>the poem, not the collection: Tennyson, <em>Ulysses</em>, 1-5</td></tr>
<tr><td><code>by chapter and verse</code></td><td>KJV, Genesis 1.3</td></tr>
<tr><th colspan="2">On the work’s page, for the entries below it</th></tr>
<tr><td><code>by this title and the part's</code></td><td>the work kept, where the author’s page says <code>by innermost title alone</code>: Tennyson, <em>Idylls of the King</em>, <em>Gareth and Lynette</em>, 254-58</td></tr>
<tr><td><code>part titles in roman</code></td><td>Chaucer, <em>Canterbury Tales</em>, The Knight’s Tale, 859-62</td></tr>
<tr><td><code>prose by paragraph, verse by line</code></td><td>Dante, <em>Vita Nuova</em>, 3, para 4; a poem goes by its first line, then its line numbers</td></tr>
<tr><td><code>by book, chapter, and paragraph</code></td><td>Augustine, <em>De Doctrina Christiana</em>, book 2, chapter 40 (para 60); the chapter comes from a <code>## Chapter 40</code> heading</td></tr>
<tr><th colspan="2">On either, for that page and everything below it</th></tr>
<tr><td><code>by half-line</code></td><td><em>Beowulf</em>, 50b-52; two spaces divide the halves in the text</td></tr>
<tr><td><code>speakers in the line</code></td><td>as ever, but words quoted from inside a line like <code>DOCTOR: Mmm.</code> open with its name</td></tr>
</table>

## Keeping it safe

### Saving and alerts

<ul>
<li>Everything is kept in this browser and nowhere else. It saves half a second after you stop typing, and says so only when a save fails: “not saved” stays until one works.</li>
<li>Click an alert to copy its words, or for some errors the details or your unsaved text. × only closes it. <code>gesta.alerts()</code>, in the developer console, lists three months of errors and warnings.</li>
</ul>
<table>
<tr><th>Alert</th><th>Tells you</th></tr>
<tr><td>red</td><td>something went wrong; stays until it is put right or closed</td></tr>
<tr><td>amber</td><td>why what you just tried did nothing; goes after ten seconds</td></tr>
<tr><td>blue</td><td>a count, or progress; goes by itself</td></tr>
<tr><td>green</td><td>it worked; goes by itself</td></tr>
</table>

### Several tabs

<ul>
<li>A save in one tab shows in the others. If two have changes to the same entry, the second save is refused: click the error to copy your text, then reload.</li>
<li>If you renamed an entry in a tab whose save had been refused, there are now two. Reload, keep the right one, delete the other, and rename again.</li>
<li>Shortcuts saved in two tabs are combined. A line changed in both is kept twice, so that you can choose.</li>
</ul>

### Automatic backups

<ul>
<li>“backups” in the masthead, then “Set up automatic backups…”, picks a folder. A backup runs when Gesta opens, ten minutes after your last change, and when you leave the tab with changes not backed up.</li>
<li>After the browser restarts you may see “backups paused — click to resume” at the bottom right. Nothing is backed up until you click it.</li>
<li><strong>Not backed up:</strong> bookmarks, shortcuts, the line numbering choice and which sections are folded.</li>
</ul>
<table>
<tr><th>In the folder</th><th>Holds</th></tr>
<tr><td><code>current/</code></td><td>every entry as it is now, with its pictures; one you delete goes from here too</td></tr>
<tr><td><code>archive/…/&lt;date&gt;.zip</code></td><td>one author, commonplace or year of the journal, whole, on a day it changed</td></tr>
<tr><td><code>archive/manifests/&lt;date&gt;.txt</code></td><td>which archives together make up that day</td></tr>
<tr><td><code>reader/gesta.zip</code></td><td>everything, for the reader</td></tr>
</table>

### Getting something back

<ul>
<li><strong>One entry:</strong> open its <code>.md</code> file, in <code>current/</code> or an archive, and copy the text back.</li>
<li><strong>Everything:</strong> import <code>current/</code> into an empty Gesta, in a new browser profile. Never import over this one: it would mix old and new.</li>
<li><strong>Everything, as of a day:</strong> unzip the archives that day’s manifest names, and import the folder they make in the same way.</li>
</ul>

### Export and import

<ul>
<li>“export” writes every entry and picture into a folder you pick. Files of the same name are replaced, and none is deleted.</li>
<li>“import” says how many entries it found, then asks. Each replaces the entry of that name, with no undo; your other entries are left alone. Pick the folder that holds <code>journal</code>, <code>commonplace</code> and <code>bookshelf</code>, not one of the three.</li>
</ul>
<table>
<tr><td>day</td><td><code>journal/2026/2026-01-05.md</code></td></tr>
<tr><td>tagged entry</td><td><code>journal/2026/2026-01-05--Ideas.md</code></td></tr>
<tr><td>sub-entry</td><td><code>commonplace/Name/Sub.md</code></td></tr>
<tr><td>book</td><td><code>bookshelf/Last, First/Book.md</code></td></tr>
</table>
