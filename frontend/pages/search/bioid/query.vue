<template>
  <search-base
    table="bioid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/bioid'

const form = createForm()
</script>
