<template>
  <create-base :table="table" />
</template>

<script setup>
const route = useRoute()

const table = route.params.table
</script>
