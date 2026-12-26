# Writing articles

What a script or a reader can decide is in [VERIFY.md](VERIFY.md). Here stands what the writer has to judge.

Would the people who already trust this site miss the page if search sent nobody? Write only that page.

## Before the draft

For a new search article run [next month’s demand check](FORECAST.md) first. Record missing Trends access and keep unsupported forecasts out of the pitch.

Choose [one measurable improvement](GUERRILLA.md#select-one-tactic). Finish two sentences. If you cannot, find the missing material, narrow the question, improve an existing page, or drop it.

- "For ___, who already knows ___ and is facing ___, this page will help them ___. We can show it through ___."
- "Someone who already knows the obvious advice will come away with ___."

Identify the unstated question when there is evidence for it. Do not assign an emotion to every reader. Read what ranks: what does each page get right, and what does its reader still have to guess? When only the author can supply what the page needs (a scene, a reason, a doubt), ask up to three questions and keep their phrasing.

**Title.** Use the reader’s language. Check local results for intent, then make the narrowest true promise in your own words. For existing pages use the [title rule](COVERAGE.md#rules).

## Rewards on the way

| After | The reader has |
|---|---|
| 5 seconds | recognised their own situation |
| 30 seconds | something they can use, even if they leave now |
| 3 minutes | seen something they had not seen before |
| the end | a line, a tool or a decision worth keeping, or permission to stop |
| a month | one thing they remember, and where they read it |

Use these times as prompts for a read-through. Choose the opening and edit with [STYLE.md](STYLE.md). A practical answer comes early. What carries a reader on is a question the text has earned, never one it withholds.

## Shape follows the subject

Keep the design familiar. Order ideas around the task. A lookup gives the value and its limit. A guide gives a result, steps and a way back. A comparison says what flips the choice. An essay can build toward a turn. A reader arriving in distress may need one passage and a way to stop. Never make them finish a story to get it.

Tell stories that happened or are truly old, and open the source: they are often stranger and better than the retelling. Never a made-up person, memory, test or number. Say "imagine" or speak to the reader instead.

End a section when its question is answered. Continue where a real question remains. Cut a paragraph when nothing would be lost, and one that would still stand if you swapped the subject. Cut repeated setup before cutting useful evidence.

Components serve the reading: one look for quotations that body text never shares, a card for the one thing to keep, a table to compare, a list for steps. No row of boxes, no text hidden behind taps when it carries the story.

## Let a reader choose one section

For a page with several independent needs, sketch the shortest routes before drafting. One reader wants an answer now, another wants one particular explanation and a third wants the resource again. Put a usable answer before the menu. Make the reusable part directly reachable. Do not make someone read a catalogue of miniature answers and then the same answers again.

Use a [table of contents](https://www.w3.org/WAI/WCAG22/Techniques/general/G64) for four or more main H2s (house rule), or earlier when readers arrive with different tasks. A short linear piece needs no empty menu. Generate it from the actual headings when rendering. Do not count page furniture, source notes in an aside or the menu's own name as chapters.

```html
<nav data-toc id="contents" aria-labelledby="contents-label">
  <strong id="contents-label">On this page</strong>
  <ol>
    <li><a href="#missing-date">When the date is unknown</a></li>
    <li><a href="#invitation">Copy the invitation</a></li>
  </ol>
</nav>
<section>
  <h2 id="missing-date" tabindex="-1">When the date is unknown</h2>
  <p>Ask the venue for open dates before polling the team.</p>
  <a href="#contents">Back to contents</a>
</section>
<section>
  <h2 id="invitation" tabindex="-1">Copy the invitation</h2>
  <p>Can you join us on [date] at [time and time zone]?</p>
  <a href="#contents">Back to contents</a>
</section>
```

- Render one visible named `nav[data-toc]` inside the article after the opening, before the first H2. Link once per main H2 in reading order. Use a stable unique ID on the heading or its section. Retain old fragments when changing a label. Put subtopics under H3. Prefer a short label that predicts the destination over a teaser.
- At phone width show the list inline, with generous tap areas and a short route back. On wide screens the same list can sit beside the text if it fits. Keep it keyboard reachable, scrollable if tall, and clear of the article. Reserve scroll space for the site header. Test deep links without scripts.
- Read each destination starting at its heading. It must make sense without the preceding paragraphs. Keep the relevant example, prayer, evidence or action there. Remove repeated invitations to the same finale. Keep a necessary warning or help route reachable before optional navigation.
- If the page promises a copy, print or download action, make it work. Check the actual output includes context and attribution. Provide a manual fallback for unavailable clipboard access.

## Explain why a reader would choose this one

When a section presents several options, make the difference visible before asking for a long read. Start with the decision or feeling, then the reference. A reader choosing between two similar passages should be able to tell which fits without opening both.

For each recommendation or verse, do three jobs in the order the material calls for.

1. **Choice.** Name the situation that favors this item. “When a friend has hurt you” narrows a broad burden to a recognizable need. Avoid headings that could introduce any item in the set.
2. **Context.** Read around the excerpt. Name one detail that changes its meaning and why it matters here. Check what comes immediately after a comforting line. A subsequent struggle can be exactly what the reader needs to know. Give any limit on the inferred promise beside the passage.
3. **Application.** Show what the reader can say, decide or notice. A phrase to borrow, a concrete offer, or a contrast with the neighboring option can be enough. A generic caption, a repeated reassurance or a link away leaves the work to the reader.

Swap two explanations. If both still work, go back to the sources. Read the shortest entry on its own and the longest one on a phone. Keep the explanation proportional to the real difficulty. A deliberately spare closing quotation can stand alone when the preceding text earns it.

For a collection of three or more sibling `blockquote[data-scripture]` in one chapter, use a named `nav[data-choices]` with links to the following H3s in order. Keep each H3, quotation and explanation as siblings under the chapter. Supply distinct context and application in visible paragraphs or lists. Put this smaller selector inside the chapter, separate from the page contents. Give readers a route back. Do not add a second list to a linear essay.

## Care

Read it as that person on their worst day. Offer an immediate useful response in the reader's language. Hand them no hurt they did not bring. A safety line stands where it is needed, calm and complete. Keep to the strength of the source, and say what is uncertain. A situation with searches of its own gets its own page.

End where the reader has what they came for. Omit an unrelated product pitch. Keep primary sources close to the claims.

## Languages and batches

A translation is written for that language's searches and read by a native reader. Before more than five pages, write two and have the owner read them; then read openings and endings side by side.

On a long article with four or more main sections and at least three nested verse choices, put a named `nav[data-shortcuts]` before the first section. Link to each choice in the same order using the reader’s own situation. Keep these links separate from the H2 contents list. A reader looking for a specific hurt should never have to guess which generic collection hides it. Test discovery from the opening without naming the route.
