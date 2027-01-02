<template>
  <div class="wrap privacy">
    <div class="prose">
      <h1>{{ t('privacyPolicy.label') }}</h1>
      <h2>{{ t('privacyPolicy.consent.title') }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.consent.desc')" />
      <h2>{{ t('privacyPolicy.comments.title') }}</h2>
      <p>
        <strong>{{ t('privacyPolicy.comments.subtitle') }}:</strong>
        {{ t('privacyPolicy.comments.subtitleDesc') }}
      </p>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.comments.desc')" />
      <p>
        <strong>{{ t('privacyPolicy.userAgent.subtitle') }}:</strong>
        {{ t('privacyPolicy.userAgent.subtitleDesc') }}
      </p>
      <p>
        <strong>{{ t('privacyPolicy.retentionPeriod.subtitle') }}:</strong>
        {{ t('privacyPolicy.retentionPeriod.subtitleDesc') }}
      </p>
      <h2>{{ t('privacyPolicy.legitimateInterest.title') }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.legitimateInterest.desc')" />
      <h2>{{ t('privacyPolicy.statistics.title') }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.statistics.desc')" />
      <h2>{{ t('privacyPolicy.embedContent.title') }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.embedContent.desc')" />
      <h2>{{ t('privacyPolicy.rights.title') }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.rights.desc')" />
      <!-- eslint-disable-next-line vue/no-v-html -->
      <p v-html="t('privacyPolicy.rights.data')" />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

useHead({ title: () => t('privacyPolicy.label') })
</script>

<style scoped>
.privacy {
  padding-top: 32px;
}
</style>
