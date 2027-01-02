// A search page scrolls by itself: to the top, or to the item last opened from its results.
export default defineNuxtRouteMiddleware((to) => {
  if (/\/search\/[a-z]+\/query$/.test(to.path)) {
    to.meta.scrollToTop = false
  }
})
