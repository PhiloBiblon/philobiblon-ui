# Visual Design

The interface follows the look of a printed catalogue: black text on white, thin rules instead of
boxes, red for what belongs to PhiloBiblon. This page lists the decisions a new screen has to
follow. The shared styles live in `frontend/assets/css/main.css`; everything else is in the
`<style scoped>` of each component.

## Colour

The tokens are CSS variables at the top of `main.css`. The Vuetify theme (`nuxt.config.ts`) uses the
same red as `primary`.

| Token | Use |
|---|---|
| `--pb-ink`, `--pb-ink-soft` | Text, and secondary text (descriptions, qualifier names) |
| `--pb-rubric`, `--pb-rubric-deep` | Links to PhiloBiblon records, main actions, current menu entry |
| `--pb-azurite` | Links that leave PhiloBiblon (FactGrid, catalogues, digitisations) |
| `--pb-visited` | Results already opened |
| `--pb-line`, `--pb-line-strong` | Rules between rows, borders of fields |
| `--pb-panel`, `--pb-wash` | Quiet background, background of the current menu entry |

- Red leads to a PhiloBiblon record, blue leaves the site. A link with `target="_blank"` inside
  `.v-main` gets the blue and a small arrow by itself, so that the colour is not the only sign.
- Only the light theme exists.

## Typography

- **Source Sans 3** (`--v-font-body`) for the interface and the data.
- **Alegreya** (`--v-font-heading`) for page headings and the names of catalogued things: titles of
  records, results, related items.

Both are bundled with the app (`@fontsource-variable/*`): nothing is requested from other sites.

The icon of the site (`public/favicon.ico`) is the white "Ph" of the header on its red (`#b71c1c`), in
Alegreya: weight 800 at 16 px, to be readable in a tab, and 700 at 32 and 48 px.

## Layout

- `layouts/default.vue`: red bar with the quick search, side menu (a drawer below 1145 px), footer.
- The side menu has the record types and the pages about the project (help, resources, how to
  cite…). It fits without scrolling in a window 789 px high.
- The footer has the blog, the social networks, the bibliographies and the partners. On search and
  item pages it is a single line (`compact`): copyright, privacy policy and version.
- `.wrap` centres the content (1280 px at most) and sets the side margins. Pages use it instead of
  `v-container`.
- `<page-heading>` is the heading of a page: title, one line of description, and buttons in its slot.
- `.prose` is for running text (wiki pages, privacy policy).
- Nothing may scroll sideways at 390 px.

## Record page

`components/item/Base.vue` puts together, from top to bottom: way back to the results with previous
and next, header, statements, related items, notes and identifiers. The index (`PageIndex.vue`) is
at the side from 1180 px and folded above the statements below that width.

- Statements are a `<dl>`: property in bold on the left, values on the right. References are never
  bold (#310).
- Qualifiers go below their value, one per line, in the order of `Ui_SortedProperties` (#203).
  When a statement has several values with the same few qualifiers, `service/statement-layout.js`
  (`isTabular`) turns it into a table. The table is used only for reading, from 960 px.
- Long lists show the first 20 values, with buttons for more.
- The statements are shown first: related items, notes and identifiers wait for them, so that the
  page does not move while it loads.

### Reading and editing

Logged-in users choose between **Read** and **Edit** in the header of the record. The choice is kept
in `localStorage` (`philobiblon_item_mode`) and starts as Edit. `composables/useItemEditing.js`
holds it: `Base.vue` calls `provideItemEditing()`, and the components below it ask
`useItemEditing()` instead of `authStore.isLogged`.

## Components to reuse

| Component | Use |
|---|---|
| `page-heading` | Heading of a page |
| `item-util-action-button` | Icon button with tooltip and accessible name (save, cancel, remove) |
| `item-util-add-button` | "add value", "add qualifier", "add statement" |
| `item-util-disclosure` | Folded content that loads when opened (references, details) |
| `item-util-load-error` | Error in place of a section, with Retry |
| `item-skeleton` | Shape of a record while it loads |
| `search-util-help-tooltip` | Help button of a field |

Icons and names of the record types come from `service/record-types.js`: the menu, the home page and
the record header read them from there.

## Rules

- **Waiting**: show the shape of what is coming (skeleton) or a line of text next to it, never a
  full-page spinner.
- **Errors**: where the content should be, saying what failed and offering a retry. "Not found" is
  only for what FactGrid says does not exist. Never show an empty editor for something that could not
  be read: saving it would replace what is there.
- **Buttons**: one solid red button per screen (Search, Create). An icon-only button always has a
  tooltip and an `aria-label`.
- **Text**: every string in the five files of `frontend/lang/`, in sentence case. Say what the button
  does.
- **Styles**: Vuetify 4 keeps its CSS in cascade layers, so the rules of `main.css` win without
  `!important`. It does not reset the margins of text blocks: `main.css` does.
- **Motion**: only for feedback, and `prefers-reduced-motion` turns it off.
