<template>
  <div>
    <dl>
      <item-claim-base
        v-for="claim in claims"
        :id="anchors ? `statement-${claim.property}` : undefined"
        :key="claim.property"
        :table="table"
        :item="item"
        :claim="claim"
        @delete-claim="deleteClaim"
        @create-claim="addValueToClaim"
      />
    </dl>
    <item-claim-create v-if="isEditing" :item="item" :table="table" :initial-claims="templateClaims" @update-claims="updateClaims" />
  </div>
</template>

<script setup>
const props = defineProps({
  table: { type: String, required: true },
  item: { type: Object, default: null },
  claims: { type: Array, default: null },
  templateClaims: { type: Array, default: null },
  // Gives each statement the id that the page index links to: only for the record of the page,
  // since the previews of the related items repeat the same properties.
  anchors: { type: Boolean, default: false }
})

const isEditing = useItemEditing()

function deleteClaim (data) {
  const claims = props.claims
  claims.forEach((value, key) => {
    if (value.property === data.mainsnak.property) {
      if (claims[key].values.length === 1) {
        claims.splice(key, 1)
      } else {
        const index = claims[key].values.findIndex(item => item.id === data.id)
        if (index !== -1) {
          claims[key].values.splice(index, 1)
        }
      }
    }
  })
}

function updateClaims (data) {
  const claims = props.claims
  const existingClaim = claims.find(claim => claim.property === data.property)

  if (existingClaim) {
    const newValues = data.values.filter(newVal =>
      !existingClaim.values.some(existingVal => existingVal.id === newVal.id)
    )
    if (newValues.length > 0) {
      existingClaim.values.push(...newValues)
    }
  } else {
    claims.push(data)
  }
}

function addValueToClaim (data) {
  const existingClaim = props.claims.find(claim => claim.property === data.property)
  if (existingClaim) {
    const claimExists = existingClaim.values.some(v => v.id === data.claim.id)
    if (!claimExists) {
      existingClaim.values.push(data.claim)
    }
  }
}
</script>
