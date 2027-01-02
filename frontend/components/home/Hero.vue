<template>
  <section class="hero">
    <div class="wrap hero__content">
      <p class="hero__tagline">{{ t('welcome.tagline') }}</p>
      <search-simple size="hero" />
      <p class="hero__hint">{{ t('welcome.search_hint') }}</p>
    </div>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  color: #fff;
  background: var(--pb-rubric);
}

/* The blackletter wordmark of the original PhiloBiblon header, as a tone of the red. */
.hero::before {
  content: '';
  position: absolute;
  inset: auto 0 -16% 0;
  height: 88%;
  background: color-mix(in srgb, var(--pb-rubric) 90%, #000);
  mask: url('~/assets/img/philobiblon-blackletter.svg') no-repeat 100% 100% / auto 100%;
}

.hero__content {
  position: relative;
  padding-block: clamp(32px, 5vw, 64px) clamp(36px, 5vw, 68px);
}

.hero__tagline {
  max-width: 25em;
  margin-bottom: 28px;
  font-family: var(--v-font-heading);
  font-size: clamp(1.625rem, 1.2rem + 1.7vw, 2.375rem);
  line-height: 1.2;
  text-wrap: balance;
}

.hero__hint {
  margin-top: 12px;
}
</style>
