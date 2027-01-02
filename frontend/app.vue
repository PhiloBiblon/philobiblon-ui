<template>
  <NuxtLayout>
    <!-- Item pages wait for FactGrid: without this bar nothing shows that a link was followed -->
    <NuxtLoadingIndicator color="#ffffff" :height="3" />
    <NuxtPage />
    <notifications position="top center" :width="460" />
  </NuxtLayout>
</template>

<script setup>
const SITE_NAME = 'PhiloBiblon'
const { locale } = useI18n()

useHead({
  htmlAttrs: { lang: locale },
  titleTemplate: title => title && title !== SITE_NAME ? `${title} · ${SITE_NAME}` : SITE_NAME
})
</script>
