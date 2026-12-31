<template>
  <v-btn variant="text" color="primary" prepend-icon="mdi-plus" class="add-btn">
    <slot />
  </v-btn>
</template>

<style scoped>
/* Aligned with the text of the fields around it */
.add-btn {
  height: 34px;
  margin-inline-start: -8px;
  padding-inline: 8px 12px;
}

.add-btn :deep(.v-btn__prepend) {
  width: auto;
  margin-inline: 0 4px;
}
</style>
