<template>
  <search-base
    table="subid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/subid'

const form = createForm()
</script>
