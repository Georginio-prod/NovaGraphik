<script setup lang="ts">
import { LOGO_COMPASS_VIEWBOX, LOGO_MARK, LOGO_RING, compassRotation } from './logoCompass'

/**
 * The logo's round symbol on its own: the O ring (in `currentColor`) and the green
 * compass inside it, turned `angle` degrees.
 */
withDefaults(defineProps<{ angle?: number }>(), { angle: 0 })
</script>

<template>
  <svg :viewBox="LOGO_COMPASS_VIEWBOX" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
    <path :transform="LOGO_RING.transform" :d="LOGO_RING.d" fill="currentColor" />
    <g :transform="compassRotation(angle)">
      <path :transform="LOGO_MARK.transform" :d="LOGO_MARK.d" :fill="LOGO_MARK.fill" />
    </g>
  </svg>
</template>
