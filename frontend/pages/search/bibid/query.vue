<template>
  <search-base
    table="bibid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/bibid'

const form = createForm()
</script>
