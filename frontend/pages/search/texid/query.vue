<template>
  <search-base
    table="texid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/texid'

const form = createForm()
</script>
