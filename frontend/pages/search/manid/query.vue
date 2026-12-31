<template>
  <search-base
    table="manid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/manid'

const form = createForm()
</script>
