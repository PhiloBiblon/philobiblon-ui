<template>
  <search-base
    table="libid"
    :form-definition="form"
  />
</template>

<script setup>
import createForm from '~/service/search-forms/libid'

const form = createForm()
</script>
