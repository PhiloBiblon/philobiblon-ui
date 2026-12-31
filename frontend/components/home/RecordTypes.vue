<template>
  <section class="wrap record-types">
    <h2 class="section-heading">{{ t('welcome.record_types') }}</h2>
    <ul class="record-types__list">
      <li v-for="type in RECORD_TYPES" :key="type.id">
        <NuxtLink :to="localePath(`/search/${type.id}/query`)" class="record-type">
          <v-icon :icon="type.icon" class="record-type__icon" aria-hidden="true" />
          <span>
            <span class="record-type__name">{{ t(`menu.item.search.item.${type.id}.label`) }}</span>
            <span class="record-type__desc">{{ t(`menu.item.search.item.${type.id}.desc`) }}</span>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { RECORD_TYPES } from '~/service/record-types'

const { t } = useI18n()
const localePath = useLocalePath()
</script>

<style scoped>
.record-types {
  padding-block: 40px 16px;
}

.record-types__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 0 32px;
  margin-top: 16px;
  padding: 0;
  list-style: none;
}

.record-type {
  display: flex;
  gap: 16px;
  height: 100%;
  padding: 14px 8px 16px 0;
  color: var(--pb-ink);
  text-decoration: none;
  border-top: 1px solid var(--pb-line);
}

.record-type__icon {
  margin-top: 3px;
  font-size: 24px;
  color: var(--pb-rubric);
}

.record-type__name,
.record-type__desc {
  display: block;
}

.record-type__name {
  font-family: var(--v-font-heading);
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.25;
}

.record-type__desc {
  line-height: 1.4;
  color: var(--pb-ink-soft);
}

.record-type:hover .record-type__name {
  color: var(--pb-rubric);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: .15em;
}
</style>
