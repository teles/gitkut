<script setup lang="ts">
// The server of the error pages, after Orkut's "Bad, bad server. No donut for
// you." Guilty next to a donut it will not get, or lost before an empty plate.
withDefaults(defineProps<{ mood?: "guilty" | "lost" }>(), { mood: "guilty" });
</script>

<template>
  <svg
    viewBox="0 0 240 170"
    class="mx-auto h-auto w-60 max-w-full"
    fill="none"
    stroke="#3b4657"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <g fill="#d8e3fa" stroke="none">
      <ellipse cx="83" cy="157" rx="55" ry="7" />
      <ellipse cx="185" cy="157" rx="42" ry="6" />
    </g>

    <!-- The case: lights on top, the face on the screen, a vent below. -->
    <path d="M56 148v7h12v-7M98 148v7h12v-7" fill="#3b4657" />
    <rect x="42" y="18" width="82" height="131" rx="6" fill="#c3c9d2" />
    <rect x="50" y="26" width="66" height="22" rx="2" fill="#e6e9ee" />
    <path d="M57 34h24M57 40h24" stroke-width="2" />
    <circle cx="97" cy="37" r="3" fill="#a03b56" stroke="none" />
    <circle cx="107" cy="37" r="3" fill="#ff85a1" stroke="none" />
    <rect x="50" y="55" width="66" height="54" rx="3" fill="#f9f9ff" />
    <rect x="50" y="116" width="66" height="24" rx="2" fill="#aab2be" />
    <path d="M57 123h52M57 128h52M57 133h52" stroke-width="2" />

    <g fill="#ffb3c4" stroke="none">
      <ellipse cx="58" cy="91" rx="5" ry="3" />
      <ellipse cx="108" cy="91" rx="5" ry="3" />
    </g>
    <g v-if="mood === 'guilty'">
      <path d="M60 70l10-5M96 65l10 5" />
      <!-- The eyes: they peek at the donut and come back. -->
      <g class="peek" stroke="none">
        <ellipse cx="69" cy="81" rx="6" ry="7" fill="#2b3546" />
        <ellipse cx="97" cy="81" rx="6" ry="7" fill="#2b3546" />
        <path
          d="M64 84.5q5 -3 10 0a6 7 0 0 1-10 0zM92 84.5q5 -3 10 0a6 7 0 0 1-10 0z"
          fill="#8cc4ee"
        />
        <circle cx="71" cy="78" r="2.3" fill="#fff" />
        <circle cx="99" cy="78" r="2.3" fill="#fff" />
        <circle cx="66.5" cy="82" r="1" fill="#fff" />
        <circle cx="94.5" cy="82" r="1" fill="#fff" />
      </g>
      <path d="M76 100q2-4 4.5-1.5t5 0T90 100" />
      <path
        class="sweat"
        d="M114 53q-5 7-5 10a5 5 0 0 0 10 0q0-3-5-10z"
        fill="#a9d4f5"
        stroke-width="2"
      />
    </g>
    <g v-else>
      <path d="M61 69q6-4 11-1M93 63q6-3 11 2" />
      <g class="peek" stroke="none">
        <ellipse cx="69" cy="81" rx="6" ry="7" fill="#2b3546" />
        <ellipse cx="97" cy="81" rx="6" ry="7" fill="#2b3546" />
        <circle cx="71" cy="78" r="2.3" fill="#fff" />
        <circle cx="99" cy="78" r="2.3" fill="#fff" />
        <circle cx="66.5" cy="83" r="1" fill="#fff" />
        <circle cx="94.5" cy="83" r="1" fill="#fff" />
      </g>
      <ellipse cx="83" cy="98" rx="3" ry="3.5" fill="#a03b56" stroke-width="2" />
      <path
        d="M137 22q0-10 9-10t9 9q0 6-5 9t-4 8M146 47v.5"
        stroke="#a03b56"
        stroke-width="4"
      />
    </g>

    <ellipse cx="185" cy="148" rx="38" ry="8" fill="#fff" />
    <g v-if="mood === 'guilty'">
      <path d="M157 127v7c0 9 12 15 28 15s28-6 28-15v-7z" fill="#e9b872" />
      <path
        d="M157 126c0-10 12-17 28-17s28 7 28 17c0 7-5 10-9 7-4 6-10 6-13 2-4 6-11 6-14 1-4 4-10 3-12-2-4 2-8-1-8-8z"
        fill="#ff85a1"
      />
      <ellipse cx="185" cy="121" rx="8" ry="4" fill="#fff" />
      <g stroke-width="3">
        <path d="M166 121l3-3M199 116l4 2M176 131l4 1" stroke="#fff9db" />
        <path d="M177 113l4 1M203 126l3-2M168 128l2 2" stroke="#a03b56" />
        <path d="M193 113l3-1M192 130l4-1" stroke="#fff" />
      </g>
    </g>
    <g v-else stroke="none">
      <ellipse cx="185" cy="148" rx="25" ry="4" fill="#f0f3ff" />
      <circle cx="173" cy="147" r="2.5" fill="#d99f52" />
      <circle cx="187" cy="149" r="2" fill="#d99f52" />
      <circle cx="198" cy="146" r="2.5" fill="#d99f52" />
      <circle cx="181" cy="145" r="1.5" fill="#ff85a1" />
      <circle cx="192" cy="150" r="1.5" fill="#ff85a1" />
    </g>
  </svg>
</template>

<style scoped>
/* Slow, with long rests: company for the reader, not a call for attention. */
@media (prefers-reduced-motion: no-preference) {
  .peek {
    animation: peek 5s ease-in-out infinite;
  }

  .sweat {
    animation: sweat 5s ease-in infinite;
  }
}

@keyframes peek {
  0%,
  45%,
  85%,
  100% {
    transform: translate(0, 0);
  }

  55%,
  75% {
    transform: translate(4px, 2px);
  }
}

@keyframes sweat {
  0%,
  50% {
    opacity: 1;
    transform: translateY(0);
  }

  80% {
    opacity: 0;
    transform: translateY(20px);
  }

  81% {
    opacity: 0;
    transform: translateY(0);
  }

  100% {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
