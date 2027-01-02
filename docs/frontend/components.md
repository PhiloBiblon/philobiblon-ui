# Component Architecture

This document explains the component structure and patterns used in the PhiloBiblon UI frontend.

## Component Organization

```
components/
├── create/              # Item creation page (bibliography choice)
├── home/                # Home page: quick search and record types
├── item/                # Wikibase item display/edit components
│   ├── Base.vue         # Item page: header, statements, index, related items, notes
│   ├── Claims.vue       # List of statements
│   ├── Create.vue       # Item creation form
│   ├── Notes.vue        # Notes section
│   ├── PageIndex.vue    # "On this page" index
│   ├── Skeleton.vue     # Placeholder while the item loads
│   ├── claim/           # Claim/statement components
│   ├── qualifier/       # Qualifier components
│   ├── reference/       # Reference components
│   ├── related/         # Related items components
│   ├── util/            # Editable fields, buttons, folded content, load errors
│   └── value/           # Value type components (URL, Date, Entity, etc.)
├── search/              # Search interface
│   ├── Base.vue         # Search page: form, summary of the search, results
│   ├── Filters.vue      # Dynamic search form
│   ├── Results.vue      # List of results
│   ├── Simple.vue       # Quick search (site bar and home page)
│   └── util/            # Fields of the search form and their help
├── LanguagesMenu.vue    # Language switcher
├── PageHeading.vue      # Heading of a page
└── PhiloFooter.vue      # Footer
```

All components are **auto-imported** by Nuxt — no explicit `import` needed in `<script setup>`.
The name comes from the path (`item/util/AddButton.vue` → `<item-util-add-button>`). Do not call a
component `Index.vue`: Nuxt drops that word from the name.

For colours, typography, page structure and the components to reuse, see
[Visual design](visual-design.md).

## Component Style — Script Setup

All components use `<script setup>` (Composition API). There is no `this` context. Vue lifecycle hooks, reactivity, and utilities are imported from `vue` or used via Nuxt auto-imports.

```vue
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'

const props = defineProps({ value: String, table: String })
const emit = defineEmits(['update'])

const { t } = useI18n()
const { $wikibase } = useNuxtApp()
const authStore = useAuthStore()
const localValue = ref(props.value)

onMounted(async () => { ... })
</script>
```

## Key Components

### item/Base.vue — Item Display

Displays a Wikibase item. Logged-in users switch between reading and editing it: components ask
`useItemEditing()` which of the two applies (see [Visual design](visual-design.md#reading-and-editing)).

#### Data Loading

```javascript
const route = useRoute()
const entity = ref(null)

onMounted(async () => {
  entity.value = await $wikibase.getEntity(route.params.id, 'ca')
  orderedClaims.value = await $wikibase.getOrderedClaims(table, entity.value.claims)
})
```

### item/Create.vue — Item Creation

Handles creating new Wikibase items with automatic PBID generation and claim initialization.

#### Key Features

1. **Automatic PBID Generation** — queries for the last item in the table, increments, pre-fills P476
2. **Smart Default Values** — P131 (bibliography) auto-set based on database; P700 qualifier defaults to Q447226
3. **Validation** — label required, at least one claim required
4. **Creation Flow** — calls `wbEdit.entity.create` with OAuth credentials from `useAuthStore().requestConfig`

### item/claim/Create.vue — Claim Creation

Allows adding new claims to an item. Property selection is filtered by table type and existing claims.

The value input component is selected dynamically based on property datatype:

```javascript
const valueComponent = computed(() => {
  switch (selectedProperty.value?.datatype) {
    case 'wikibase-item': return 'ItemValueTypeEntity'
    case 'string':        return 'ItemValueTypeText'
    case 'time':          return 'ItemValueTypeDate'
    case 'url':           return 'ItemValueTypeUrl'
    default:              return 'ItemValueTypeText'
  }
})
```

### item/util/EditTextField.vue — Inline Editing

A reusable field for inline editing of text values, with its save, cancel and remove buttons.

Props: `value`, `save` (async function), `delete` (function), `mode`, `multiline` (grows with a long text)

```vue
<ItemUtilEditTextField
  :value="currentValue"
  :save="async (newVal) => { await $wikibase.saveLabel(newVal) }"
  :delete="() => { ... }"
  mode="edit"
/>
```

### search/Filters.vue — Dynamic Search Form

Generates search forms dynamically from per-table JSON config. Persists form state in `useQueryStatusStore`.
Once a search has run, the form folds into a summary of its filters (`service/search-filters.js`), each
of which can be removed.

### search/Results.vue — Search Results

Displays SPARQL query results in a paginated list. Pagination, sort state and the last opened result are
kept in `useQueryStatusStore`: going back from an item returns to the same place of the list.

### LanguagesMenu.vue — Language Switcher

Switches the active i18n locale and persists the choice in the `language` cookie.

## Component Communication Patterns

### 1. Props Down, Events Up

```vue
<!-- Parent -->
<ItemClaimBase
  :claim="claim"
  :table="table"
  @claim-updated="handleUpdate"
/>

<!-- Child (script setup) -->
const props = defineProps({ claim: Object, table: String })
const emit = defineEmits(['claim-updated'])

function onSave(newValue) {
  emit('claim-updated', newValue)
}
```

### 2. Provide/Inject for Deep Hierarchies

```javascript
// Item page
const { mode, setMode, isEditing } = provideItemEditing()

// Any component below it
const isEditing = useItemEditing()
```

### 3. Pinia for Global State

```javascript
import { useAuthStore } from '~/stores/auth'
const authStore = useAuthStore()

// Reactive in template automatically
if (authStore.isLogged) { ... }
```

## Vuetify 4 Patterns

### Key API changes from Vuetify 2/3

- `v-model:search-input` (v2) → `v-model:search` (v4) on autocomplete
- `:item-text` / `:item-value` props (v2) → `:item-title` / `:item-value` (v4)
- `append` slot slot → `append-inner` for inside the input, `append` for outside
- `useDisplay()` composable for breakpoints:

```javascript
import { useDisplay } from 'vuetify'
const { mdAndDown } = useDisplay()
```

### Global Defaults

Component variant defaults are configured centrally in `nuxt.config.ts`:

```typescript
vuetify: {
  vuetifyOptions: {
    defaults: {
      VTextField: { variant: 'underlined', color: 'primary' },
      VAutocomplete: { variant: 'underlined', color: 'primary' },
      ...
    }
  }
}
```

This means individual `<v-text-field>` components don't need `:variant` or `:color` unless overriding the default.

### Styling

```vue
<style scoped>
/* Component-local styles */
.my-class { ... }

/* Reach into child component styles */
:deep(.v-list-item--active) { color: white; }
</style>
```

Vuetify utility classes work as before:

```vue
<v-row class="mt-4 mb-2">
  <v-col cols="12" md="6">...</v-col>
</v-row>
```

## Next Steps

- [Visual design](visual-design.md) — Colours, typography, page structure and shared components
- [Services](services.md) — How components use services
- [State Management](state-management.md) — How components use Pinia stores
- [item-forms](item-forms.md) — `components/item/Create.vue`'s label/validation/defaults engine
