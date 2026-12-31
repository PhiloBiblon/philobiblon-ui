<template>
  <search-base
    table="geoid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/geoid'

const form = createForm()
</script>
