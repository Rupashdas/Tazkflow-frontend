<script setup>
import { computed } from 'vue'
import { fill } from '@/lib/fill'
import { projectsCopy } from './copy'

const props = defineProps({ progress: { type: Object, required: true } }) // { total, done }
const copy = projectsCopy.card

const percent = computed(() => (props.progress.total ? Math.round((props.progress.done / props.progress.total) * 100) : 0))
const words = computed(() => {
	if (!props.progress.total) return copy.noTasks
	return fill(props.progress.total === 1 ? copy.progressOne : copy.progress, props.progress)
})
</script>

<template>
	<div>
		<!-- The bar only repeats the sentence under it, so a screen reader gets the sentence alone. -->
		<div class="h-1.5 overflow-hidden rounded-full bg-surface-subtle" aria-hidden="true">
			<div class="h-full rounded-full bg-success" :style="{ width: `${percent}%` }" />
		</div>
		<p class="mt-1.5 text-[13px] text-muted">{{ words }}</p>
	</div>
</template>
