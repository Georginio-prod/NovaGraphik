<!-- Printer's crop marks around a visual: the "geste de l'imprimeur" of the
     boussole direction. The marks sit outside the frame: leave ~28px of room. -->
<template>
  <div class="crop-frame relative text-nova-slate">
    <slot />
    <i class="mark tl" aria-hidden="true" />
    <i class="mark tr" aria-hidden="true" />
    <i class="mark bl" aria-hidden="true" />
    <i class="mark br" aria-hidden="true" />
  </div>
</template>

<style scoped>
.mark {
  position: absolute;
  width: 0;
  height: 0;
  pointer-events: none;
}
.mark::before,
.mark::after {
  content: '';
  position: absolute;
  background: currentColor;
}
.mark::before { width: 16px; height: 1px; }
.mark::after { width: 1px; height: 16px; }

.tl { left: 0; top: 0; }
.tl::before { left: -24px; top: 0; }
.tl::after { left: 0; top: -24px; }

.tr { right: 0; top: 0; }
.tr::before { left: 8px; top: 0; }
.tr::after { left: 0; top: -24px; }

.bl { left: 0; bottom: 0; }
.bl::before { left: -24px; top: 0; }
.bl::after { left: 0; top: 8px; }

.br { right: 0; bottom: 0; }
.br::before { left: 8px; top: 0; }
.br::after { left: 0; top: 8px; }
</style>
