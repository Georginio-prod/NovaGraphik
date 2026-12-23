<script setup lang="ts">
import { MAX_QUANTITY } from '@/lib/pricingCalculator'
import { useI18n } from '@/i18n'

// "− 150 +": the parent keeps the quantity within the bounds of its price.
const props = withDefaults(
  defineProps<{ quantity: number; min: number; step: number; name: string; max?: number; unit?: string }>(),
  { max: MAX_QUANTITY, unit: '' },
)
const emit = defineEmits<{ change: [quantity: number] }>()
const { t } = useI18n()

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  emit('change', input.valueAsNumber)
  // The field shows the kept value, even when the typed one was out of bounds.
  requestAnimationFrame(() => (input.value = String(props.quantity)))
}
</script>

<template>
  <div class="flex items-center gap-1.5">
    <button
      type="button"
      class="stepper__button"
      :disabled="quantity <= min"
      :aria-label="t.calculator.decrease(name)"
      @click="emit('change', quantity - step)"
    >−</button>
    <input
      type="number"
      inputmode="numeric"
      :min="min"
      :max="max"
      :step="step"
      :value="quantity"
      :aria-label="t.calculator.quantityOf(name)"
      class="stepper__input"
      @change="onInput"
    />
    <button
      type="button"
      class="stepper__button"
      :disabled="quantity >= max"
      :aria-label="t.calculator.increase(name)"
      @click="emit('change', quantity + step)"
    >+</button>
    <span v-if="unit" class="hidden tab:inline text-[12px] text-fg-3">{{ unit }}</span>
  </div>
</template>

<style scoped>
.stepper__button {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 9999px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-nova-surface);
  color: var(--color-fg-1);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: border-color 150ms, background-color 150ms, scale 150ms;
}
.stepper__button:hover:not(:disabled) {
  border-color: var(--color-nova-teal);
}
.stepper__button:active:not(:disabled) {
  scale: 0.94;
}
.stepper__button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.stepper__input {
  width: 66px;
  height: 38px;
  box-sizing: border-box;
  border: 1px solid var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-nova-surface);
  color: var(--color-fg-1);
  font: 600 14px/1 var(--font-sans);
  font-variant-numeric: tabular-nums;
  text-align: center;
  outline: none;
  appearance: textfield;
  -moz-appearance: textfield;
}
.stepper__input::-webkit-inner-spin-button,
.stepper__input::-webkit-outer-spin-button {
  appearance: none;
  margin: 0;
}
.stepper__input:focus {
  border-color: var(--color-nova-lime);
  box-shadow: 0 0 0 3px rgba(12, 242, 93, 0.18);
}
</style>
