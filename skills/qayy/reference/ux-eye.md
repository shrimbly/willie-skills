# What a QA with a designer's eye looks for

Go through this list on every screen in every recording. Each item is a question
to ask; a "no" is a finding.

## Function

- Did the action do what the case expects, and only that?
- Did anything happen silently: a failed request with no message, a spinner that
  never ends, a button that does nothing?
- Does the state survive a reload, a second tab, coming back later?
- Is every number right: counts, sizes, costs, times?

## Flow

- Can someone who has never seen this screen tell what to do next?
- Is the main action obvious, and is there only one?
- Are there extra steps, dead ends, or a place you have to go back to fix something?
- Does it ask a question it could have answered itself (a folder for a file it
  already recognised, a name it could derive)?
- Does a dialog open twice, or open when nothing needs it?

## Layout and balance

- Is the screen balanced, or does one side or corner carry all the weight?
- Is it busy? Count the things competing for attention. More than one primary,
  several badges, nested boxes, or a wall of controls is a finding.
- Are spacing, alignment and sizes consistent with the rest of the product?
  Look for uneven gaps, off-by-a-few-pixels edges, controls of different heights in one row.
- Is there a box inside a box inside a card? A description under a label everyone knows?
- Does the layout hold at 1024, 1280 and 1366 wide: nothing cut off, overlapping or scrolling sideways?

## Text

- Mangled text: wrapping mid-word, cut off with no ellipsis, overflowing its box,
  overlapping other text, one word alone on a line, a name split over two lines.
- Raw values where words should be: IDs, keys, enum names, file paths, JSON, stack traces, `undefined`, `NaN`.
- Untranslated keys or English left in another language; text that overflows once translated.
- Long names: does a 60-character name end in an ellipsis and show in full on hover?

## Copy

- Plain words, no jargon or internal names. Says what happened and what to do next.
- One name for one thing across every screen (not "build" here and "deployment" there for the same object).
- Consistent case (sentence case vs Title Case) with the rest of the product.
- Errors say why, in the person's terms, and offer the fix.
- Costs and limits are said before the person commits, not after.

## States

- Loading, empty, error, partial, offline, slow network, no permission, at the limit.
- Is each one designed, or does it fall back to a blank area or a generic message?
- Does a disabled control say why it's disabled?

## Consistency

- Do the controls match the ones the product already uses for the same job
  (buttons, menus, toasts, dialogs, icons from the same set)?
- Do colours, radii, shadows and type sizes match the surrounding UI?
- Is the theme right (for example, dark only where the product is dark only)?

## Accessibility

- Can you reach every control with the keyboard, in a sensible order?
- Does focus move into a dialog and come back to what opened it? Does Esc close one layer at a time?
- Is the focus ring visible? Does each control have a name?
- Is text contrast readable, and is meaning carried by more than colour?

## Trust

- Does anything look broken, unfinished or placeholder?
- Could anything make someone think they lost work or money?
- Is a destructive action clearly marked and confirmed once, not twice?
