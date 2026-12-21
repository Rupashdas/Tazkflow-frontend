<script setup>
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import { generalCopy } from './copy'

const copy = generalCopy.screen
const { data: workspace, isPending, isError, refetch } = useCurrentWorkspace()
</script>

<template>
	<div class="max-w-[720px]">
		<p class="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{{ copy.overline }}</p>
		<h1 class="mt-2.5 text-[28px] font-bold tracking-[-0.02em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<div v-if="isPending" class="mt-8 h-[220px] animate-pulse rounded-card bg-surface-subtle" />

		<div v-else-if="isError" class="mt-8 rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<template v-else>
			<section class="mt-8 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
				<h2 class="text-[20px] font-semibold text-text">{{ copy.detailsTitle }}</h2>
				<dl class="mt-5 grid grid-cols-[140px_1fr] gap-x-6 gap-y-4 text-[15px] max-md:grid-cols-1 max-md:gap-y-1">
					<dt class="text-muted">{{ copy.name }}</dt>
					<dd class="text-text max-md:mb-3">{{ workspace.name }}</dd>
					<dt class="text-muted">{{ copy.url }}</dt>
					<dd class="text-text max-md:mb-3">tazkflow.app/{{ workspace.slug }}</dd>
					<dt class="text-muted">{{ copy.owner }}</dt>
					<dd class="text-text max-md:mb-3">{{ workspace.owner.name }}</dd>
					<dt class="text-muted">{{ copy.yourRole }}</dt>
					<dd class="text-text">{{ workspace.me.is_owner ? copy.youOwn : workspace.me.role?.label }}</dd>
				</dl>
			</section>
		</template>
	</div>
</template>
