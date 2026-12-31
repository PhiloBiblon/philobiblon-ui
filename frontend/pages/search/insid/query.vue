<template>
  <search-base
    table="insid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/insid'

const form = createForm()
</script>
