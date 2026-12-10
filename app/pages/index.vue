<!--
  Temporary home page, so that preview deployments show something: it also
  shows the charte at work (Nunito, colours, light and dark themes, Lucide
  icons). Replaced by the stock dashboard (CDC F7).
-->
<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
    <UIcon
      name="i-lucide-refrigerator"
      class="size-12 text-brand"
    />
    <h1 class="text-title">
      {{ $t('app.name') }}
    </h1>
    <p class="text-body text-ink-secondary">
      {{ $t('home.underConstruction') }}
    </p>
  </main>
</template>
