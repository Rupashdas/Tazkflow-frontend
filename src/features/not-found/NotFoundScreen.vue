<script setup>
import AuthLayout from '@/layouts/AuthLayout.vue'
import { notFoundCopy as copy } from './copy'
</script>

<template>
	<AuthLayout>
		<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.body }}</p>
		<!-- "/" decides the rest: a workspace when signed in, sign in otherwise. -->
		<RouterLink to="/" class="mt-8 inline-block font-semibold text-accent-text">{{ copy.home }}</RouterLink>
	</AuthLayout>
</template>
