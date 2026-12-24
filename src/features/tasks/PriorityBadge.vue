<script setup>
import { ChevronDown, ChevronsUp, ChevronUp, Equal } from 'lucide-vue-next'
import { PRIORITIES } from '@/features/projects/labels'
import { TONES } from '@/lib/tones'

/** Each priority has its own shape, so it reads without the colour too. */
defineProps({ priority: { type: String, required: true } })
const icons = { urgent: ChevronsUp, high: ChevronUp, medium: Equal, low: ChevronDown }
</script>

<template>
	<span
		class="inline-flex h-6 items-center gap-1 rounded-chip px-1.5 text-[13px] font-bold"
		:class="[TONES[PRIORITIES[priority].tone].bg, TONES[PRIORITIES[priority].tone].fg]"
	>
		<component :is="icons[priority]" class="size-3.5" stroke-width="3" aria-hidden="true" />
		{{ PRIORITIES[priority].label }}
	</span>
</template>
